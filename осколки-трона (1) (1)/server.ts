import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Offline edition: gameplay never calls Gemini or any external model.
const apiKey = "";
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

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

  // GET State endpoint
  app.get("/api/state", (req, res) => {
    res.json(currentGameState);
  });

  // POST State endpoint
  app.post("/api/state", (req, res) => {
    try {
      currentGameState = req.body;
      fs.writeFileSync(STATE_FILE, JSON.stringify(currentGameState, null, 2), "utf-8");
      res.json({ success: true });
    } catch (err: any) {
      console.error("Failed to save state:", err);
      res.status(500).json({ error: "Failed to save state" });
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

  // API Route for dialogue & message moderation by Gemini AI
  app.post("/api/moderate", async (req, res) => {
    try {
      const { contentType, content, playerName, factionName } = req.body;
      
      if (!content || !content.trim()) {
        return res.json({ approved: true, feedback: "", penaltyGold: 0, penaltyInfluence: 0 });
      }

      if (!apiKey) {
        console.info("Offline mode: moderation is left to the game master.");
        return res.json({ approved: true, feedback: "ИИ-цензура временно спит, так как ключ API не настроен.", penaltyGold: 0, penaltyInfluence: 0 });
      }

      const prompt = `Ролевая игра по средневековому фэнтези: "Осколки Трона — Совет Эрландии".
Игрок ${playerName} из фракции "${factionName}" отправляет следующее послание (${contentType === "letter" ? "Дипломатическое письмо" : "Тайная интрига / действие"}):
"${content}"

Ты — Суровый Великий Магистр-Инквизитор Хранителей Истины Королевства. Твоя священная обязанность — проверять все письма вельмож и тайные приказы на предмет "откровенного бреда" или нарушения ролевого этикета.

Твой вердикт должен основываться на следующих правилах:
1. Выход из роли (OOC/ООС): Использование чисто современного сленга ("лол", "кек", "го в доту", "чатгпт", "программирование", "пк", "айфон"), спама, бессмысленных наборов символов ("фывавфыа", "ааааа") — является бредом и карается!
2. Игровые интриги, угрозы войны, требования выкупов, оскорбления персонажей в ролевом стиле, яд, предательства, шпионаж — это ОТЛИЧНЫЙ ролевой контент. Это одобряется! Одобряй любые заговоры, если они написаны в духе средневековья.
3. Токсичность реальная (оскорбления матерей, расизм, угрозы в реальной жизни) — карается жестоко.

Верни строго JSON объект с такой структурой:
{
  "approved": boolean (true если это атмосферный игровой текст, false если это бред, ломает атмосферу или спам),
  "feedback": "Строка с красивым ироничным ролевым вердиктом Инквизиции на русском языке, объясняющим, почему письмо/действие заблокировано/перехвачено, либо дающая наводку",
  "penaltyGold": integer от 15 до 40 (размер штрафа золотом за нарушение, накладывается только если approved === false),
  "penaltyInfluence": integer от 3 до 9 (размер штрафа влиянием за нарушение, накладывается только если approved === false)
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              approved: { type: Type.BOOLEAN },
              feedback: { type: Type.STRING },
              penaltyGold: { type: Type.INTEGER },
              penaltyInfluence: { type: Type.INTEGER }
            },
            required: ["approved", "feedback", "penaltyGold", "penaltyInfluence"]
          }
        }
      });

      const responseText = response.text || "{}";
      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("AI Moderation error:", error);
      // Fallback in case of server/API issues
      res.json({ approved: true, feedback: "", penaltyGold: 0, penaltyInfluence: 0 });
    }
  });

  // API Route to beautify/improve draft letters into immersive medieval diplomat style
  app.post("/api/beautify", async (req, res) => {
    try {
      const { text, fromFaction, toFaction } = req.body;
      if (!text || !text.trim()) {
        return res.json({ beautifiedText: "" });
      }

      if (!apiKey) {
        const recipient = String(toFaction || "Совету Эрландии").trim();
        const sender = String(fromFaction || "Советник").trim();
        const beautifiedText = `К ${recipient},

${String(text).trim()}

С почтением,
${sender}.`;
        return res.json({ beautifiedText });
      }

      const prompt = `Ролевая игра по средневековому фэнтези: "Осколки Трона — Совет Эрландии".
Отправитель (фракция): "${fromFaction || "Неизвестно"}"
Получатель (фракция): "${toFaction || "Всему Совету / Мастеру"}"
Текст заготовки (черновик игрока):
"${text}"

Ты — Высокопрофессиональный Королевский Писарь и Дипломатический Глашатай Эрландского королевства.
Твоя задача — превратить заготовку (черновик письма), написанную вполне обычным современным или небрежным языком, в ГОРЯЧЕЕ, ИММЕРСИВНОЕ, ВЫСОКОСТИЛЬНОЕ средневековое дипломатическое послание!

Правила стилизации:
1. Письмо должно содержать величественное и изысканное приветствие, подобающее статусу получателя (например, "Его Светлости...", "Благочестивому отцу...", "Нашему верному союзнику...", "Многоуважаемым членам тайного синедриона...").
2. Тон письма должен строго соответствовать культуре и характеру фракции-отправителя (например, Иерарх говорит с религиозным пафосом, Сенешаль — с подсчётом выгод и умом дельца, Магистр Теней — вкрадчиво, вежливо и туманно, Маршал — прямо, сурово по-военному, Народ — эмоционально и пылко, Мудрейшие — высокоэрудированно и философски).
3. Послание должно звучать интригующе, красиво и наполнено атмосферой заговоров. Используй красивые речевые обороты, архаизмы (приемлемые, не мешающие пониманию сути), обращения, упрёки или комплименты.
4. ОЧЕНЬ ВАЖНО: Ни в коем случае НЕ теряй суть черновика игрока! Каждое условие, предложение, угроза или договоренность из оригинального текста должны быть бережно и точно перенесены в новый текст, просто в благородной и красивой форме.
5. Не добавляй лишних выдуманных условий (например, новых сумм денег или дат, если их нет в черновике), работай строго с тем, что написал игрок, облагораживая это.

Верни строго JSON объект с такой структурой:
{
  "beautifiedText": "Стилизованный, чистый, готовый текст письма на русском языке"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              beautifiedText: { type: Type.STRING }
            },
            required: ["beautifiedText"]
          }
        }
      });

      const responseText = response.text || "{}";
      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("AI Beautification error:", error);
      res.json({ beautifiedText: req.body?.text || "" });
    }
  });

  // API Route to check letters/rumors for Erlandia Kingdom statutory law violations
  app.post("/api/check-laws", async (req, res) => {
    try {
      const { text, faction, type } = req.body;
      
      if (!text || !text.trim()) {
        return res.json({ violated: false, lawName: "", explanation: "Автоматическая проверка отключена; спорные случаи решает мастер игры.", punishmentText: "" });
      }

      if (!apiKey) {
        console.info("Offline mode: legal decisions are left to the game master.");
        return res.json({ violated: false, lawName: "", explanation: "", punishmentText: "" });
      }

      const prompt = `Ролевая игра по средневековому фэнтези: "Осколки Трона — Совет Эрландии".
Текст сообщения/письма/слуха от фракции/игрока "${faction || "Неизвестного"}" (Тип: ${type === "rumor" ? "Публичный Слух" : "Тайное или Дипломатическое письмо"}):
"${text}"

Ты — Верховный Лорд-Судья и Хранитель Свода Законов Эрландии. Твоя задача — проверить этот текст на соответствие Своду Королевских Статутов (законов страны) и вынести мудрое решение:
1. Статут I: Государственная измена и посягательство на Престол (явный сговор с дикими племенами Севера, призывы свергнуть Совет Синода, оскорбление чести Регента).
2. Статут II: Междоусобные заговоры и тайный шпионаж (прямой наем тайных убийц, подкуп отравителей, умышленный подрыв влияния других Домов или членов Совета).
3. Статут III: Нарушение тайны переписки и кража депеш (незаконное вскрытие писем, предание огласке закрытых/секретных посланий других Домов).
4. Статут IV: Финансовая контрабанда и утаивание налогов (тайные продажи государственных ресурсов/кристаллов контрабандистам в обход десятины Казны и Храма).
5. Статут V: Запретное оккультное знание и ересь (темные ритуалы, призывы свергнутого Звездного Мага, кровавые печати душ).

Если в тексте игрока явно планируется, обсуждается или приказывается совершить действие из этих правонарушений (например, он пишет: "давайте продадим кристаллы тайно северянам", "я нанял убийц для Лорда", или "мы вскрыли депешу"), то письмо считается Нарушающим Закон (violated = true).
Будь объективен. Обычные споры советников, торговые маневры, легальная наука и легальная магия НЕ являются нарушением.

Верни строго JSON объект следующего вида (без форматирующего markdown мусора):
{
  "violated": boolean,
  "lawName": "Имя статута (например: 'Статут IV: Финансовая контрабанда' или пусто если violated=false)",
  "explanation": "Иммерсивное судебное заключение Верховного Судьи на русском, почему это нарушает закон, и предостережение",
  "punishmentText": "Штраф 15 Влияния и 10 Репутации (или другое средневековое наказание)"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              violated: { type: Type.BOOLEAN },
              lawName: { type: Type.STRING },
              explanation: { type: Type.STRING },
              punishmentText: { type: Type.STRING }
            },
            required: ["violated", "lawName", "explanation", "punishmentText"]
          }
        }
      });

      const responseText = response.text || "{}";
      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("AI check-laws error:", error);
      res.json({ violated: false, lawName: "", explanation: "", punishmentText: "" });
    }
  });

  // API Route to generate a tactical/political crisis using Gemini
  app.post("/api/ai-gm/generate-crisis", async (req, res) => {
    try {
      const { gameState } = req.body;
      
      if (!apiKey) {
        const crises = [
          "На восточной границе пропали дозорные: в тумане слышен звон незнакомых колоколов.",
          "В порту Подгавани бастуют грузчики, требуя выплатить задержанное жалованье.",
          "В королевских амбарах обнаружена порча зерна; города требуют немедленно открыть запасы.",
          "Среди гильдий распространяется слух о поддельных монетах, и торговля начинает замирать.",
          "После ночного пожара в архиве исчезли карты приграничных земель и несколько печатей Совета."
        ];
        const index = Math.abs(Number(gameState?.currentMonth || 1) - 1) % crises.length;
        return res.json({ crisis: crises[index] });
      }
      const statsText = gameState 
        ? `Казна: ${gameState.kingdomStats?.treasury ?? "норм"}, Стабильность: ${gameState.kingdomStats?.stability ?? "норм"}, Армия: ${gameState.kingdomStats?.military ?? "норм"}, Народное доверие: ${gameState.kingdomStats?.popularTrust ?? "норм"}, Налоги: ${gameState.kingdomStats?.taxes ?? "норм"}, Магия: ${gameState.kingdomStats?.magic ?? "норм"}`
        : "показатели средние";

      const prompt = `Ролевая игра по средневековому фэнтези: "Осколки Трона — Совет Эрландии".
Текущие показатели Королевства: ${statsText}.
Ты — Верховный Сюжетный ИИ-Ведущий. Твоя задача — сгенерировать ОДИН очень зрелищный, неожиданный, напряженный кризис государственного масштаба на русском языке.
Кризис должен звучать эпично, мрачно и средневеково (в стиле "Игра престолов"). Будь лаконичен (2-3 емких, атмосферных предложения), чтобы текст поместился в окошко объявления бед.
Опиши событие, которое ставит перед выбором или грозит бедой (например: порча посевов спорами бездны, забастовка рудокопов из-за невыплаты золота, появление культа мертвой звезды, дерзкое пограничное столкновение с северянами).

Формат ответа — строго JSON (без разметки markdown):
{
  "crisis": "Текст кризиса..."
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const responseText = response.text || "{}";
      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("AI generate-crisis error:", error);
      res.json({ crisis: "На рубежах страны замечены подозрительные перемещения войск северной империи." });
    }
  });

  // API Route for AI Game Master to automatically take a turn, update and return state
  app.post("/api/ai-gm/take-turn", async (req, res) => {
    try {
      const { gameState } = req.body;
      if (!gameState) {
        return res.status(400).json({ error: "Game state is missing" });
      }

      if (!apiKey) {
        // A no-AI turn only advances the calendar; the human GM resolves proposals and intrigue.
        const nextState = JSON.parse(JSON.stringify(gameState));
        const events = Array.isArray(nextState.eventLog) ? [...nextState.eventLog] : [];
        const phaseCount = 5;
        const currentPhase = Number.isInteger(nextState.currentPhaseIdx) ? nextState.currentPhaseIdx : 0;
        if (currentPhase >= phaseCount - 1) {
          nextState.currentPhaseIdx = 0;
          nextState.currentMonth = (Number(nextState.currentMonth) || 1) + 1;
          nextState.currentSeason = Math.floor((nextState.currentMonth - 1) / 3) + 1;
          for (const player of Object.values(nextState.players || {}) as any[]) {
            player.actionsLeft = 3;
          }
          events.push(`Завершён месяц ${nextState.currentMonth - 1}. Мастер может вручную подвести итоги Совета.`);
        } else {
          nextState.currentPhaseIdx = currentPhase + 1;
          events.push(`Мастер перевёл Совет в следующую фазу (${nextState.currentPhaseIdx + 1}/${phaseCount}).`);
        }
        nextState.eventLog = events.slice(-100);
        currentGameState = nextState;
        fs.writeFileSync(STATE_FILE, JSON.stringify(currentGameState, null, 2), "utf-8");
        return res.json(currentGameState);
      }
      const prompt = `Ты — Всесильный ИИ-Ведущий (Grand Game Master), плетущий сюжет в настольной ролевой игре "Осколки Трона — Совет Эрландии".
Твоя цель — обработать текущий цикл игры (ход) и выдать полностью скорректированный, обновленный GameState в формате JSON.

Выполни следующие последовательные действия:
1. Обработай голоса по всем ОТКРЫТЫМ законопроектам (где closed === false в proposals):
   - Оцени, кто и как проголосовал (из голосов фракций, записанных во фракционных ключах. Например, proposals[idx].votes - это Record<string, boolean>).
   - Если законопроект имеет хотя бы 1 голос или фаза завершается, закрой его (присвой closed = true).
   - Если большинство проголосовало "за" (true), напиши в логи Совета, что закон ПРИНЯТ, и скорректируй показатели Erlandia (Казна, Стабильность, Армия, Налог, Народное_доверие, Магия) от -15 до +20 баллов в зависимости от сути закона! 
   - Если большинство "против" (false) или ничья, указ ОТКЛОНЕН, отрази последствия в логах.
2. Рассмотри все ТАЙНЫЕ ДЕЙСТВИЯ (secretActions), у которых masterRead === false:
   - Придумай и запиши художественный, атмосферный результат действия в детальном ролевом стиле на русском языке.
   - Скорректируй золотишко (gold), влияние (influence) или репутацию (reputation) фракции-отправителя на основе твоего суждения об успешности интриги. (Успешное дело увеличивает силу, провал — отнимает!). Придумай это щедро и ролево.
   - Пометь эти действия как masterRead = true.
3. Рассмотри письма с юридическими нарушениями (legalViolation.violated === true):
   - Если такое письмо было обнародовано (published === true) или перехвачено тайными интригами, оштрафуй виновника на 15 Влияния и 10 Репутации, и внеси это суровое решение церковного суда в eventLog Совета. Поставь в письме 'legalViolation.penaltyApplied' = true.
4. Продвинь фазу заседания. Если текущая фаза (currentPhaseIdx) — последняя (№4 или №5), сбрось её на начало следующего месяца:
   - Увеличь currentMonth на 1.
   - Начисли всем игрокам standard +3 действия (actionsLeft = 3) на новый цикл.
5. Сгенерируй новый Кризис государства (crisis):
   - Создай неожиданный, крутой средневековый кризис (набег кочевников, золотой кризис, шепот звездных колдунов, бунт на баррикадах), который идеально подходит под текущие показатели Erlandia и под следующий сезон.
6. Составь НАСТОЯЩИЕ ЛИЧНЫЕ ПИСЬМА от близких родственников, фамильных вассалов или представителей Дома для КАЖДОГО активного игрока из списка gameState.players (например, для "church", "mages", "seneschal", "warriors" и т.д.):
   - Эти письма должны прийти тайно (secret: true, to: "ключ фракции", read: false, timestamp: текущее время).
   - Пусть каждое письмо будет персонализированным и мега-атмосферным на русском языке (от "Кузины Сабины", "Престарелого Дяди Артура", "Монастырского вассала Дома").
   - Они должны хвалить его за недавний голос, ругать за потерю стабильности, слезно молить о финансовой поддержке (просить 50 золота), или предупреждать о темных интригах других лордов ("Я слышал, Дом Теней ставит капканы на наших торговых путях, будь осторожен!").
   - Добавь эти сгенерированные письма прямо в общий массив gameState.letters!
7. Напиши эпический, красивый лог в eventLog, объявляющий результаты хода.
8. Сформируй отчеты по всем 8 Ведомствам Регентов в объекте 'departmentReports' (Record<string, { score: number; trend: 'up' | 'down' | 'stable'; report: string }>):
   - Ключи ведомств: 'ierarch' (Церковь & Вера), 'keeper' (Суды & Юстиция), 'seneschal' (Казначейство), 'marshal' (Армия & Оборона), 'wisest' (Академия магии), 'shadow' (Тайный сыск), 'people' (Гильдии & Улицы), 'ambassador' (Дипломатия).
   - Для каждого ведомства рассчитай показатель эффективности (score: от 0 до 100), учитывая решения Совета и тайные интриги на этом ходу.
   - Установи направление тренда (trend: 'up', 'down' или 'stable').
   - Напиши краткий художественный доклад (report: 1-2 емких атмосферных предложения на русском языке), описывающий, как решения Совета на этом ходу (законы, тайные действия, кризисы) отразились на этой сфере правления. Например: "Из-за забастовки докеров Казначейство едва сводит концы с концами. Сенешаль зафиксировал падение сборов пошлины на 20%."

Верни СТРОГО valid JSON обновленный объект GameState, который будет полностью соответствовать структуре GameState без какого-либо текста до или после JSON.

Входной gameState для анализа:
${JSON.stringify(gameState)}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const responseText = response.text || "{}";
      const resultState = JSON.parse(responseText.trim());
      
      // Save it as current game state and persist
      currentGameState = resultState;
      fs.writeFileSync(STATE_FILE, JSON.stringify(currentGameState, null, 2), "utf-8");
      
      res.json(currentGameState);
    } catch (error: any) {
      console.error("AI GM Autopilot turn error:", error);
      res.status(500).json({ error: error.message || "Failed to trigger AI GM Autopilot turn" });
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

  // API Route for generating custom pixel-art character images using Gemini
  app.post("/api/generate-avatar", async (req, res) => {
    try {
      const { description, faction, playerName } = req.body;
      const cleanName = playerName || "Боярин";
      const cleanFaction = faction || "other";
      const cleanDesc = description || "Гордый вельможа Эрландии";

      // If key is not configured, directly return procedural SVG fallback
      if (!apiKey) {
        console.info("Offline mode: using procedural heraldic avatar.");
        const fallbackSvg = getProceduralPixelArt(cleanFaction, cleanName);
        return res.json({ avatarUrl: fallbackSvg, source: "procedural" });
      }

      const prompt = `Minimalist medieval fantasy RPG character avatar portrait, character description: ${cleanDesc}, faction: ${cleanFaction}, name: ${cleanName}, authentic pixel art style, 16-bit retro color palette, frontal centered symmetrical shot, solid clean dark gothic slate background, crispy pixelation, absolutely no extra text, retro game sprite format, 1:1 aspect ratio`;

      // Generate content using gemini-2.5-flash-image
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: {
          parts: [
            {
              text: prompt
            }
          ]
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1"
          }
        }
      });

      let base64Image = "";
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          base64Image = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (base64Image) {
        return res.json({ avatarUrl: base64Image, source: "ai" });
      } else {
        console.warn("No base64 image data found in response. Falling back to procedural.");
        const fallbackSvg = getProceduralPixelArt(cleanFaction, cleanName);
        return res.json({ avatarUrl: fallbackSvg, source: "procedural" });
      }
    } catch (error: any) {
      console.error("AI Avatar Generation error:", error);
      // Fail gracefully and return the procedural avatar!
      try {
        const { faction, playerName } = req.body;
        const fallbackSvg = getProceduralPixelArt(faction || "other", playerName || "Боярин");
        return res.json({ avatarUrl: fallbackSvg, source: "procedural" });
      } catch (innerError) {
        return res.status(500).json({ error: "Failed to generate avatar" });
      }
    }
  });

  // API Route for automatic chronicles compilation
  app.post("/api/generate-chronicles", async (req, res) => {
    try {
      const { eventLog, letters, proposals, secretActions } = req.body;
      
      if (!apiKey) {
        const recentEvents = Array.isArray(eventLog) ? eventLog.slice(-12).map((item: unknown) => `• ${String(item)}`) : [];
        const publicLetters = Array.isArray(letters)
          ? letters.filter((letter: any) => !letter?.secret).slice(-8)
          : [];
        const publicNotes = publicLetters.map((letter: any) => `• ${letter.fromName || "Совет"} → ${letter.toName || "Совет"}: ${String(letter.text || "").slice(0, 240)}`);
        const enacted = Array.isArray(proposals) ? proposals.filter((proposal: any) => proposal?.closed).slice(-8) : [];
        const proposalNotes = enacted.map((proposal: any) => `• ${proposal.title || "Указ"} — ${proposal.desc || "без описания"}`);
        const sections = [
          "ЛЕТОПИСЬ ЭРЛАНДИИ",
          "",
          "События Совета",
          ...(recentEvents.length ? recentEvents : ["• В журнале пока нет записей."]),
          "",
          "Решения",
          ...(proposalNotes.length ? proposalNotes : ["• Закрытых предложений пока нет."]),
          "",
          "Открытая переписка",
          ...(publicNotes.length ? publicNotes : ["• Публичных писем пока нет."]),
          "",
          "Тайные письма и действия в эту летопись не включаются."
        ];
        return res.json({ chroniclesText: sections.join("\n") });
      }
      const prompt = `Ты — Королевский Архивариус и Главный Летописец Эрландского королевства, умудрённый годами старец, пишущий летописи по приказу ушедшего монарха. 
Твоя задача — составить подробный, эпический, художественно оформленный исторический документ: «Хронику Эрландии за пройденный цикл».

Опирайся на реальные игровые события, произошедшие на Совете:
1. Лог событий: ${JSON.stringify(eventLog || [])}
2. Публичные и тайные письма (очищенные от имен, если они секретные): ${JSON.stringify((letters || []).map((l: any) => ({ text: l.text, from: l.fromName, to: l.toName, published: l.published })))}
3. Принятые указы и законопроекты Совета: ${JSON.stringify((proposals || []).map((p: any) => ({ title: p.title, desc: p.desc, closed: p.closed })))}
4. Разоблаченные или осуществленные тайные козни: ${JSON.stringify(secretActions || [])}

Правила оформления:
1. Пиши исключительно глубоким, художественным, атмосферным стилем тёмного средневекового фэнтези. Упоминай величественные соборы, тень заговоров, звон злата и шепот на тёмных улицах Аркадии.
2. Оформи летопись красивыми главами, разделяя с помощью разметки Markdown:
   - ## 📜 Хроника Великого Совета Эрландии
   - ### 🏛️ Глава I: Государственное Небо (Предисловие Архивариуса об общем духе времени и положении королевства).
   - ### ⚖️ Глава II: Перо Закона и Клинок Совета (Описание указов и споров вельмож, какие законы были предложены или отвергнуты).
   - ### ✉️ Глава III: Голоса во Тьме (Сводка о тайных письмах, союзах и плетущихся интригах. Описывай их поэтично, сохраняя интригу).
   - ### 👁️ Глава IV: Разоблачённые Свитки (Описание тайных каверз, саботажей или расследований, которые потрясли Совет).
   - ### 🔔 Эпилог: Будущее в Затмении (Напутствие Архивариуса боярам на грядущие месяцы).

Верни строго JSON объект с такой структурой:
{
  "chroniclesText": "Эпический стилизованный текст летописи со всеми главами в формате Markdown"
}
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              chroniclesText: { type: Type.STRING }
            },
            required: ["chroniclesText"]
          }
        }
      });

      const responseText = response.text || "{}";
      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("AI Chronicles error:", error);
      res.json({ chroniclesText: "### 📜 Летопись Эрландии\n\n*При составлении Хроник Архивариус уронил чернильницу. Произошла ошибка генерации.*" });
    }
  });

  // API Route for automatic overall and personal finale narrative compilation
  app.post("/api/generate-finale", async (req, res) => {
    try {
      const { players, eventLog, proposals, secretActions } = req.body;
      
      if (!apiKey) {
        const standings = Object.entries(players || {})
          .map(([faction, player]: [string, any]) => `• ${player?.name || faction}: золото ${Number(player?.gold || 0)}, влияние ${Number(player?.influence || 0)}, репутация ${Number(player?.reputation || 0)}`)
          .slice(0, 12);
        const recentEvents = Array.isArray(eventLog) ? eventLog.slice(-10).map((item: unknown) => `• ${String(item)}`) : [];
        const text = [
          "ВЕЛИКИЙ ИТОГ СОВЕТА ЭРЛАНДИИ",
          "",
          "Состояние фракций",
          ...(standings.length ? standings : ["• В Совете пока нет участников."]),
          "",
          "Последние события",
          ...(recentEvents.length ? recentEvents : ["• Совет не оставил записей в летописи."]),
          "",
          "Финальный вердикт и дальнейшую судьбу королевства определяет мастер игры."
        ].join("\n");
        return res.json({ finaleText: text });
      }
      const prompt = `Ты — Королевский Глашатай и Главный Хранитель Печатей Эрландии. 
Сегодня исторический день: завершилась 3-месячная эпопея Совета Эрландии! Твоя задача — составить великий подлинный художественный ЭПИЛОГ и ФИНАЛ этой саги, включающий как ОБЩИЙ итог для судьбы королевства, так и ПЕРСОНАЛЬНЫЙ вклад каждого лорда (фракции).

Игровые данные:
1. Игроки и их финальное положение (золото, влияние, репутация):
${JSON.stringify(players || {})}

2. Принятые или отвергнутые законы и декреты Совета:
${JSON.stringify((proposals || []).map((p: any) => ({ title: p.title, desc: p.desc, closed: p.closed, votes: p.votes })))}

3. Осуществленные тайные интриги и козни:
${JSON.stringify(secretActions || [])}

4. Хронология Совета (лог событий):
${JSON.stringify(eventLog || [])}

Правила генерации и стиль:
1. Пиши исключительно глубоким, художественным, атмосферным стилем тёмного средневекового фэнтези. Упоминай величественные соборы, тень заговоров, звон злата и шепот на тёмных улицах Аркадии.
2. Составь финал со следующей структурой (используй Markdown):
   - ## 🏛️ ВЕЛИКИЙ ИТОГ СОВЕТА ЭРЛАНДИИ (Масштабное вступление о том, устояли ли Стены Королевства перед бурей и кризисами, или погрузились в хаос из-за распрей бояр).
   - ### 👑 СУДЬБА КОРОЛЕВСТВА (Поэтичное описание общей развязки: что стало с Казной, Стабильностью и Армией на основе законов и духа интриг).
   - ### ⚔️ ПЕРСОНАЛЬНЫЕ СУДЬБЫ ЛОРДОВ (Раздел, в котором ты ПО ОЧЕРЕДИ берешь каждую присутствующую фракцию и описываешь её персональный финал, опираясь на её золото, влияние, репутацию и тайные дела. Например: "Лорд Кассиус из Сенешалей скопил неслыханное богатство, однако его репутация пала во прах...", "Верховный Маршал лишился влияния, но сохранил честь армии..."). Опиши судьбу красочно и индивидуально для каждого игрока из предоставленного списка!
   - ### 📜 СВЯЩЕННЫЙ ВЕРДИКТ (Финальная фраза, подводящая черту под этой эпохой).

Верни строго JSON объект с такой структурой:
{
  "finaleText": "Художественный текст финала со всеми главами в формате Markdown"
}
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              finaleText: { type: Type.STRING }
            },
            required: ["finaleText"]
          }
        }
      });

      const responseText = response.text || "{}";
      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("AI Finale error:", error);
      res.json({ finaleText: "### 🏛️ Великий Итог Совета Эрландии\n\n*При составлении Финала Архивариус уронил летопись. Благородные лорды приступают к новому циклу правления.*" });
    }
  });

  // API Route for rumor validation by Inquisition AI
  app.post("/api/check-rumor-inquisition", async (req, res) => {
    try {
      const { rumorText, eventLog, secretActions, letters } = req.body;

      if (!apiKey) {
        return res.json({
          verdict: "Неизвестно",
          explanation: "Автоматическая проверка отключена. Слух может проверить мастер игры."
        });
      }
      const prompt = `Ролевая игра: "Осколки Трона - Совет Эрландии".
Слух, блуждающий на улицах: "${rumorText}"

Фактическое скрытое и публичное состояние игры (для твоего анализа):
Лог событий:
${JSON.stringify(eventLog || [])}
Тайные действия:
${JSON.stringify(secretActions || [])}
Письма игроков:
${JSON.stringify((letters || []).map((l: any) => ({ text: l.text, secret: l.secret })))}

Ты — Великий Инквизитор-Следователь Тайной Палаты Судей. Твоя задача — проверить данный слух на достоверность, сопоставив его с реальными фактами в логе событий, тайных действиях и письмах.
Определи вердикт:
- "Истина" (слух полностью совпадает с реальными тайными кознями, письмами или событиями)
- "Частично верно" (в слухе есть крупицы правды, но детали изменены или преувеличены)
- "Ложь" (слух полностью выдуман или противоречит реальным действиям игроков)
- "Неизвестно" (в логах нет достаточной информации, чтобы подтвердить или опровергнуть слух)

Напиши атмосферный, средневековый отчет с заключением Инквизиции (2-3 предложения) на русском языке. Будь суров, скептичен или триумфален.

Верни строго JSON:
{
  "verdict": "Истина" | "Ложь" | "Частично верно" | "Неизвестно",
  "explanation": "Текст рапорта инквизиции на русском языке"
}
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: { type: Type.STRING },
              explanation: { type: Type.STRING }
            },
            required: ["verdict", "explanation"]
          }
        }
      });

      const responseText = response.text || "{}";
      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("Inquisition rumor check error:", error);
      res.json({
        verdict: "Неизвестно",
        explanation: "Ищейки инквизиции сбились со следа при попытке проверить этот шепот."
      });
    }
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
