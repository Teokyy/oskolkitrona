import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { advanceCalendar } from "./src/game-engine/calendar.ts";

dotenv.config();

// Полностью локальная игровая логика: внешние AI API не используются.
async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "1mb" }));

  // Server-side State Persistence
  const STATE_FILE = path.join(process.cwd(), "state.json");
  const INITIAL_STATE = {
    currentPhaseIdx: 1,
    currentMonth: 1,
    currentSeason: 1,
    crisis: "На пограничные аванпосты надвигается густая буря. Разведчики докладывают о скрывом передвижении имперских отрядов в тумане на востоке.",
    erlandia: {
      "Казна": 40,
      "Стабильность": 65,
      "Армия": 55,
      "Народное_доверие": 70,
      "Магия": 30,
    },
    players: {},
    letters: [],
    proposals: [
      {
        id: "p_init_1",
        title: "Амнистия пограничных ремесленников",
        desc: "Освободить от пошлин мастеров пограничья ради ускорения поставок припасов для армии. Противники утверждают, что это разорит торговые гильдии.",
        votes: {},
        closed: false
      }
    ],
    secretActions: [],
    eventLog: ["Совет Эрландии собран. Первый год правления."],
  };

  let currentGameState = { ...INITIAL_STATE };

  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, "utf-8");
      currentGameState = JSON.parse(raw);
      console.log("Game state successfully loaded from state.json");
    } else {
      fs.writeFileSync(STATE_FILE, JSON.stringify(INITIAL_STATE, null, 2), "utf-8");
      console.log("Created initial state.json");
    }
  } catch (err) {
    console.error("Failed to load/save state.json:", err);
  }

  // State persistence validation. This is input hardening, not user authentication.
  function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value) &&
      (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
  }

  function isValidGameState(value: unknown): value is Record<string, any> {
    if (!isPlainRecord(value)) return false;
    if (!Number.isInteger(value.currentPhaseIdx) || value.currentPhaseIdx < 0 || value.currentPhaseIdx > 5) return false;
    if (!Number.isInteger(value.currentMonth) || value.currentMonth < 1 || value.currentMonth > 9) return false;
    if (!Number.isInteger(value.currentSeason) || value.currentSeason < 1 || value.currentSeason > 3) return false;
    if (typeof value.crisis !== "string" || value.crisis.length > 12000) return false;
    if (!isPlainRecord(value.erlandia) || !isPlainRecord(value.players)) return false;
    for (const key of ["letters", "proposals", "secretActions", "eventLog", "rumors"]) {
      if (!Array.isArray(value[key]) || value[key].length > 10000) return false;
    }
    if (value.eventLog.some((entry: unknown) => typeof entry !== "string" || entry.length > 4000)) return false;
    return true;
  }

  // GET/POST remain unauthenticated until a server-verified identity/session is implemented.
  // Never expose this endpoint on a public deployment with real player secrets.
  app.get("/api/state", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(currentGameState);
  });

  app.post("/api/state", (req, res) => {
    try {
      if (!isValidGameState(req.body)) {
        return res.status(400).json({ error: "Invalid game state payload" });
      }
      const serialized = JSON.stringify(req.body);
      if (Buffer.byteLength(serialized, "utf8") > 1024 * 1024) {
        return res.status(413).json({ error: "Game state exceeds 1 MB limit" });
      }
      currentGameState = req.body;
      fs.writeFileSync(STATE_FILE, JSON.stringify(currentGameState, null, 2), "utf-8");
      return res.json({ success: true });
    } catch (err: any) {
      console.error("Failed to save state:", err);
      return res.status(500).json({ error: "Failed to save state" });
    }
  });

  // Google OAuth 2.0 Client credentials (defined in .env or AI Studio Settings)
  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
  const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";

  // Auth URL generator for Google Identity
  app.get("/api/auth/url", (req, res) => {
    try {
      const origin = (req.query.origin as string) || "http://localhost:3000";
      
      if (!GOOGLE_CLIENT_ID) {
        // Return demo status if client variables are empty
        return res.json({ demo: true });
      }

      const redirectUri = `${origin}/auth/callback`;
      const params = new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "openid profile email",
        state: origin, // Propagate client origin back
        prompt: "select_account"
      });

      res.json({ 
        url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` 
      });
    } catch (err: any) {
      console.error("Error generating OAuth URL:", err);
      res.status(500).json({ error: "Failed to generate Google auth URL" });
    }
  });

  // Google OAuth 2.0 Redirect Redirect Receiver (Callback)
  app.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
    const { code, state } = req.query;
    const clientOrigin = (state as string) || "http://localhost:3000";
    const redirectUri = `${clientOrigin}/auth/callback`;

    if (!code) {
      return res.send(`
        <html>
          <body style="background: #0A0703; color: #FFAAAA; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; padding: 20px;">
            <div style="border: 1px solid #FF5555; padding: 2rem; border-radius: 8px; background: #1C0808; max-width: 450px; text-align: center;">
              <h3>Код авторизации отсутствует</h3>
              <p style="font-size: 13px;">Не удалось получить код при входе через Google.</p>
              <button onclick="window.close()" style="background: #FF5555; border: none; color: white; padding: 8px 16px; border-radius: 4px; cursor: pointer;">Закрыть</button>
            </div>
          </body>
        </html>
      `);
    }

    try {
      // Exchange authorization code for access and ID tokens
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code: code as string,
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: "authorization_code"
        })
      });

      if (!tokenRes.ok) {
        const errorText = await tokenRes.text();
        throw new Error(`Google token exchange failed: ${errorText}`);
      }

      const tokens = await tokenRes.json();
      const accessToken = tokens.access_token;

      // Request user details from Google userinfo API
      const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      if (!userRes.ok) {
        throw new Error("Failed to retrieve Google userprofile details");
      }

      const googleUser = await userRes.json();
      const email = googleUser.email;
      const name = googleUser.name || googleUser.given_name || "Лик без имени";
      const picture = googleUser.picture || "";

      // Post back success message to opener window and close Popup
      res.send(`
        <html>
          <body style="background: #0A0703; color: #E8D5A3; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
            <div style="text-align: center; border: 1px solid #C9A84C; padding: 2rem; border-radius: 8px; background: #1C1208; max-width: 380px; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
              <h3 style="color: #C9A84C; margin-bottom: 8px; font-family: serif;">Печать Синода Пройдена!</h3>
              <p style="opacity: 0.82; font-size: 13.5px; line-height: 1.4;">Приветствуем в палатах, <b>${name}</b>.<br/>Ваша личность Gmail успешно заверена.</p>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ 
                    type: 'GOOGLE_AUTH_SUCCESS', 
                    user: { 
                      email: ${JSON.stringify(email)}, 
                      name: ${JSON.stringify(name)}, 
                      picture: ${JSON.stringify(picture)} 
                    } 
                  }, '*');
                  window.close();
                } else {
                  window.location.href = '/';
                }
              </script>
            </div>
          </body>
        </html>
      `);
    } catch (err: any) {
      console.error("Google Auth execution error:", err);
      res.status(500).send(`
        <html>
          <body style="background: #0D0505; color: #FFAAAA; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; padding: 20px;">
            <div style="border: 2px solid #FF5555; padding: 2rem; border-radius: 8px; background: #1C0808; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
              <h3 style="margin-top: 0; color: #FF5555; font-family: serif;">Ошибка Аутентификации Google</h3>
              <p style="font-size: 13px; line-height: 1.5; opacity: 0.9;">${err.message || err}</p>
              <p style="font-size: 11px; opacity: 0.6; margin-top: 15px; border-top: 1px dashed rgba(255,85,85,0.2); pt-15px;">
                Убедитесь, что <b>GOOGLE_CLIENT_ID</b> и <b>GOOGLE_CLIENT_SECRET</b> прописаны в переменных среды в боковом меню настроек AI Studio.
              </p>
              <div style="margin-top: 20px; text-align: right;">
                <button onclick="window.close()" style="background: #FF5555; border: none; color: white; padding: 8px 18px; border-radius: 4px; cursor: pointer; font-weight: bold;">Закрыть</button>
              </div>
            </div>
          </body>
        </html>
      `);
    }
  });

  // Deterministic local moderation. No external AI requests.
  app.post("/api/moderate", (req, res) => {
    const { content, contentType } = req.body || {};
    const value = typeof content === "string" ? content.trim() : "";
    if (!value) return res.json({ approved: true, feedback: "", penaltyGold: 0, penaltyInfluence: 0 });

    const compact = value.replace(/\s+/g, "");
    const repeated = /(.)\1{7,}/u.test(compact);
    const keyboardMash = /^[а-яёa-z0-9]{1,}$/iu.test(value) && value.length > 18 && !/[аеёиоуыэюяaeiou]/iu.test(value);
    const oocTerms = /\b(chatgpt|openai|iphone|айфон|программирование|дота|dota|лол|кек|пк|компьютер)\b/iu;
    const containsOoc = oocTerms.test(value);
    const approved = value.length <= 12000 && !repeated && !keyboardMash && !containsOoc;
    return res.json({
      approved,
      feedback: approved
        ? "Инквизиция не обнаружила явного нарушения игрового этикета. Послание принято."
        : "Послание задержано: обнаружен спам, бессмысленный набор символов или явный выход из роли. Мастер может пересмотреть решение вручную.",
      penaltyGold: approved ? 0 : 25,
      penaltyInfluence: approved ? 0 : 5,
      manualReview: true,
      source: "local-rules"
    });
  });

  // Deterministic local statutory checks. Final disputes remain with the human GM.
  app.post("/api/check-laws", (req, res) => {
    const raw = typeof req.body?.text === "string" ? req.body.text : "";
    const text = raw.toLocaleLowerCase("ru-RU");
    const rules = [
      { lawName: "Статут I: Государственная измена и посягательство на Престол", pattern: /свергнуть совет|свержени[ея] регент|убить регент|открыть ворота враг|призвать северн.*войск/u },
      { lawName: "Статут II: Междоусобные заговоры и тайный шпионаж", pattern: /нанять убийц|заказать убийств|подкупить отравител|отравить лорд|тайно устранить/u },
      { lawName: "Статут III: Нарушение тайны переписки и кража депеш", pattern: /вскрыть чуж.*письм|украсть депеш|обнародовать тайное письмо|опубликовать секретн.*переписк/u },
      { lawName: "Статут IV: Финансовая контрабанда и утаивание налогов", pattern: /тайно продать.*кристалл|сокрыть налог|обойти десятину|контрабанд.*казенн/u },
      { lawName: "Статут V: Запретное оккультное знание и ересь", pattern: /призвать свергнутого звездного мага|кровав.*печать душ|ритуал.*мертв.*звезд/u }
    ];
    const matched = rules.find(rule => rule.pattern.test(text));
    return res.json({
      violated: Boolean(matched),
      lawName: matched?.lawName || "",
      explanation: matched
        ? "В тексте обнаружены формулировки, совпадающие с признаками запрещённого деяния. Окончательное решение принимает мастер игры."
        : "Автоматические правила не выявили явного состава нарушения. Спорные случаи решает мастер игры.",
      punishmentText: matched ? "Возможное наказание: 15 Влияния и 10 Репутации; назначается мастером после рассмотрения." : "",
      source: "local-rules"
    });
  });

  // Deterministic crisis selection from the campaign's fixed event deck.
  app.post("/api/ai-gm/generate-crisis", (req, res) => {
    const { gameState } = req.body;
    const crises = [
      "На восточной границе пропали дозорные: в тумане слышен звон незнакомых колоколов.",
      "В порту Подгавани бастуют грузчики, требуя выплатить задержанное жалованье.",
      "В королевских амбарах обнаружена порча зерна; города требуют немедленно открыть запасы.",
      "Среди гильдий распространяется слух о поддельных монетах, и торговля начинает замирать.",
      "После ночного пожара в архиве исчезли карты приграничных земель и несколько печатей Совета."
    ];
    const month = Math.max(1, Number(gameState?.currentMonth) || 1);
    const season = Math.max(1, Number(gameState?.currentSeason) || 1);
    const stats = gameState?.kingdomStats || {};
    const pressure = Object.values(stats).reduce((sum: number, value: any) =>
      sum + (typeof value === "number" ? Math.abs(value) : 0), 0);
    const index = (month - 1 + (season - 1) * 2 + Math.floor(pressure / 100)) % crises.length;
    return res.json({ crisis: crises[index] });
  });

  // Scripted turn transition. Political decisions and intrigue remain under the human GM.
  app.post("/api/ai-gm/take-turn", (req, res) => {
    try {
      const { gameState } = req.body;
      if (!gameState) return res.status(400).json({ error: "Game state is missing" });
      const transition = advanceCalendar(gameState);
      currentGameState = transition.state;
      fs.writeFileSync(STATE_FILE, JSON.stringify(currentGameState, null, 2), "utf-8");
      return res.json(currentGameState);
    } catch (error: any) {
      console.error("Scripted turn transition error:", error);
      return res.status(400).json({ error: error.message || "Failed to advance game phase" });
    }
  });

  // Helper for generating deterministic 32x32 procedural pixel art when AI is unavailable or fails
  function getProceduralPixelArt(faction: string, name: string): string {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const seed = Math.abs(hash);

    // Baseline definitions
    let main = "#C9A84C"; // Gold
    let sec = "#C94040"; // Crimson
    let hair = "#543C2E"; // Chestnut Brown
    let skin = "#F8D4BC"; // Light Rose skin
    let eye = "#22C55E"; // Green eyes
    let bgStart = "#241508";
    let bgEnd = "#070402";

    if (faction === "ierarch") {
      main = "#991B1B"; // Deep red bishop robe
      sec = "#D97706"; // Gold decoration
      hair = "#E2E8F0"; // Silver-white hair
      eye = "#3B82F6"; // Celestial blue eyes
      bgStart = "#2D1414";
      bgEnd = "#0F0505";
    } else if (faction === "wisest") {
      main = "#6D28D9"; // Mystic purple
      sec = "#06B6D4"; // Radiant cyan highlights
      hair = "#C084FC"; // Lavender strands
      eye = "#EC4899"; // Faint purple-pink glow
      bgStart = "#1E112C";
      bgEnd = "#09030E";
    } else if (faction === "keeper") {
      main = "#1E40AF"; // Royal Court Blue
      sec = "#475569"; // Slate gray
      hair = "#94A3B8"; // Powdered hair
      eye = "#0EA5E9"; // Sharp sapphire eyes
      bgStart = "#111827";
      bgEnd = "#030712";
    } else if (faction === "shadow") {
      main = "#312E81"; // Midnight Indigo
      sec = "#1E1B4B"; // Void black cloth
      hair = "#4338CA"; // Dark violet
      eye = "#EF4444"; // Piercing red assassin mask eyes
      bgStart = "#100B1A";
      bgEnd = "#04020A";
    } else if (faction === "people") {
      main = "#065F46"; // Rebel green leather
      sec = "#92400E"; // Deep worn leather
      hair = "#D97706"; // Fire-orange hair
      eye = "#10B981"; // Bravery emerald eyes
      bgStart = "#131E17";
      bgEnd = "#040A06";
    } else if (faction === "marshal") {
      main = "#991B1B"; // Crimson banner cape
      sec = "#4F46E5"; // Steel blue sash
      hair = "#1F2937"; // Midnight dark hair
      eye = "#22C55E"; // Heavy commander gaze
      bgStart = "#291515";
      bgEnd = "#0A0303";
    } else if (faction === "seneschal") {
      main = "#D97706"; // Rich Gold bullion
      sec = "#047857"; // Merchant emerald silk
      hair = "#78350F"; // Chestnut curls
      eye = "#EAB308"; // Golden dynamic coin shimmer
      bgStart = "#201A10";
      bgEnd = "#070503";
    } else if (faction === "ambassador") {
      main = "#701A75"; // Imperial magenta velvet
      sec = "#F472B6"; // Rose gold satin
      hair = "#1E2937"; // Onyx black hair
      eye = "#D946EF"; // Lilac diplomatic eyes
      bgStart = "#241320";
      bgEnd = "#0A030A";
    }

    const skinShadow = "#C68642"; // Deep skin shading

    const grid: string[][] = Array(32).fill(null).map(() => Array(32).fill("bg"));

    // 1. CHASSIS CARD BOUNDARY FRAME (Ornate retro copper-gold game board border)
    const borderCol = "#C99A2D"; // High brightness rim
    const darkBorderCol = "#634A11"; // Shadowed inner frame
    for (let i = 1; i <= 30; i++) {
      grid[1][i] = borderCol;
      grid[i][1] = borderCol;
      grid[30][i] = borderCol;
      grid[i][30] = borderCol;
    }
    for (let i = 2; i <= 29; i++) {
      grid[2][i] = darkBorderCol;
      grid[i][2] = darkBorderCol;
      grid[29][i] = darkBorderCol;
      grid[i][29] = darkBorderCol;
    }
    // High-contrast corner ornaments
    const stud = "#FDE047";
    grid[1][1] = stud; grid[1][2] = stud; grid[2][1] = stud;
    grid[1][30] = stud; grid[1][29] = stud; grid[2][30] = stud;
    grid[30][1] = stud; grid[30][2] = stud; grid[29][1] = stud;
    grid[30][30] = stud; grid[30][29] = stud; grid[29][30] = stud;

    // 2. BACKDROP CAPE DRAPE (Rows 22-28, draping the shoulders)
    for (let r = 22; r <= 28; r++) {
      for (let c = 5; c <= 8; c++) grid[r][c] = sec;
      for (let c = 23; c <= 26; c++) grid[r][c] = sec;
    }

    // 3. MAIN TUNIC / CHEST ARMOR & PAULDRONS (Rows 22-31, columns 9-22)
    const chestShadow = "#150D06";
    for (let r = 22; r <= 31; r++) {
      for (let c = 9; c <= 22; c++) {
        grid[r][c] = (c >= 17) ? chestShadow : main;
      }
    }

    // Steel-forged shoulders/pauldrons over cape
    const armorIron = "#475569";
    const armorSteel = "#94A3B8";
    const armorShade = "#1E293B";
    for (let r = 23; r <= 28; r++) {
      for (let c = 6; c <= 11; c++) {
        if (r + c < 34) {
          grid[r][c] = (c % 2 === 0) ? armorSteel : armorIron;
        }
      }
      for (let c = 20; c <= 25; c++) {
        if (r - c < 5) {
          grid[r][c] = armorShade;
        }
      }
    }

    // Gold Chain & Guild Medallion Clasp
    grid[24][14] = "#D97706"; grid[24][17] = "#D97706";
    grid[25][15] = sec; grid[25][16] = sec;
    grid[26][15] = "#FFFFFF"; grid[26][16] = sec; // Brilliant center crystal
    grid[27][15] = sec; grid[27][16] = sec;

    // 4. NECK & FACE
    // Neck
    for (let r = 20; r <= 22; r++) {
      for (let c = 13; c <= 18; c++) {
        grid[r][c] = skinShadow;
      }
    }
    // Face skin base
    for (let r = 10; r <= 19; r++) {
      for (let c = 11; c <= 20; c++) {
        grid[r][c] = (c >= 17) ? skinShadow : skin;
      }
    }

    // 5. ANATOMICAL FACIAL FEATURES
    // Determined Eyebrows
    const browCol = "#1E2937";
    grid[11][11] = browCol; grid[11][12] = browCol; grid[11][13] = browCol;
    grid[11][18] = browCol; grid[11][19] = browCol; grid[11][20] = browCol;

    // Detailed Eyes with pupils & sparkling reflections
    grid[12][12] = eye; grid[12][13] = "#FFFFFF"; grid[12][14] = "#111111";
    grid[13][12] = eye; grid[13][13] = eye;        grid[13][14] = "#111111";

    grid[12][17] = eye; grid[12][18] = "#FFFFFF"; grid[12][19] = "#111111";
    grid[13][17] = eye; grid[13][18] = eye;        grid[13][19] = "#111111";

    // 3D Shaded nose structure
    grid[15][15] = skin;      grid[15][16] = skinShadow;
    grid[16][15] = skin;      grid[16][16] = skinShadow;
    grid[17][15] = skinShadow; grid[17][16] = "#8D5524";

    // Shaded mouth line
    grid[18][14] = "#9B1C1C"; grid[18][15] = "#7F1D1D"; grid[18][16] = "#9B1C1C";

    // Optional beard stubble or mysterious face mask
    if (faction === "shadow") {
      // Full Assassin Leather Mask (Mysterious dark cover over lower face)
      for (let r = 14; r <= 20; r++) {
        for (let c = 11; c <= 20; c++) {
          if (r === 14 && (c <= 12 || c >= 19)) continue;
          grid[r][c] = ((c + r) % 3 === 0) ? "#1E1B4B" : "#0A0512";
        }
      }
      grid[17][13] = "#718096"; // Silver cheek rivets
      grid[17][18] = "#718096";
    } else if (faction === "ierarch" || faction === "wisest" || faction === "keeper") {
      // Long braided sage beard
      for (let r = 19; r <= 22; r++) {
        for (let c = 11; c <= 20; c++) {
          if (r === 19 && (c === 15 || c === 16)) continue;
          grid[r][c] = (c % 2 === 0) ? hair : "#27272A";
        }
      }
    } else if (faction === "people" || faction === "marshal" || faction === "seneschal") {
      // Warrior / Leader rugged stubble shadows
      grid[19][12] = "#71717A"; grid[19][13] = "#71717A"; 
      grid[19][18] = "#71717A"; grid[19][19] = "#71717A";
      grid[20][14] = "#52525B"; grid[20][15] = "#52525B"; grid[20][16] = "#52525B"; grid[20][17] = "#52525B";
    }

    // 6. CLASS HEADWEAR, HELMETS OR ROYAL CROWNS
    if (faction === "ierarch") {
      // Intricate holy bishop crown (Mitre)
      for (let r = 3; r <= 9; r++) {
        const halfWidth = 9 - r;
        for (let c = 16 - halfWidth; c <= 15 + halfWidth; c++) {
          if (c >= 10 && c <= 21) {
            if (c === 15 || c === 16) {
              grid[r][c] = "#D97706"; // Core gold trim
            } else if (r === 6) {
              grid[r][c] = "#D97706"; // Horizontal gold belt
            } else {
              grid[r][c] = "#F8FAFC"; // Holy silver linen fabric
            }
          }
        }
      }
      // Top golden cross
      grid[1][15] = "#FBBF24"; grid[1][16] = "#FBBF24";
      grid[2][14] = "#FBBF24"; grid[2][15] = "#FBBF24"; grid[2][16] = "#FBBF24"; grid[2][17] = "#FBBF24";
      grid[3][15] = "#FBBF24"; grid[3][16] = "#FBBF24";
    } else if (faction === "wisest") {
      // Forehead mystical glowing headband
      for (let c = 11; c <= 19; c++) {
        grid[10][c] = "#06B6D4"; // Cyan glowing circlet
      }
      grid[9][15] = "#EC4899"; grid[9][16] = "#EC4899"; // Glowing Pink crystal
      // Long sweeping lavender wizard locks down sides
      for (let r = 5; r <= 21; r++) {
        grid[r][9] = hair; grid[r][10] = "#D8B4FE";
        grid[r][21] = "#A855F7"; grid[r][22] = hair;
      }
    } else if (faction === "keeper") {
      // Majestic Judge silver wig with gold circlet base
      for (let r = 5; r <= 19; r++) {
        if (r < 10) {
          for (let c = 8; c <= 23; c++) {
            grid[r][c] = (c % 2 === 0) ? "#E2E8F0" : "#CBD5E1";
          }
        } else {
          // Powdered curly rolls on the sides
          grid[r][8] = "#CBD5E1"; grid[r][9] = "#E2E8F0"; grid[r][10] = "#94A3B8";
          grid[r][21] = "#94A3B8"; grid[r][22] = "#E2E8F0"; grid[r][23] = "#CBD5E1";
        }
      }
      grid[7][14] = "#F59E0B"; grid[7][15] = "#FBBF24"; grid[7][16] = "#FBBF24"; grid[7][17] = "#F59E0B"; // Gold justice bar
    } else if (faction === "shadow") {
      // Royal midnight purple gothic hood engulfing the face with dark shadows
      for (let r = 3; r <= 21; r++) {
        for (let c = 8; c <= 23; c++) {
          if (r < 10 || c < 11 || c > 21) {
            if (r === 3 || c === 8 || c === 23) {
              grid[r][c] = "#1E1B4B"; // Purple border
            } else {
              grid[r][c] = "#07040B"; // Void black hood
            }
          }
        }
      }
      for (let r = 10; r <= 13; r++) {
        grid[r][11] = "#020105";
        grid[r][21] = "#020105";
      }
    } else if (faction === "people") {
      // Rebel bandit band with disheveled fire ginger wild hair
      const hLight = "#F97316";
      for (let r = 4; r <= 11; r++) {
        for (let c = 8; c <= 23; c++) {
          if (r < 8 || c < 12 || c > 19) {
            grid[r][c] = ((c + r) % 2 === 0) ? hair : hLight;
          }
        }
      }
      for (let r = 11; r <= 22; r++) {
        grid[r][8] = hair; grid[r][9] = hLight;
        grid[r][22] = hLight; grid[r][23] = hair;
      }
      // Leather forehead bandana wrap
      for (let c = 11; c <= 20; c++) {
        grid[10][c] = "#78350F";
      }
      grid[10][15] = "#EF4444"; grid[10][16] = "#EF4444";
    } else if (faction === "marshal") {
      // High commander steel helmet with large golden visor wings
      for (let r = 4; r <= 10; r++) {
        for (let c = 9; c <= 22; c++) {
          if (r < 9 || c < 11 || c > 20) {
            grid[r][c] = (c % 2 === 0) ? "#64748B" : "#475569";
          }
        }
      }
      // Wing horns
      for (let r = 3; r <= 7; r++) {
        grid[r][8] = "#D97706";
        grid[r][23] = "#D97706";
      }
      grid[2][7] = "#FBBF24"; grid[2][24] = "#FBBF24";
      // Flowing red plume
      for (let r = 1; r <= 3; r++) {
        for (let c = 13; c <= 18; c++) grid[r][c] = "#DC2626";
      }
    } else if (faction === "seneschal") {
      // Golden curls & Majestic crown studded with diamonds and emerald gems
      for (let r = 7; r <= 15; r++) {
        grid[r][9] = hair; grid[r][10] = hair;
        grid[r][21] = hair; grid[r][22] = hair;
      }
      for (let r = 3; r <= 7; r++) {
        for (let c = 8; c <= 23; c++) {
          if (r === 7) {
            grid[r][c] = "#854D0E";
          } else if (r === 6) {
            if (c % 4 === 0) grid[r][c] = "#EF4444"; // Ruby gem
            else if (c % 4 === 2) grid[r][c] = "#10B981"; // Emerald gem
            else grid[r][c] = "#FBBF24";
          } else {
            const isSpire = (c === 8 || c === 11 || c === 15 || c === 16 || c === 20 || c === 23);
            if (isSpire) grid[r][c] = "#FBBF24";
          }
        }
      }
      grid[2][15] = "#10B981"; grid[2][16] = "#10B981";
    } else if (faction === "ambassador") {
      // Seductive black locks & magnificent pink imperial tall cap
      for (let r = 8; r <= 16; r++) {
        grid[r][9] = "#1E2937"; grid[r][10] = "#1E2937";
        grid[r][21] = "#1E2937"; grid[r][22] = "#1E2937";
      }
      for (let r = 3; r <= 7; r++) {
        const w = 7 - r;
        for (let c = 16 - w; c <= 15 + w; c++) {
          if (c >= 9 && c <= 22) {
            grid[r][c] = (c === 9 || c === 22 || r === 3) ? "#F472B6" : "#701A75";
          }
        }
      }
      for (let c = 9; c <= 22; c++) {
        grid[7][c] = "#F59E0B"; // bottom crown ring
      }
    } else {
      // Generic King crown for Game Master / other
      for (let r = 4; r <= 7; r++) {
        for (let c = 9; c <= 22; c++) {
          if (r === 7) grid[r][c] = "#854D0E";
          else if (r === 6) grid[r][c] = "#FBBF24";
          else {
            if (c === 9 || c === 12 || c === 15 || c === 16 || c === 19 || c === 22) {
              grid[r][c] = "#FDE047";
            }
          }
        }
      }
      for (let r = 8; r <= 20; r++) {
        grid[r][9] = hair; grid[r][10] = hair;
        grid[r][21] = hair; grid[r][22] = hair;
      }
    }

    // Paint pixels into output SVGs
    let rects = "";
    for (let r = 0; r < 32; r++) {
      for (let c = 0; c < 32; c++) {
        const color = grid[r][c];
        if (color !== "bg") {
          rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="${color}" />`;
        }
      }
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="100%" height="100%" style="image-rendering: pixelated; shape-rendering: crispEdges;">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bgStart}" />
          <stop offset="100%" stop-color="${bgEnd}" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" fill="url(#bgGrad)" />
      ${rects}
    </svg>`;

    return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  }

  // Deterministic procedural heraldic avatar.
  app.post("/api/generate-avatar", (req, res) => {
    try {
      const { faction, playerName } = req.body;
      const avatarUrl = getProceduralPixelArt(faction || "other", playerName || "Боярин");
      return res.json({ avatarUrl, source: "procedural" });
    } catch (error: any) {
      console.error("Procedural avatar error:", error);
      return res.status(500).json({ error: "Failed to generate avatar" });
    }
  });

  // Compile a factual chronicle from the event log; secret correspondence stays private.
  app.post("/api/generate-chronicles", (req, res) => {
    const { eventLog, letters, proposals } = req.body;
    const recentEvents = Array.isArray(eventLog) ? eventLog.slice(-12).map((item: unknown) => `• ${String(item)}`) : [];
    const publicLetters = Array.isArray(letters) ? letters.filter((letter: any) => !letter?.secret).slice(-8) : [];
    const publicNotes = publicLetters.map((letter: any) => `• ${letter.fromName || "Совет"} → ${letter.toName || "Совет"}: ${String(letter.text || "").slice(0, 240)}`);
    const closedProposals = Array.isArray(proposals) ? proposals.filter((proposal: any) => proposal?.closed).slice(-8) : [];
    const proposalNotes = closedProposals.map((proposal: any) => `• ${proposal.title || "Указ"} — ${proposal.desc || "без описания"}`);
    const sections = [
      "ЛЕТОПИСЬ ЭРЛАНДИИ", "", "События Совета",
      ...(recentEvents.length ? recentEvents : ["• В журнале пока нет записей."]),
      "", "Решения", ...(proposalNotes.length ? proposalNotes : ["• Закрытых предложений пока нет."]),
      "", "Открытая переписка", ...(publicNotes.length ? publicNotes : ["• Публичных писем пока нет."]),
      "", "Тайные письма и действия в эту летопись не включаются."
    ];
    return res.json({ chroniclesText: sections.join("\n") });
  });

  // Build a deterministic finale from recorded faction resources and public events.
  app.post("/api/generate-finale", (req, res) => {
    const { players, eventLog } = req.body;
    const standings = Object.entries(players || {})
      .map(([faction, player]: [string, any]) => `• ${player?.name || faction}: золото ${Number(player?.gold || 0)}, влияние ${Number(player?.influence || 0)}, репутация ${Number(player?.reputation || 0)}`)
      .slice(0, 12);
    const recentEvents = Array.isArray(eventLog) ? eventLog.slice(-10).map((item: unknown) => `• ${String(item)}`) : [];
    const finaleText = [
      "ВЕЛИКИЙ ИТОГ СОВЕТА ЭРЛАНДИИ", "",
      "Состояние фракций", ...(standings.length ? standings : ["• В Совете пока нет участников."]),
      "", "Последние события", ...(recentEvents.length ? recentEvents : ["• Совет не оставил записей в летописи."]),
      "", "Финальный вердикт и дальнейшую судьбу королевства определяет мастер игры."
    ].join("\n");
    return res.json({ finaleText });
  });

  // Rumour verification is deliberately conservative: without a matching recorded fact,
  // the script never declares a rumour true or false and leaves judgement to the GM.
  app.post("/api/check-rumor-inquisition", (req, res) => {
    const rumorText = String(req.body?.rumorText || "").trim();
    if (!rumorText) {
      return res.json({ verdict: "Неизвестно", explanation: "Слух не содержит текста; Инквизиции нечего проверять." });
    }
    const normalized = rumorText.toLocaleLowerCase("ru");
    const evidence = [
      ...(Array.isArray(req.body?.eventLog) ? req.body.eventLog.map((x: any) => String(x)) : []),
      ...(Array.isArray(req.body?.secretActions) ? req.body.secretActions.map((x: any) => String(x?.result || x?.description || x?.text || "")) : []),
      ...(Array.isArray(req.body?.letters) ? req.body.letters.filter((x: any) => x?.published && !x?.secret).map((x: any) => String(x?.text || "")) : [])
    ].filter(Boolean);
    const matching = evidence.find((item: string) => {
      const words = normalized.split(/[^\p{L}\p{N}]+/u).filter((word: string) => word.length >= 5);
      return words.length > 0 && words.filter((word: string) => item.toLocaleLowerCase("ru").includes(word)).length >= Math.min(2, words.length);
    });
    if (matching) {
      return res.json({ verdict: "Частично верно", explanation: "В открытых записях обнаружено текстовое совпадение. Оно не подтверждает весь слух; окончательный вывод делает мастер игры." });
    }
    return res.json({ verdict: "Неизвестно", explanation: "В доступных записях нет достаточных доказательств. Тайные сведения не раскрываются автоматической проверкой; решение остаётся за мастером игры." });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
