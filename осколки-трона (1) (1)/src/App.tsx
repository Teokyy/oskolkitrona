import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Crown,
  BookOpen,
  Mail,
  Shield,
  Coins,
  Flame,
  Scroll,
  User,
  Send,
  Users,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Plus,
  Clock,
  Eye,
  Lock,
  Unlock,
  Volume2,
  Settings,
  HelpCircle,
  Sparkles,
  ChevronRight,
  MapPin,
  Heart,
  Briefcase,
  Skull,
  Trophy,
  Award
} from "lucide-react";
import { FACTIONS, FACTION_FULL_DATA, SECRET_ACTIONS, PHASES, FACTION_QUESTS } from "./constants";
import { ALL_FACTION_PROFILES } from "./profiles";
import { GameState, Letter, Proposal, SecretAction, PlayerState } from "./types";
import FinaleView from "./components/FinaleView";

const INITIAL_STATE: GameState = {
  currentPhaseIdx: 1,
  currentMonth: 1,
  currentSeason: 1,
  crisis: "На пограничные аванпосты надвигается густая буря. Разведчики докладывают о скрытом передвижении имперских отрядов в тумане на востоке.",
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
  departmentReports: {
    ierarch: { score: 70, trend: "stable", report: "Благочестие в королевстве остается умеренным. Монастыри собирают церковную десятину в штатном режиме." },
    keeper: { score: 65, trend: "stable", report: "Судейские трибуналы завалены мелкими исками о пограничных контрабандных спорах. Тюрьмы заполнены наполовину." },
    seneschal: { score: 50, trend: "stable", report: "Казна испытывает дефицит из-за повышенных военных расходов, ростовщики требуют верификации старых долгов." },
    marshal: { score: 60, trend: "stable", report: "Пограничные гарнизоны укомплектованы, но солдаты ворчат из-за задержек с выплатой премий." },
    wisest: { score: 45, trend: "stable", report: "Академия Кристалла тестирует новые энергетические барьеры. Лабораторные погромы пока прекращены." },
    shadow: { score: 55, trend: "stable", report: "Тайная канцелярия ведет перехват подозрительных писем. Ночная тишина держится под контролем агентов." },
    people: { score: 70, trend: "stable", report: "Народные гильдии доков Подгавани ведут торговлю, но шепчутся в тавернах о грядущих пошлинах." },
    ambassador: { score: 40, trend: "stable", report: "Дипломатическое представительство Империи ведет пассивный мониторинг оборонных линий Совета." }
  }
};

const ACHIEVEMENTS = [
  {
    id: "scholar",
    title: "Прилежный ученик",
    desc: "Вы изучили все тонкости дипломатии по старинным свиткам.",
    hint: "Завершите или пропустите интерактивное обучение Эрландии.",
    emoji: "📜"
  },
  {
    id: "diplomat",
    title: "Дипломатический вестник",
    desc: "Каждое великое дело начинается с тайной записки.",
    hint: "Отправьте своё первое письмо другому игроку/Совету.",
    emoji: "✉️"
  },
  {
    id: "beautify",
    title: "Высший слог",
    desc: "Ваш придворный писарь облагородил черновик до небывалого блеска.",
    hint: "Воспользуйтесь силой ИИ-Писаря при составлении депеши.",
    emoji: "🔮"
  },
  {
    id: "censor_pass",
    title: "Милость цензора",
    desc: "Инквизитор не нашёл ереси или нелепости в вашем послании.",
    hint: "Успешно отправьте письмо, прошедшее ИИ-цензуру.",
    emoji: "🛡️"
  },
  {
    id: "shadow_plot",
    title: "Козни во тьме",
    desc: "Шпионы задействованы, а коварный заговор изящно расписан.",
    hint: "Запланируйте хотя бы одну Тайную Операцию.",
    emoji: "🎭"
  },
  {
    id: "vote_cast",
    title: "Голос Совета",
    desc: "Вы внесли свой неоценимый вклад в законы Эрландии.",
    hint: "Проголосуйте за любой законопроект на повестке дня.",
    emoji: "🏛️"
  },
  {
    id: "rich_lord",
    title: "Золотой дождь",
    desc: "Казна вашей фракции ломится от обилия звонких монет.",
    hint: "Накопите более 70 золотых монет в своём досье.",
    emoji: "💰"
  },
  {
    id: "high_influence",
    title: "Великий регент",
    desc: "Вашему благородному слову внемлет весь королевский двор.",
    hint: "Накопите более 20 единиц Влияния в своём досье.",
    emoji: "👑"
  },
  {
    id: "inquisition_wrath",
    title: "Гнев Инквизиции",
    desc: "Ваше письмо признано ересью, а интрига раскрыта. Какая досада!",
    hint: "Получите штраф от ИИ-Инквизитора за неадекватный план или депешу.",
    emoji: "⚡"
  },
  {
    id: "archivus",
    title: "Хранитель Свитков",
    desc: "Вы досконально изучили законы и политическую карту Эрландии.",
    hint: "Загляните во вкладку законов и откройте древние манускрипты.",
    emoji: "📖"
  }
];

export default function App() {
  // Current user character setup
  const [me, setMe] = useState<{ name: string; faction: string } | null>(() => {
    const saved = localStorage.getItem("erlandia_me");
    return saved ? JSON.parse(saved) : null;
  });

  // Database Connection Indicator
  const [connected, setConnected] = useState(false);

  // Synced Global Game State
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);

  // Global App Confirmation Modal state to bypass window.confirm limitations in sandboxed iframes
  const [appConfirmModal, setAppConfirmModal] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    isDanger?: boolean;
  } | null>(null);

  // Active tab inside main game screen
  const [activeTab, setActiveTab] = useState<string>("overview");

  // Active sub-tab inside the laws tab
  const [lawsSubTab, setLawsSubTab] = useState<"treaty" | "geopolitics" | "factions" | "chronicles" | "academy">("treaty");

  // Active section inside the beginner's academy
  const [academySection, setAcademySection] = useState<"basics" | "loop" | "stats" | "secrets" | "rp">("basics");

  // Local fields for form actions
  const [loginName, setLoginName] = useState("");
  const [loginFaction, setLoginFaction] = useState("");
  const [loginProfileIdx, setLoginProfileIdx] = useState<number>(0);
  const [activeMinistry, setActiveMinistry] = useState<string>("ierarch");

  // Google / Gmail Auth & Lock states
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleAuthUser, setGoogleAuthUser] = useState<{ email: string; name: string; picture: string } | null>(null);
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);
  const lastSaveTime = useRef<number>(0);

  // Avatar generator states
  const [avatarDesc, setAvatarDesc] = useState("");
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);

  // Letter drafts
  const [letterTo, setLetterTo] = useState("");
  const [letterSecret, setLetterSecret] = useState(false);
  const [letterText, setLetterText] = useState("");

  // Proposal drafts
  const [newProposalTitle, setNewProposalTitle] = useState("");
  const [newProposalDesc, setNewProposalDesc] = useState("");

  // Official letter drafts (GM)
  const [officialText, setOfficialText] = useState("");

  // New indicator name (GM)
  const [newStatName, setNewStatName] = useState("");

  // New Crisis (GM)
  const [crisisBody, setCrisisBody] = useState("");

  // Modal display for viewing full letters
  const [activeModalLetter, setActiveModalLetter] = useState<Letter | null>(null);

  // Secret Action trigger selector modal
  const [draftSecretActionType, setDraftSecretActionType] = useState<typeof SECRET_ACTIONS[0] | null>(null);
  const [secretActionTarget, setSecretActionTarget] = useState("");
  const [secretActionDetails, setSecretActionDetails] = useState("");

  // Relation editing states
  const [editingRelationFid, setEditingRelationFid] = useState<string | null>(null);
  const [relationStatus, setRelationStatus] = useState("");
  const [relationAction, setRelationAction] = useState("");

  // New features state
  const [isGeneratingChronicles, setIsGeneratingChronicles] = useState(false);
  const [rumorInput, setRumorInput] = useState("");
  const [rumorPayType, setRumorPayType] = useState<"gold" | "influence">("gold");
  const [isPostingRumor, setIsPostingRumor] = useState(false);
  const [isCheckingRumor, setIsCheckingRumor] = useState<Record<string, boolean>>({});

  // Laws check & AI GM states
  const [isCheckingLaws, setIsCheckingLaws] = useState(false);
  const [lawsCheckResult, setLawsCheckResult] = useState<{ violated: boolean; lawName: string; explanation: string; punishmentText: string } | null>(null);
  const [rumorLawsCheckResult, setRumorLawsCheckResult] = useState<{ violated: boolean; lawName: string; explanation: string; punishmentText: string } | null>(null);
  const [isCheckingRumorLaws, setIsCheckingRumorLaws] = useState(false);
  const [isGeneratingCrisis, setIsGeneratingCrisis] = useState(false);
  const [isAIGMLoading, setIsAIGMLoading] = useState(false);
  const [innerTreatyTab, setInnerTreatyTab] = useState<"shards" | "statutes">("shards");

  // AI Moderation loading state
  const [isModerating, setIsModerating] = useState(false);
  const [isBeautifying, setIsBeautifying] = useState(false);

  // Tutorial / Onboarding states
  const [showTutorial, setShowTutorial] = useState(() => {
    const savedMe = localStorage.getItem("erlandia_me");
    const done = localStorage.getItem("erlandia_tutorial_done");
    return !!savedMe && !done;
  });
  const [tutorialStep, setTutorialStep] = useState(0);

  const tutorialSteps = [
    {
      title: "✨ Добро пожаловать во дворец Эрландии!",
      desc: "Перед вами — секретный пульт управления Лорда Совета. Здесь вы сможете бороться за власть, координировать решения и плести паутины интриг. Давайте пройдёмся по основам за 1 минуту.",
      highlight: "all",
      actionText: "Начать посвящение"
    },
    {
      title: "👑 Обзор & Хроники государства",
      desc: "На вкладке 'Обзор' указаны текущий Месяц, Сезон, текущая Фаза хода и грозящий Кризис месяца. Будьте внимательны к Хроникам событий ниже — там фиксируются любые публичные указы, разоблачения и действия инквизиции.",
      highlight: "overview",
      actionText: "Далее"
    },
    {
      title: "💰 Ваши Ресурсы и Досье",
      desc: "Вкладка 'Моё досье' — база вашей фракции. Здесь видны запасы Золота (наёмники, взятки), Влияния (голоса Совета) и Очки Действий. Тратьте Очки Действий с умом — без них вы не предпримете тайных манёвров.",
      highlight: "dossier",
      actionText: "Далее"
    },
    {
      title: "✉️ Дипломатические Письма & ИИ-Писарь",
      desc: "Во вкладке 'Письма' можно тайно писать послания другим фракциям. Примените ИИ-Писаря 🔮, написав черновик — он мгновенно обратит его в высокопарный средневековый дипломатический слог!",
      highlight: "letters",
      actionText: "Далее"
    },
    {
      title: "🛡️ ИИ-Инквизитор: Против бреда и ООС",
      desc: "Берегитесь Игры без Мастера! Наш круглосуточный ИИ-Инквизитор проверяет все депеши и заговоры Лордов. Если вы напишете откровенный бред, современный сленг ('лол', 'кек', 'чатгпт') или нарушите ролевой дух — Инквизиция перехватит письмо и оштрафует вас на Золото и Влияние!",
      highlight: "inquisition",
      actionText: "Далее"
    },
    {
      title: "🏛️ Королевский Совет",
      desc: "На вкладке 'Совет' лорды выставляют законы на голосование. Вы можете вынести на обсуждение новую реформу или отдать голоса своего влияния в пользу текущих законопроектов.",
      highlight: "council",
      actionText: "Далее"
    },
    {
      title: "📜 Свод Законов & Школа Лордов",
      desc: "Вкладка 'Свод законов' теперь содержит полноценную 'Школу Лордов' — подробнейший учебник о том, как выигрывать, как устроен пошаговый цикл, куда тратить золото и влияние! Рекомендуем прочесть его, если вы играете в первый раз.",
      highlight: "laws",
      actionText: "Далее"
    },
    {
      title: "🎭 Тайные Операции",
      desc: "Хотите обвинить врага в ереси, подменить чужие письма, отравить припасы или нанять контрабандистов? Тратьте Очки Действия во вкладке 'Тайные действия'. Но помните: заговор тоже должен звучать атмосферно, иначе Инквизитор покарает вас за абсурд!",
      highlight: "secrets",
      actionText: "Открыть Эрландию"
    }
  ];

  const handleSkipTutorial = () => {
    localStorage.setItem("erlandia_tutorial_done", "true");
    setShowTutorial(false);
    addToast("Обучение пропущено. Да хранит вас Свет престола!", "info");
    unlockAchievement("scholar");
  };

  const handleNextTutorial = () => {
    if (tutorialStep < tutorialSteps.length - 1) {
      const nextStepIdx = tutorialStep + 1;
      setTutorialStep(nextStepIdx);
      const nextHighlight = tutorialSteps[nextStepIdx].highlight;
      if (nextHighlight && ["overview", "dossier", "letters", "council", "laws", "secrets"].includes(nextHighlight)) {
        setActiveTab(nextHighlight);
      }
    } else {
      localStorage.setItem("erlandia_tutorial_done", "true");
      setShowTutorial(false);
      addToast("Поздравляем! Обучение пройдено, вы готовы плести свою паутину.", "success");
      unlockAchievement("scholar");
    }
  };

  const handleRestartTutorial = () => {
    setTutorialStep(0);
    setActiveTab("overview");
    setShowTutorial(true);
    addToast("Начало повторного прохождения свитка обучения.", "info");
  };

  // Achievements States & State-machine
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("erlandia_achievements");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [lastUnlockedAchievement, setLastUnlockedAchievement] = useState<any | null>(null);

  const unlockAchievement = (id: string) => {
    const savedMe = localStorage.getItem("erlandia_me");
    if (!savedMe) return; // Master/No session shouldn't get achievements
    
    // Parse character
    try {
      const parsedMe = JSON.parse(savedMe);
      if (parsedMe.faction === "master") return;
    } catch {
      return;
    }

    setUnlockedAchievements((prev) => {
      if (prev.includes(id)) return prev;
      const updated = [...prev, id];
      localStorage.setItem("erlandia_achievements", JSON.stringify(updated));
      
      const ach = ACHIEVEMENTS.find(a => a.id === id);
      if (ach) {
        setLastUnlockedAchievement(ach);
        setTimeout(() => {
          setLastUnlockedAchievement(null);
        }, 5000);
      }
      return updated;
    });
  };

  // Toast systems
  const [toasts, setToasts] = useState<Array<{ id: string; msg: string; type: "success" | "error" | "info" }>>([]);

  const addToast = (msg: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now().toString() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Sync with Express database (Polling)
  useEffect(() => {
    let active = true;
    const fetchState = async () => {
      // Prevent fetching right after a local save to avoid race conditions and stale rollbacks
      if (Date.now() - lastSaveTime.current < 2500) return;
      try {
        const res = await fetch("/api/state");
        if (!res.ok) throw new Error("Status code: " + res.status);
        const data = await res.json();
        if (active) {
          setConnected(true);
          const processed: GameState = {
            currentPhaseIdx: typeof data.currentPhaseIdx === "number" ? data.currentPhaseIdx : 1,
            currentMonth: typeof data.currentMonth === "number" ? data.currentMonth : 1,
            currentSeason: typeof data.currentSeason === "number" ? data.currentSeason : 1,
            crisis: data.crisis || "",
            erlandia: data.erlandia || {},
            players: data.players || {},
            letters: data.letters ? (Array.isArray(data.letters) ? data.letters : Object.values(data.letters)) : [],
            proposals: data.proposals ? (Array.isArray(data.proposals) ? data.proposals : Object.values(data.proposals)) : [],
            secretActions: data.secretActions ? (Array.isArray(data.secretActions) ? data.secretActions : Object.values(data.secretActions)) : [],
            eventLog: data.eventLog ? (Array.isArray(data.eventLog) ? data.eventLog : Object.values(data.eventLog)) : [],
            compiledChronicles: data.compiledChronicles || undefined,
            rumors: data.rumors ? (Array.isArray(data.rumors) ? data.rumors : Object.values(data.rumors)) : [],
            finale: data.finale || undefined,
          };
          setGameState(processed);
        }
      } catch (error) {
        console.error("Error polling game state:", error);
        if (active) {
          setConnected(false);
        }
      }
    };

    fetchState();
    const interval = setInterval(fetchState, 1500);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Sync chosen profile and autofill name when login faction changes
  useEffect(() => {
    if (loginFaction && loginFaction !== "master" && ALL_FACTION_PROFILES[loginFaction]) {
      setLoginProfileIdx(0);
      setLoginName(ALL_FACTION_PROFILES[loginFaction][0].fullName.split(" (")[0]);
    } else if (loginFaction === "master") {
      setLoginName("Мастер Игры");
    } else {
      setLoginName("");
    }
  }, [loginFaction]);

  // Sync activeMinistry with user faction
  useEffect(() => {
    if (me && me.faction !== "master") {
      setActiveMinistry(me.faction);
    }
  }, [me]);

  // Track gold and influence for achievements of user's faction player state
  useEffect(() => {
    if (!me || me.faction === "master" || !gameState.players) return;
    const pd = gameState.players[me.faction];
    if (!pd) return;
    if (pd.gold >= 70) {
      unlockAchievement("rich_lord");
    }
    if (pd.influence >= 20) {
      unlockAchievement("high_influence");
    }
  }, [gameState.players, me]);

  // Track opening the Laws tab for the Archivus achievement
  useEffect(() => {
    if (activeTab === "laws") {
      unlockAchievement("archivus");
    }
  }, [activeTab]);

  // Handle auto-logout when the session is reset or the player's entity disappears from the session
  useEffect(() => {
    if (connected && me && me.faction !== "master") {
      if (!gameState.players || !gameState.players[me.faction]) {
        setMe(null);
        localStorage.removeItem("erlandia_me");
      }
    }
  }, [connected, gameState.players, me]);

  const triggerSave = (newState: GameState) => {
    lastSaveTime.current = Date.now();
    setGameState(newState);
    fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newState),
    }).catch((err) => {
      console.error("Error saving game state:", err);
      addToast("Не удалось сохранить данные на сервере.", "error");
    });
  };

  // Log events safely
  const logEvent = (text: string, currentLog: string[]): string[] => {
    const ts = new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" });
    const updated = [...currentLog, `[${ts}] ${text}`];
    if (updated.length > 100) updated.shift();
    return updated;
  };

  // Profile entering action
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginFaction) {
      addToast("Пожалуйста, выберите вашу фракцию.", "error");
      return;
    }

    const emailToUse = googleEmail.trim() || undefined;
    const pictureToUse = googleAuthUser?.picture || undefined;

    const profiles = ALL_FACTION_PROFILES[loginFaction];
    const chosenProfile = profiles ? profiles[loginProfileIdx] : undefined;
    const finalName = chosenProfile ? chosenProfile.fullName.split(" (")[0] : loginName.trim();

    if (!finalName && loginFaction !== "master") {
      addToast("Пожалуйста, введите имя персонажа.", "error");
      return;
    }

    const newUser = { 
      name: finalName || "Игровой мастер", 
      faction: loginFaction,
      email: emailToUse,
      picture: pictureToUse
    };

    // Initialize player state inside DB if not yet existing
    const updatedPlayers = { ...gameState.players };

    // Check if player stats already exists for this Gmail/Faction on server!
    let existingPlayerKey = "";
    if (emailToUse) {
      const found = Object.entries(updatedPlayers).find(([_, p]) => (p as any).email === emailToUse);
      if (found) {
        existingPlayerKey = found[0];
      }
    }

    if (existingPlayerKey) {
      // Restore their exact previous character stats and faction!
      const loadedUser = { 
        name: updatedPlayers[existingPlayerKey].name, 
        faction: existingPlayerKey, 
        email: emailToUse,
        picture: updatedPlayers[existingPlayerKey].picture 
      };
      localStorage.setItem("erlandia_me", JSON.stringify(loadedUser));
      setMe(loadedUser);
      addToast(`Добро пожаловать обратно, Лорд ${updatedPlayers[existingPlayerKey].name}! Данные успешно восстановлены по Gmail.`, "success");
      return;
    }

    localStorage.setItem("erlandia_me", JSON.stringify(newUser));
    setMe(newUser);

    if (loginFaction !== "master") {
      const quests = FACTION_QUESTS[loginFaction] || [];
      const randomQuest = quests.length > 0 
        ? { ...quests[Math.floor(Math.random() * quests.length)], completed: false, claimed: false }
        : undefined;

      updatedPlayers[loginFaction] = {
        name: finalName,
        gold: updatedPlayers[loginFaction]?.gold ?? 200,
        influence: updatedPlayers[loginFaction]?.influence ?? 35,
        reputation: updatedPlayers[loginFaction]?.reputation ?? 50,
        actionsLeft: updatedPlayers[loginFaction]?.actionsLeft ?? 3,
        votedProposals: updatedPlayers[loginFaction]?.votedProposals ?? [],
        secretQuest: updatedPlayers[loginFaction]?.secretQuest ?? randomQuest,
        email: emailToUse,
        picture: pictureToUse,
        selectedProfile: chosenProfile,
      };
      
      const newLog = logEvent(`Игрок ${finalName} вошёл в совет под знаменем ${FACTIONS[loginFaction]?.name || loginFaction}`, gameState.eventLog);
      
      triggerSave({
        ...gameState,
        players: updatedPlayers,
        eventLog: newLog,
      });
    }

    addToast("Добро пожаловать в Совет Эрландии!", "success");
  };

  // Google Sign-In Popup & Fallback Handler
  const startGoogleSignIn = async () => {
    setGoogleAuthLoading(true);
    try {
      const res = await fetch(`/api/auth/url?origin=${encodeURIComponent(window.location.origin)}`);
      if (!res.ok) throw new Error("Ошибка связи с сервером: " + res.status);
      const data = await res.json();

      if (data.demo) {
        // Fallback for Demo mode
        addToast("Внимание: Google credentials не настроены. Запущен безопасный Демо-Вход по Gmail.", "info");
        const demoEmail = prompt("Введите вашу почту Gmail для сохранения прогресса:", "lord@gmail.com");
        if (demoEmail && demoEmail.includes("@")) {
          setGoogleEmail(demoEmail);
          const demoName = demoEmail.split("@")[0];
          setLoginName(`Лорд ${demoName.charAt(0).toUpperCase() + demoName.slice(1)}`);
          addToast("Временный Gmail аккаунт зарегистрирован! Выберите вашу фракцию.", "success");
        } else if (demoEmail) {
          addToast("Некорректный адрес почты.", "error");
        }
        setGoogleAuthLoading(false);
        return;
      }

      if (data.url) {
        const width = 550;
        const height = 650;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;
        const authPopup = window.open(
          data.url,
          "google_auth_popup",
          `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes,scrollbars=yes`
        );

        if (!authPopup) {
          addToast("Всплывающее окно заблокировано! Пожалуйста, разрешите всплывающие окна для входа.", "error");
          setGoogleAuthLoading(false);
          return;
        }

        const handleMessage = (event: MessageEvent) => {
          const originFound = event.origin;
          if (!originFound.endsWith(".run.app") && !originFound.includes("localhost")) {
            return;
          }
          if (event.data?.type === "GOOGLE_AUTH_SUCCESS") {
            const user = event.data.user;
            setGoogleEmail(user.email);
            setGoogleAuthUser(user);
            setLoginName(user.name);
            addToast(`Верификация Google пройдена для ${user.email}! Займите свободное место.`, "success");
            window.removeEventListener("message", handleMessage);
          }
        };

        window.addEventListener("message", handleMessage);
      }
    } catch (err: any) {
      console.error("Google login failed:", err);
      addToast("Не удалось запустить Google вход.", "error");
    } finally {
      setGoogleAuthLoading(false);
    }
  };

  // Exit current profile
  const handleLogout = () => {
    setAppConfirmModal({
      title: "Выйти из аккаунта Лорда?",
      message: "Вы уверены, что хотите выйти из текущего персонажа? Ваши показатели и письма сохранятся на сервере для вашего фракционного штандарта.",
      onConfirm: () => {
        localStorage.removeItem("erlandia_me");
        setMe(null);
        setActiveTab("overview");
        addToast("Вы покинули заседание Совета.", "info");
        setAppConfirmModal(null);
      }
    });
  };

  const handleToggleSecretQuest = () => {
    if (!me || me.faction === "master") return;
    const pd = gameState.players[me.faction];
    if (!pd || !pd.secretQuest) {
      // Lazy initialize a secret quest for existing legacy player states!
      const quests = FACTION_QUESTS[me.faction] || [];
      const randomQuest = quests.length > 0 
        ? { ...quests[Math.floor(Math.random() * quests.length)], completed: false, claimed: false }
        : null;
      if (randomQuest) {
        const updatedPlayers = { ...gameState.players };
        updatedPlayers[me.faction] = {
          ...pd,
          secretQuest: randomQuest,
        };
        triggerSave({
          ...gameState,
          players: updatedPlayers
        });
        addToast("🤫 Свитки раскрыты! Вам выдано секретное поручение фракции.", "info");
      }
      return;
    }

    const updatedPlayers = { ...gameState.players };
    const currentQuest = { ...pd.secretQuest };
    currentQuest.completed = !currentQuest.completed;

    updatedPlayers[me.faction] = {
      ...pd,
      secretQuest: currentQuest,
    };

    triggerSave({
      ...gameState,
      players: updatedPlayers
    });

    if (currentQuest.completed) {
      addToast("⚔️ Вы заявили о выполнении тайного поручения! Нажмите 'Получить награду', чтобы забрать подношение.", "success");
    } else {
      addToast("Поручение возвращено в статус выполнения.", "info");
    }
  };

  const handleClaimSecretQuestReward = () => {
    if (!me || me.faction === "master") return;
    const pd = gameState.players[me.faction];
    if (!pd || !pd.secretQuest) return;

    if (pd.secretQuest.claimed) {
      addToast("Награда уже получена вами.", "info");
      return;
    }

    const updatedPlayers = { ...gameState.players };
    const currentQuest = { ...pd.secretQuest };
    currentQuest.completed = true;
    currentQuest.claimed = true;

    // Apply rewards
    const newGold = pd.gold + currentQuest.rewardGold;
    const newInfluence = pd.influence + currentQuest.rewardInfluence;

    updatedPlayers[me.faction] = {
      ...pd,
      gold: newGold,
      influence: newInfluence,
      secretQuest: currentQuest,
    };

    const newLog = logEvent(
      `🏛️ Вельможи шепчутся: фракция ${FACTIONS[me.faction]?.name || me.faction} тайно завершила великую миссию и укрепила своё могущество на совете!`,
      gameState.eventLog
    );

    triggerSave({
      ...gameState,
      players: updatedPlayers,
      eventLog: newLog,
    });

    try {
      unlockAchievement("quest_hero");
    } catch (e) {}

    addToast(`💰 Награда получена! +${currentQuest.rewardGold} золота, +${currentQuest.rewardInfluence} влияния.`, "success");
  };

  const handleGenerateChronicles = async () => {
    if (!me) return;
    const pd = gameState.players[me.faction];
    if (me.faction !== "master") {
      if (!pd || pd.gold < 40) {
        addToast("У вас нет 40 золотых, чтобы щедро вознаградить каллиграфа на службе Империи.", "error");
        return;
      }
    }

    if (isGeneratingChronicles) return;
    setIsGeneratingChronicles(true);
    addToast("📖 Придворный Архивариус окунает гусиное перо в чернила и собирает переписки бояр...", "info");

    try {
      const res = await fetch("/api/generate-chronicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventLog: gameState.eventLog || [],
          letters: gameState.letters || [],
          proposals: gameState.proposals || [],
          secretActions: gameState.secretActions || [],
        }),
      });

      const data = await res.json();
      if (data && data.chronicles) {
        const updatedState = {
          ...gameState,
          compiledChronicles: data.chronicles,
        };

        const spenderText = me.faction === "master"
          ? "Королевский архивариус"
          : `Королевский каллиграф по заказу фракции ${FACTIONS[me.faction]?.name || me.faction}`;
        
        const newLog = logEvent(
          `📖 ${spenderText} составил новую «Летопись Времен Эрландии». Летопись бережно запечатана в канцелярии.`,
          gameState.eventLog
        );
        updatedState.eventLog = newLog;

        // Deduct player gold if not GM
        if (me.faction !== "master" && pd) {
          const updatedPlayers = { ...gameState.players };
          updatedPlayers[me.faction] = {
            ...pd,
            gold: pd.gold - 40,
          };
          updatedState.players = updatedPlayers;
        }

        triggerSave(updatedState);
        addToast("✨ Великая летопись года успешно составлена архивариусом!", "success");
        try {
          unlockAchievement("archivus");
        } catch (e) {}
      } else {
        addToast("Архивы пусты или ИИ-писец занят переводами.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Не удалось призвать летописца. Попробуйте утихомирить бурю.", "error");
    } finally {
      setIsGeneratingChronicles(false);
    }
  };

  const handlePostRumor = async () => {
    if (!me || me.faction === "master") return;
    const cleanInput = rumorInput.trim();
    if (!cleanInput) {
      addToast("Слух не может быть пустым манускриптом.", "info");
      return;
    }
    if (cleanInput.length < 10) {
      addToast("Слух слишком короткий (минимум 10 знаков).", "info");
      return;
    }
    if (cleanInput.length > 200) {
      addToast("Уличные глашатаи запутаются в столь длинном слухе (макс. 200 знаков).", "info");
      return;
    }

    const pd = gameState.players[me.faction];
    if (!pd) return;

    // Cost verification
    if (rumorPayType === "gold") {
      if (pd.gold < 15) {
        addToast("У вашей фракции недостаточно золота (требуется 15 золотых).", "error");
        return;
      }
    } else {
      if (pd.influence < 5) {
        addToast("У вас недостаточно политического влияния (требуется 5 очков влияние).", "error");
        return;
      }
    }

    if (isPostingRumor) return;
    setIsPostingRumor(true);

    let updatedPlayers = { ...gameState.players };
    let finalPd = { ...pd };

    let violatedInquiry = null;
    addToast("⚖️ Судебные приставы изучают анонимный слух...", "info");
    try {
      const lawsRes = await fetch("/api/check-laws", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: cleanInput,
          faction: me.faction,
          type: "rumor"
        })
      });
      const lawCheck = await lawsRes.json();
      if (lawCheck && lawCheck.violated) {
        const approved = confirm(`⚠️ ВЕРХОВНЫЙ СУД ЭРЛАНДИИ:\n\nВыпускаемый слух нарушает Королевские Законы!\n\nНарушен: ${lawCheck.lawName}\n\n[Заключение]: ${lawCheck.explanation}\n\nПоскольку слухи публикуются открыто, вы немедленно понесете наказание: ${lawCheck.punishmentText}.\n\nВы все еще желаете выпустить эту крамолу?`);
        if (!approved) {
          setIsPostingRumor(false);
          return;
        }
        violatedInquiry = lawCheck;
      }
    } catch (err) {
      console.error("Failed to check laws in handlePostRumor", err);
    }

    if (rumorPayType === "gold") {
      finalPd.gold = Math.max(0, finalPd.gold - 15);
    } else {
      finalPd.influence = Math.max(0, finalPd.influence - 5);
    }

    let extraLog = "";
    if (violatedInquiry) {
      // Deduct penalty: 15 influence and 10 reputation
      finalPd.influence = Math.max(0, finalPd.influence - 15);
      finalPd.reputation = Math.max(0, finalPd.reputation - 10);
      extraLog = ` 🚨 СУДЕБНЫЙ ШТРАФ: За распространение слуха с составом преступления (${violatedInquiry.lawName}) Дом ${pd.name} оштрафован на 15 Влияния и 10 Репутации!`;
    }

    updatedPlayers[me.faction] = finalPd;

    const newRumor = {
      id: "rumor_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      text: cleanInput,
      timestamp: new Date().toISOString(),
      costType: rumorPayType,
      upvotes: {},
      legalViolation: violatedInquiry ? {
        violated: true,
        lawName: violatedInquiry.lawName,
        explanation: violatedInquiry.explanation,
        punishmentText: violatedInquiry.punishmentText,
        penaltyApplied: true
      } : undefined
    };

    const rumorsList = gameState.rumors ? [...gameState.rumors] : [];
    rumorsList.push(newRumor);

    const newLog = logEvent(
      `🗣️ В Подгавани пущен новый анонимный слух: «...${cleanInput.substring(0, 35)}...»${extraLog}`,
      gameState.eventLog
    );

    triggerSave({
      ...gameState,
      players: updatedPlayers,
      rumors: rumorsList,
      eventLog: newLog,
    });

    setRumorInput("");
    setRumorLawsCheckResult(null);
    addToast("🗣️ Слух пущен по улочкам столицы под покровом ночи!", "success");
    setIsPostingRumor(false);
  };

  const handleCheckRumorInquisition = async (rumorId: string) => {
    if (!me) return;
    const isKeeperOrMaster = me.faction === "keeper" || me.faction === "master";
    const pd = gameState.players[me.faction];

    // Cost check for other non-keeper factions: it costs 5 influence
    if (!isKeeperOrMaster) {
      if (!pd || pd.influence < 5) {
        addToast("Для запроса официального следствия Инквизиции вам требуется 5 очков влияния.", "error");
        return;
      }
    }

    if (isCheckingRumor[rumorId]) return;
    setIsCheckingRumor(prev => ({ ...prev, [rumorId]: true }));
    addToast("🔔 Ищейки Инквизиции отправлены обыскивать Подгавань и трактиры...", "info");

    const targetRumor = gameState.rumors?.find(r => r.id === rumorId);
    if (!targetRumor) {
      setIsCheckingRumor(prev => ({ ...prev, [rumorId]: false }));
      return;
    }

    try {
      const res = await fetch("/api/check-rumor-inquisition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rumorText: targetRumor.text,
          eventLog: gameState.eventLog || [],
          letters: gameState.letters || [],
          secretActions: gameState.secretActions || [],
        }),
      });

      const data = await res.json();
      if (data && data.verdict) {
        const updatedRumors = (gameState.rumors || []).map(r => {
          if (r.id === rumorId) {
            return {
              ...r,
              verdict: data.verdict as any,
              verdictExplanation: data.explanation,
            };
          }
          return r;
        });

        const updatedState = { ...gameState, rumors: updatedRumors };

        // Charge influence if not keeper/master
        if (!isKeeperOrMaster && pd) {
          const updatedPlayers = { ...gameState.players };
          updatedPlayers[me.faction] = {
            ...pd,
            influence: pd.influence - 5,
          };
          updatedState.players = updatedPlayers;
        }

        const newLog = logEvent(
          `🔔 Священная Инквизиция вынесла вердикт слуху («...${targetRumor.text.substring(0, 30)}...»): ${data.verdict.toUpperCase()}.`,
          gameState.eventLog
        );
        updatedState.eventLog = newLog;

        triggerSave(updatedState);
        addToast(`🔔 Вердикт вынесен: ${data.verdict.toUpperCase()}!`, "success");
        try {
          unlockAchievement("inquisition_wrath");
        } catch (e) {}
      } else {
        addToast("Ищейки вернулись ни с чем. ИИ-Инквизитор молчит.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Ищейка заплутала во тьме городских катакомб.", "error");
    } finally {
      setIsCheckingRumor(prev => ({ ...prev, [rumorId]: false }));
    }
  };

  const handleUpvoteRumor = (rumorId: string) => {
    if (!me || me.faction === "master") return;
    const rumorsList = gameState.rumors ? [...gameState.rumors] : [];
    const rumorIdx = rumorsList.findIndex(r => r.id === rumorId);
    if (rumorIdx === -1) return;

    const rumor = { ...rumorsList[rumorIdx] };
    const upvotes = rumor.upvotes ? { ...rumor.upvotes } : {};

    if (upvotes[me.faction]) {
      delete upvotes[me.faction];
    } else {
      upvotes[me.faction] = true;
    }

    rumor.upvotes = upvotes;
    rumorsList[rumorIdx] = rumor;

    triggerSave({
      ...gameState,
      rumors: rumorsList
    });

    addToast(upvotes[me.faction] ? "Вы безмолвно кивнули слуху, подтверждая его." : "Вы отозвали своё безмолвное кивание.", "info");
  };

  const handleBeautifyLetter = async () => {
    if (!me || !letterText.trim()) return;
    if (isBeautifying) return;

    setIsBeautifying(true);
    addToast("🔮 Придворный писарь выправляет слог вашего послания...", "info");

    try {
      const res = await fetch("/api/beautify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: letterText.trim(),
          fromFaction: me.faction,
          toFaction: letterTo || "",
        }),
      });

      const data = await res.json();
      if (data && data.beautifiedText) {
        setLetterText(data.beautifiedText);
        addToast("✨ Слог послания успешно облагорожен!", "success");
        unlockAchievement("beautify");
      }
    } catch (err) {
      console.error("Failed to beautify letter", err);
      addToast("Не удалось призвать писаря для облагораживания слога.", "error");
    } finally {
      setIsBeautifying(false);
    }
  };

  const handleBeautifySecretAction = async () => {
    if (!me || !secretActionDetails.trim() || !draftSecretActionType) return;
    if (isBeautifying) return;

    setIsBeautifying(true);
    addToast("🔮 ИИ-советник расписывает коварность вашего заговора...", "info");

    try {
      const res = await fetch("/api/beautify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: secretActionDetails.trim(),
          fromFaction: me.faction,
          toFaction: "Мастер (Тайное действие: " + draftSecretActionType.name + ")",
        }),
      });

      const data = await res.json();
      if (data && data.beautifiedText) {
        setSecretActionDetails(data.beautifiedText);
        addToast("✨ Коварный замысел оформлен безупречным слогом!", "success");
        unlockAchievement("beautify");
      }
    } catch (err) {
      console.error("Failed to beautify secret action", err);
      addToast("Не удалось призвать советника.", "error");
    } finally {
      setIsBeautifying(false);
    }
  };

  const handleGenerateAvatar = async () => {
    if (!me) return;
    if (isGeneratingAvatar) return;

    setIsGeneratingAvatar(true);
    addToast("🔮 Призываем эфирный ИИ-облик вашего персонажа...", "info");

    const selectedAppearance = gameState.players[me.faction]?.selectedProfile?.appearance || FACTION_FULL_DATA[me.faction]?.appearance;
    const description = avatarDesc.trim() || selectedAppearance || "Облик вельможи";

    try {
      const res = await fetch("/api/generate-avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          faction: me.faction,
          playerName: me.name,
        }),
      });

      const data = await res.json();
      if (data && data.avatarUrl) {
        // Update the players dictionary
        const updatedPlayers = { ...gameState.players };
        if (updatedPlayers[me.faction]) {
          updatedPlayers[me.faction] = {
            ...updatedPlayers[me.faction],
            avatarUrl: data.avatarUrl,
          };
        } else {
          const quests = FACTION_QUESTS[me.faction] || [];
          const randomQuest = quests.length > 0 
            ? { ...quests[Math.floor(Math.random() * quests.length)], completed: false, claimed: false }
            : undefined;

          updatedPlayers[me.faction] = {
            name: me.name,
            gold: 200,
            influence: 35,
            reputation: 50,
            actionsLeft: 3,
            votedProposals: [],
            avatarUrl: data.avatarUrl,
            secretQuest: randomQuest,
          };
        }

        const msg = data.source === "ai" 
          ? `Игрой соткан кастомный ИИ-портрет для ${me.name}` 
          : `Кузница выковала пиксельный аватар для ${me.name}`;

        const newLog = logEvent(msg, gameState.eventLog);

        triggerSave({
          ...gameState,
          players: updatedPlayers,
          eventLog: newLog,
        });

        addToast(
          data.source === "ai" 
            ? "✨ Иллюзорный ИИ-портрет успешно сгенерирован!" 
            : "🎨 Облик успешно выкован вручную в пиксельной кузнице!", 
          "success"
        );
      }
    } catch (err) {
      console.error("Failed to generate avatar", err);
      addToast("Эфирный узор рассеялся. Попробуйте воссоздать позже.", "error");
    } finally {
      setIsGeneratingAvatar(false);
    }
  };

  const checkLetterLaws = async () => {
    if (!me || !letterText.trim()) {
      addToast("Напишите текст депеши для проверки.", "error");
      return;
    }
    setIsCheckingLaws(true);
    setLawsCheckResult(null);
    addToast("⚖️ Судейские чиновники вскрывают своды законов...", "info");
    try {
      const res = await fetch("/api/check-laws", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: letterText.trim(),
          faction: me.faction,
          type: "letter"
        })
      });
      const data = await res.json();
      setLawsCheckResult(data);
      if (data.violated) {
        addToast(`⚠️ Найдено потенциальное нарушение: ${data.lawName}`, "error");
      } else {
        addToast("✅ Письмо полностью соответствует Своду Законов!", "success");
      }
    } catch (err) {
      console.error("Failed to check laws for letter", err);
      addToast("Не удалось связаться с верховным судом.", "error");
    } finally {
      setIsCheckingLaws(false);
    }
  };

  const checkRumorLaws = async () => {
    if (!me || !rumorInput.trim()) {
      addToast("Напишите текст слуха для проверки.", "error");
      return;
    }
    setIsCheckingRumorLaws(true);
    setRumorLawsCheckResult(null);
    addToast("⚖️ Глашатаи сверяют слухи с указами Короны...", "info");
    try {
      const res = await fetch("/api/check-laws", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: rumorInput.trim(),
          faction: me.faction,
          type: "rumor"
        })
      });
      const data = await res.json();
      setRumorLawsCheckResult(data);
      if (data.violated) {
        addToast(`⚠️ Слух нарушает закон: ${data.lawName}`, "error");
      } else {
        addToast("✅ Слух безопасен для публикации в тавернах.", "success");
      }
    } catch (err) {
      console.error("Failed to check laws for rumor", err);
      addToast("Судебные писцы заняты.", "error");
    } finally {
      setIsCheckingRumorLaws(false);
    }
  };

  const handleGenerateCrisisAI = async () => {
    setIsGeneratingCrisis(true);
    addToast("🔮 ИИ-Ведущий связывается со звездами для начертания беды...", "info");
    try {
      const res = await fetch("/api/ai-gm/generate-crisis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameState })
      });
      const data = await res.json();
      if (data && data.crisis) {
        setCrisisBody(data.crisis);
        addToast("🔮 Звезды нашептали новую беду! Текст помещен в черновик.", "success");
      } else {
        addToast("Не удалось сгенерировать беду.", "error");
      }
    } catch (err) {
      console.error("Failed to generate crisis AI", err);
      addToast("Небные духи молчат.", "error");
    } finally {
      setIsGeneratingCrisis(false);
    }
  };

  const triggerAIGMAutopilot = async () => {
    setIsAIGMLoading(true);
    addToast("🏛️ ИИ-Ведущий анализирует Совет и вершит судьбу королевства...", "info");
    try {
      const res = await fetch("/api/ai-gm/take-turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameState })
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      const nextState = await res.json();
      setGameState(nextState);
      addToast("🔮 Ход успешно завершен силами ИИ-Ведущего!", "success");
    } catch (err: any) {
      console.error("Failed AI GM Autopilot", err);
      addToast(`Не удалось завершить ход ИИ: ${err.message || "Ошибка ИИ"}`, "error");
    } finally {
      setIsAIGMLoading(false);
    }
  };

  // Letters actions
  const handleSendLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    if (!letterTo) {
      addToast("Укажите адресата.", "error");
      return;
    }
    if (!letterText.trim()) {
      addToast("Напишите текст письма.", "error");
      return;
    }
    if (isModerating) return;

    setIsModerating(true);
    addToast("🔮 Инквизиционный ИИ-цензор проверяет священное содержание...", "info");

    try {
      const fromF = FACTIONS[me.faction];
      const res = await fetch("/api/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType: "letter",
          content: letterText.trim(),
          playerName: me.name,
          factionName: fromF ? fromF.name : me.faction,
        }),
      });

      const audit = await res.json();
      if (audit && audit.approved === false) {
        const pd = gameState.players[me.faction];
        let feedbackLog = "";
        let updatedPlayers = { ...gameState.players };

        const goldDeducted = Math.min(pd ? pd.gold : 0, audit.penaltyGold || 25);
        const influenceDeducted = Math.min(pd ? pd.influence : 0, audit.penaltyInfluence || 5);

        if (pd) {
          updatedPlayers[me.faction] = {
            ...pd,
            gold: pd.gold - goldDeducted,
            influence: pd.influence - influenceDeducted,
          };
          feedbackLog = `ИИ Инквизиции оштрафовал ${pd.name} на ${goldDeducted} золота и ${influenceDeducted} влияния!`;
        }

        const newLog = logEvent(`⚠️ [Перехват инквизиции] Письмо от фракции ${fromF ? fromF.name : me.faction} признано ересью: "${audit.feedback || "Безумный лепет"}" ${feedbackLog}`, gameState.eventLog);

        triggerSave({
          ...gameState,
          players: updatedPlayers,
          eventLog: newLog,
        });

        unlockAchievement("inquisition_wrath");
        addToast(`❌ Перехвачено Инквизицией! ${audit.feedback}`, "error");
        setIsModerating(false);
        return;
      }
    } catch (err) {
      console.error("Moderation request failed", err);
    } finally {
      setIsModerating(false);
    }

    let lawViolationData: any = undefined;
    addToast("⚖️ Судебные писари сверяют письмо со сводами законов страны...", "info");
    try {
      const lawsRes = await fetch("/api/check-laws", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: letterText.trim(),
          faction: me.faction,
          type: "letter"
        })
      });
      const lawCheck = await lawsRes.json();
      if (lawCheck && lawCheck.violated) {
        const approved = confirm(`⚠️ ВЕРХОВНЫЙ СУД ЭРЛАНДИИ:\n\nВаша депеша нарушает закон страны!\n\nНарушен: ${lawCheck.lawName}\n\n[Заключение]: ${lawCheck.explanation}\n\nЕсли это письмо будет вскрыто или обнародовано в Совете, вы понесете суровое наказание: ${lawCheck.punishmentText}.\n\nВы точно хотите запечатать и направить депешу адресату?`);
        if (!approved) {
          return;
        }
        lawViolationData = {
          violated: true,
          lawName: lawCheck.lawName,
          explanation: lawCheck.explanation,
          punishmentText: lawCheck.punishmentText,
          penaltyApplied: false
        };
      }
    } catch (err) {
      console.error("Failed to check laws in handleSendLetter", err);
    }

    const fromF = FACTIONS[me.faction];
    const toF = FACTIONS[letterTo] || { name: "Мастер", emoji: "🎲" };

    const newLetter: Letter = {
      id: "l_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      from: me.faction,
      fromName: `${fromF ? fromF.emoji : "🎲"} ${me.name}`,
      to: letterTo,
      toName: `${toF ? toF.emoji : "🎲"} ${toF.name}`,
      text: letterText.trim(),
      secret: letterSecret,
      read: false,
      timestamp: Date.now(),
      official: false,
      published: false,
      legalViolation: lawViolationData
    };

    const updatedLetters = [...gameState.letters, newLetter];
    triggerSave({
      ...gameState,
      letters: updatedLetters,
    });

    setLetterText("");
    setLetterTo("");
    setLetterSecret(false);
    
    unlockAchievement("diplomat");
    unlockAchievement("censor_pass");
    addToast(`Письмо отправлено: ${toF.name}`, "success");
  };

  const publishLetter = (letter: Letter) => {
    let updatedPlayers = { ...gameState.players };
    let extraLog = "";

    // If letter has legal violation and has not been penalized
    const isViolated = letter.legalViolation?.violated && !letter.legalViolation?.penaltyApplied;
    const authorFaction = letter.from;

    if (isViolated && authorFaction && updatedPlayers[authorFaction]) {
      const pd = updatedPlayers[authorFaction];
      updatedPlayers[authorFaction] = {
        ...pd,
        influence: Math.max(0, pd.influence - 15),
        reputation: Math.max(0, pd.reputation - 10)
      };
      extraLog = ` 🚨 СУДЕБНЫЙ ОРДЕР: При обнародовании закрытого письма вскрылось преступление (${letter.legalViolation?.lawName})! По решению верховного суда, Дом ${pd.name} немедленно подвергается взысканию: -15 Влияния и -10 Репутации.`;
    }

    const updated = gameState.letters.map((l) => {
      if (l.id === letter.id) {
        return { 
          ...l, 
          published: true,
          legalViolation: l.legalViolation ? { ...l.legalViolation, penaltyApplied: true } : undefined
        };
      }
      return l;
    });

    const newLog = logEvent(`Послание от ${letter.fromName} Совету было обнародовано!${extraLog}`, gameState.eventLog);

    triggerSave({
      ...gameState,
      letters: updated,
      players: updatedPlayers,
      eventLog: newLog,
    });

    addToast("Письмо успешно обнародовано на обозрение всего Совета!", "success");
    if (isViolated) {
      addToast(`🚨 Зафиксировано нарушение закона! Наложен штраф на Дом!`, "error");
    }
    setActiveModalLetter(null);
  };

  const markLetterAsRead = (letter: Letter) => {
    if (letter.to === me?.faction && !letter.read) {
      const updated = gameState.letters.map((l) => {
        if (l.id === letter.id) {
          return { ...l, read: true };
        }
        return l;
      });
      triggerSave({
        ...gameState,
        letters: updated,
      });
    }
  };

  // Votes
  const castVote = (proposalId: string, inFavor: boolean) => {
    if (!me || me.faction === "master") {
      addToast("Мастер не принимает участия в голосовании.", "error");
      return;
    }

    const updatedProposals = gameState.proposals.map((p) => {
      if (p.id === proposalId) {
        const nextVotes = { ...(p.votes || {}), [me.faction]: inFavor };
        return { ...p, votes: nextVotes };
      }
      return p;
    });

    const playerState = gameState.players[me.faction];
    const updatedPlayers = { ...gameState.players };
    if (playerState) {
      const previouslyVoted = playerState.votedProposals || [];
      if (!previouslyVoted.includes(proposalId)) {
        updatedPlayers[me.faction] = {
          ...playerState,
          votedProposals: [...previouslyVoted, proposalId],
        };
      }
    }

    const proposal = gameState.proposals.find((p) => p.id === proposalId);
    const newLog = logEvent(
      `${me.name} проголосовал ${inFavor ? "ЗА" : "ПРОТИВ"} законопроект: «${proposal?.title}»`,
      gameState.eventLog
    );

    triggerSave({
      ...gameState,
      proposals: updatedProposals,
      players: updatedPlayers,
      eventLog: newLog,
    });

    unlockAchievement("vote_cast");
    addToast(inFavor ? "Вы проголосовали ЗА." : "Вы проголосовали ПРОТИВ.", "success");
  };

  // Triggering Secret Action
  const submitSecretAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || !draftSecretActionType) return;

    const pd = gameState.players[me.faction];
    if (!pd || pd.actionsLeft <= 0) {
      addToast("У вас не осталось очков тайных действий на этот месяц.", "error");
      return;
    }

    if (!secretActionTarget.trim() || !secretActionDetails.trim()) {
      addToast("Заполните цель и детали тайной операции.", "error");
      return;
    }

    if (isModerating) return;

    setIsModerating(true);
    addToast("🔮 Инквизиционный ИИ-цензор проверяет коварство планов...", "info");

    try {
      const fromF = FACTIONS[me.faction];
      const res = await fetch("/api/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType: "secretAction",
          content: `Цель: ${secretActionTarget.trim()}. Детали: ${secretActionDetails.trim()}`,
          playerName: me.name,
          factionName: fromF ? fromF.name : me.faction,
        }),
      });

      const audit = await res.json();
      if (audit && audit.approved === false) {
        const updatedPlayers = { ...gameState.players };
        const goldDeducted = Math.min(pd.gold, audit.penaltyGold || 25);
        const influenceDeducted = Math.min(pd.influence, audit.penaltyInfluence || 5);

        updatedPlayers[me.faction] = {
          ...pd,
          gold: pd.gold - goldDeducted,
          influence: pd.influence - influenceDeducted,
          // Lose action point because of foolishness
          actionsLeft: pd.actionsLeft - 1,
        };

        const feedbackLog = `ИИ Инквизиции оштрафовал ${pd.name} на ${goldDeducted} золота и ${influenceDeducted} влияния за абсурдный план заговора!`;
        const newLog = logEvent(`⚠️ [Тайный приговор] Коварный замысел фракции ${fromF ? fromF.name : me.faction} провалился из-за бессмысленности: "${audit.feedback || "Безумный лепет"}" ${feedbackLog}`, gameState.eventLog);

        triggerSave({
          ...gameState,
          players: updatedPlayers,
          eventLog: newLog,
        });

        unlockAchievement("inquisition_wrath");
        addToast(`❌ Инквизиция сорвала операцию! ${audit.feedback}`, "error");
        setDraftSecretActionType(null);
        setSecretActionTarget("");
        setSecretActionDetails("");
        setIsModerating(false);
        return;
      }
    } catch (err) {
      console.error("Secret Action audit failed", err);
    } finally {
      setIsModerating(false);
    }

    const newAction: SecretAction = {
      id: "sa_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      faction: me.faction,
      playerName: me.name,
      type: draftSecretActionType.id,
      typeName: draftSecretActionType.name,
      target: secretActionTarget.trim(),
      details: secretActionDetails.trim(),
      timestamp: Date.now(),
      masterRead: false,
    };

    const updatedPlayers = { ...gameState.players };
    updatedPlayers[me.faction] = {
      ...pd,
      actionsLeft: pd.actionsLeft - 1,
    };

    triggerSave({
      ...gameState,
      secretActions: [...gameState.secretActions, newAction],
      players: updatedPlayers,
    });

    setDraftSecretActionType(null);
    setSecretActionTarget("");
    setSecretActionDetails("");
    
    unlockAchievement("shadow_plot");
    addToast(`Тайное действие «${newAction.typeName}» отправлено Мастеру на рассмотрение.`, "success");
  };

  // GM Panel Controls
  const advancePhase = () => {
    let nextPhaseIdx = (gameState.currentPhaseIdx + 1) % PHASES.length;
    let nextMonth = gameState.currentMonth;
    let nextSeason = gameState.currentSeason;
    let updatedPlayers = { ...gameState.players };

    if (nextPhaseIdx === 0) {
      if (gameState.currentMonth >= 3) {
        // Trigger Finale State automatically instead of returning to Month 1
        const finalLog = logEvent(`🏛️ Три месяца трудов подошли к концу! Великий собор распущен, начинается подведение итогов великой эпохи Эрландии...`, gameState.eventLog);
        
        triggerSave({
          ...gameState,
          eventLog: finalLog,
          finale: {
            status: "writing",
            writtenBy: "master",
            content: "",
          }
        });
        
        addToast("Совет завершен! Игра переходит в фазу составления Великого Финала.", "success");
        return;
      }

      // Advance month
      nextMonth += 1;
      if (nextMonth > 3) {
        nextMonth = 1;
        nextSeason += 1;
      }
      // Reset Actions Left and proposal votes for next month
      Object.keys(updatedPlayers).forEach((f) => {
        updatedPlayers[f] = {
          ...updatedPlayers[f],
          actionsLeft: 3,
          votedProposals: [],
        };
      });
    }

    const currentPhaseName = PHASES[gameState.currentPhaseIdx]?.name || "";
    const nextPhaseName = PHASES[nextPhaseIdx]?.name || "";
    const phaseAdvancedLog = nextPhaseIdx === 0
      ? `=== НАЧАЛО МЕСЯЦА ${nextMonth}, СЕЗОН ${nextSeason} ===`
      : `Мастер переключил фазу: ${currentPhaseName} ➔ ${nextPhaseName}`;

    const newLog = logEvent(phaseAdvancedLog, gameState.eventLog);

    triggerSave({
      ...gameState,
      currentPhaseIdx: nextPhaseIdx,
      currentMonth: nextMonth,
      currentSeason: nextSeason,
      players: updatedPlayers,
      eventLog: newLog,
    });

    addToast(`Фаза изменена на «${nextPhaseName}»`, "info");
  };

  const setManualPhase = (idx: number) => {
    const nextPhaseName = PHASES[idx]?.name || "";
    const newLog = logEvent(`Мастер установил фазу вручную: «${nextPhaseName}»`, gameState.eventLog);
    triggerSave({
      ...gameState,
      currentPhaseIdx: idx,
      eventLog: newLog,
    });
    addToast(`Вручную установлена фаза «${nextPhaseName}»`, "info");
  };

  const updateErlandiaStat = (key: string, value: number) => {
    const stats = { ...gameState.erlandia };
    stats[key] = Math.max(0, Math.min(100, value));
    triggerSave({
      ...gameState,
      erlandia: stats,
    });
  };

  const updatePlayerStat = (factionKey: string, field: "gold" | "influence" | "reputation" | "actionsLeft", value: number) => {
    const updatedPlayers = { ...gameState.players };
    if (updatedPlayers[factionKey]) {
      const currentVal = updatedPlayers[factionKey] as any;
      updatedPlayers[factionKey] = {
        ...updatedPlayers[factionKey],
        [field]: Math.max(0, value),
      };
      
      const playerName = updatedPlayers[factionKey].name;
      const fieldLabels = { gold: "Казна", influence: "Влияние", reputation: "Репутация", actionsLeft: "Тайные активности" };
      const newLog = logEvent(`Мастер скорректировал параметр '${fieldLabels[field]}' игрока ${playerName} до ${value}`, gameState.eventLog);
      
      triggerSave({
        ...gameState,
        players: updatedPlayers,
        eventLog: newLog,
      });
    }
  };

  const saveRelationChanges = (fid: string) => {
    if (!me || me.faction === "master") return;
    
    const updatedPlayers = { ...gameState.players };
    const myPlayer = updatedPlayers[me.faction];
    if (myPlayer) {
      const defaultRelations = myPlayer.selectedProfile?.relations || FACTION_FULL_DATA[me.faction]?.relations;
      const currentRelations = myPlayer.relations || { ...defaultRelations };
      currentRelations[fid] = {
        status: relationStatus.trim() || "нейтралитет",
        action: relationAction.trim() || "нет планов"
      };
      
      updatedPlayers[me.faction] = {
        ...myPlayer,
        relations: currentRelations
      };
      
      triggerSave({
        ...gameState,
        players: updatedPlayers
      });
      
      addToast("Дипломатические ориентиры обновлены!", "success");
      setEditingRelationFid(null);
    }
  };

  const addNewCustomStat = () => {
    if (!newStatName.trim()) return;
    const name = newStatName.trim();
    if (gameState.erlandia[name] !== undefined) {
      addToast("Такой показатель уже существует.", "error");
      return;
    }
    const stats = { ...gameState.erlandia, [name]: 50 };
    triggerSave({
      ...gameState,
      erlandia: stats,
    });
    setNewStatName("");
    addToast(`Добавлен новый государственный показатель: ${name}`, "success");
  };

  const deleteStat = (key: string) => {
    const stats = { ...gameState.erlandia };
    delete stats[key];
    triggerSave({
      ...gameState,
      erlandia: stats,
    });
    addToast(`Показатель «${key}» удален.`, "info");
  };

  const announceCrisis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!crisisBody.trim()) return;

    const newLog = logEvent(`⚠️ ОБЪЯВЛЕН КРИЗИС: ${crisisBody.trim()}`, gameState.eventLog);
    triggerSave({
      ...gameState,
      crisis: crisisBody.trim(),
      eventLog: newLog,
    });
    setCrisisBody("");
    addToast("Кризис объявлен всему Совету!", "success");
  };

  const clearCrisis = () => {
    const newLog = logEvent("Текущий кризис успешно урегулирован Советом.", gameState.eventLog);
    triggerSave({
      ...gameState,
      crisis: "",
      eventLog: newLog,
    });
    addToast("Кризис очищен.", "info");
  };

  const createProposalGM = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProposalTitle.trim()) return;

    const newProp: Proposal = {
      id: "prop_" + Date.now(),
      title: newProposalTitle.trim(),
      desc: newProposalDesc.trim(),
      votes: {},
      closed: false,
    };

    const newLog = logEvent(`Вынесено на голосование новое предложение Совета: «${newProp.title}»`, gameState.eventLog);

    triggerSave({
      ...gameState,
      proposals: [...gameState.proposals, newProp],
      eventLog: newLog,
    });

    setNewProposalTitle("");
    setNewProposalDesc("");
    addToast("Законопроект вынесен на повестку дня!", "success");
  };

  const closeProposalGM = (id: string) => {
    const closed = gameState.proposals.map((p) => {
      if (p.id === id) {
        return { ...p, closed: true };
      }
      return p;
    });

    const prop = gameState.proposals.find((p) => p.id === id);
    const votesCast = prop?.votes || {};
    const forCount = Object.values(votesCast).filter(Boolean).length;
    const againstCount = Object.values(votesCast).length - forCount;
    const outcome = forCount > againstCount ? "ПРИНЯТ" : forCount < againstCount ? "ОТКЛОНЁН" : "ОТЛОЖЕН (ничья)";

    const newLog = logEvent(`Голосование закрыто по проекту «${prop?.title}». Вердикт: ${outcome} (${forCount} за, ${againstCount} против)`, gameState.eventLog);

    triggerSave({
      ...gameState,
      proposals: closed,
      eventLog: newLog,
    });

    addToast(`Голосование закрыто со статусом: ${outcome}`, "info");
  };

  const sendOfficialMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!officialText.trim()) return;

    const officialLetter: Letter = {
      id: "l_official_" + Date.now(),
      from: "master",
      fromName: "📜 Официальный Декрет Совета",
      to: null, // Broadcast to all
      toName: "Всем фракциям",
      text: officialText.trim(),
      secret: false,
      read: false,
      timestamp: Date.now(),
      official: true,
      published: true,
    };

    const newLog = logEvent(`Разослан официальный Мастерский Декрет Совета!`, gameState.eventLog);

    triggerSave({
      ...gameState,
      letters: [...gameState.letters, officialLetter],
      eventLog: newLog,
    });

    setOfficialText("");
    addToast("Декрет Совета разослан всем членам ордена!", "success");
  };

  const markSecretActionRead = (id: string) => {
    const updated = gameState.secretActions.map((sa) => {
      if (sa.id === id) {
        return { ...sa, masterRead: true };
      }
      return sa;
    });
    triggerSave({
      ...gameState,
      secretActions: updated,
    });
  };

  const deleteSecretActionGM = (id: string) => {
    const updated = gameState.secretActions.filter((sa) => sa.id !== id);
    triggerSave({
      ...gameState,
      secretActions: updated,
    });
    addToast("Тайное действие удалено из отчёта.", "info");
  };

  // Helper counts and indices
  const countMyUnreadLetters = () => {
    if (!me) return 0;
    return gameState.letters.filter((l) => l.to === me.faction && !l.read).length;
  };

  // Render Login state screen
  if (!me) {
    return (
      <div className="min-height-screen bg-radial from-[#2A1A08] to-[#0A0804] flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans select-none min-h-screen">
        {/* Medieval Grid Visual Overlay */}
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(201,168,76,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(201,168,76,0.02)_1px,transparent_1px)] bg-[size:40px_40px]" />

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center relative z-10"
        >
          <div className="text-gold text-5xl mb-2 drop-shadow-[0_0_15px_rgba(201,168,76,0.5)] flex justify-center">
            <Crown className="w-16 h-16 stroke-[1.2]" />
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-bold text-gold tracking-widest uppercase mb-1 drop-shadow-[0_0_20px_rgba(201,168,76,0.3)]">
            Осколки Трона
          </h1>
          <p className="font-display text-xs sm:text-sm text-gold-light/60 tracking-[0.25em] uppercase mb-10">
            Заседание Совета Эрландии
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="w-full max-w-sm relative z-10 bg-[#1A1208]/80 border border-gold/30 rounded-lg p-6 sm:p-8 shadow-2xl shadow-black/80 backdrop-blur-md"
        >
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold-dark text-gold-light border border-gold px-4 py-0.5 text-xs font-display uppercase tracking-widest rounded-full shadow">
            Войти во Дворец
          </div>

          <form onSubmit={handleLogin} className="space-y-5 mt-4">
            {/* Google / Gmail Auth Button */}
            <div className="pb-1 text-center font-display">
              <button
                type="button"
                onClick={startGoogleSignIn}
                disabled={googleAuthLoading}
                className="w-full flex items-center justify-center gap-2 bg-[#1C1208] border border-gold/45 hover:border-gold hover:bg-gold-dark/15 text-gold-light text-xs font-display uppercase tracking-widest py-2.5 rounded shadow duration-150 cursor-pointer disabled:opacity-40"
              >
                {googleAuthLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                    <span>Проверка Свитков...</span>
                  </>
                ) : (
                  <>
                    <span className="text-sm font-bold">G</span>
                    <span>Войти через Google / Gmail</span>
                  </>
                )}
              </button>
              {googleEmail && (
                <div className="mt-2.5 px-3 py-1 bg-[#1A1107] border border-green-500/20 rounded flex items-center justify-between text-[11px] text-green-400 font-mono">
                  <span className="truncate max-w-[200px]">✓ {googleEmail}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setGoogleEmail("");
                      setGoogleAuthUser(null);
                    }}
                    className="text-red-400 hover:text-red-300 font-sans cursor-pointer text-[10px] font-bold"
                  >
                    Сбросить
                  </button>
                </div>
              )}
            </div>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-gold/10"></div>
              <span className="flex-shrink mx-3 text-[10px] text-gold-light/35 uppercase tracking-[0.15em] font-semibold">Или Персонаж Лорда</span>
              <div className="flex-grow border-t border-gold/10"></div>
            </div>

            <div>
              <label className="block text-gold-light/80 text-xs uppercase tracking-wider mb-2 font-display">
                Ваша Великая Фракция / Роль
              </label>
              <select
                id="char-faction-select"
                value={loginFaction}
                onChange={(e) => setLoginFaction(e.target.value)}
                className="w-full bg-[#241A0E]/60 border border-gold/20 rounded px-3 py-2 text-parchment focus:outline-none focus:border-gold transition text-base cursor-pointer"
              >
                <option value="" className="text-black bg-parchment-dark">
                  — Выберите фракцию —
                </option>
                {Object.entries(FACTIONS).map(([key, f]) => (
                  <option key={key} value={key} className="text-ink bg-parchment-dark">
                    {f.emoji} {f.name}
                  </option>
                ))}
                <option value="master" className="text-red-light bg-parchment-dark font-bold font-display">
                  🎲 МАСТЕР ИГРЫ (GM)
                </option>
              </select>
            </div>

            {loginFaction && loginFaction !== "master" && ALL_FACTION_PROFILES[loginFaction] && (
              <div className="space-y-3 bg-[#1A1107]/90 border border-gold/15 p-3.5 rounded mt-3.5 text-parchment">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gold font-display uppercase tracking-wider">Родовое Наследие Регента:</span>
                  <span className="text-[10px] text-parchment/40 font-mono">(3 варианта)</span>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  {ALL_FACTION_PROFILES[loginFaction].map((prof, idx) => {
                    const isSelected = loginProfileIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setLoginProfileIdx(idx);
                          setLoginName(prof.fullName.split(" (")[0]);
                        }}
                        className={`cursor-pointer text-center text-[10px] font-display p-2 border rounded transition-all duration-200 leading-tight ${
                          isSelected 
                            ? "bg-gold-dark/40 border-gold text-gold-light font-bold shadow-md shadow-amber-950/25" 
                            : "bg-black/35 border-gold/10 text-parchment/60 hover:border-gold/30 hover:text-parchment"
                        }`}
                      >
                        Вариант {idx + 1}
                        <div className="text-[9px] text-parchment/45 font-sans mt-0.5 truncate max-w-full">
                          {prof.fullName.split(" (")[0]}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="bg-black/50 border border-gold/10 p-3 rounded text-[11px] text-parchment/80 space-y-2 leading-relaxed">
                  <div className="font-bold text-gold-light flex items-center justify-between">
                    <span>{ALL_FACTION_PROFILES[loginFaction][loginProfileIdx].fullName}</span>
                    <span className="text-[10px] text-parchment/45 font-mono">{ALL_FACTION_PROFILES[loginFaction][loginProfileIdx].age}</span>
                  </div>
                  <div className="text-[10px] text-gold/65 font-mono italic leading-tight">
                    {ALL_FACTION_PROFILES[loginFaction][loginProfileIdx].titles}
                  </div>
                  <div className="text-[10px] text-parchment/50 font-sans italic border-l-2 border-gold/30 pl-2">
                    «{ALL_FACTION_PROFILES[loginFaction][loginProfileIdx].credo}»
                  </div>
                  <div className="text-[10.5px] text-parchment/70 font-sans leading-tight">
                    <strong className="text-gold-light/40">Биография: </strong>
                    {ALL_FACTION_PROFILES[loginFaction][loginProfileIdx].backstory}
                  </div>
                  <div className="text-[10.5px] text-parchment/70 font-sans leading-tight pt-1 border-t border-gold/5">
                    <strong className="text-gold-light/40">Личный Скилл: </strong>
                    <span className="text-amber-300 font-mono">{ALL_FACTION_PROFILES[loginFaction][loginProfileIdx].special}</span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-gold-light/80 text-xs uppercase tracking-wider mb-2 font-display">
                Отображаемое Имя Регента в Советах
              </label>
              <input
                id="char-name-input"
                type="text"
                placeholder="Пример: Лорд Кассиус Кокс"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                className="w-full bg-[#241A0E]/60 border border-gold/20 rounded px-3 py-2 text-parchment placeholder-parchment/35 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition text-base"
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="w-full bg-gold-dark border border-gold hover:bg-gold hover:text-ink text-gold-light text-sm font-display tracking-widest py-2.5 rounded shadow-lg shadow-amber-900/15 duration-200 uppercase mt-4"
            >
              Занять Своё Место
            </motion.button>
          </form>

          <div className="mt-6 pt-5 border-t border-gold/10 text-center">
            <span className="text-[11px] text-parchment/40 italic block leading-relaxed">
              Впервые на Совете? Выберите фракцию, укажите своё имя Регента и приступайте к плетению интриг.
            </span>
          </div>
        </motion.div>

        {/* Global Toasts in Login */}
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`p-3 rounded text-sm shadow-xl font-sans border flex items-center gap-2 text-parchment bg-[#1A1208]/95 max-w-xs ${
                t.type === "success"
                  ? "border-green-500/50 shadow-green-950/20"
                  : t.type === "error"
                  ? "border-red-500/50 shadow-red-950/20 text-red-100"
                  : "border-gold/30 shadow-gold/10"
              }`}
            >
              {t.type === "success" && <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />}
              {t.type === "error" && <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />}
              {t.type === "info" && <Sparkles className="w-4 h-4 text-gold flex-shrink-0" />}
              <span>{t.msg}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Faction definition helper
  const isMaster = me.faction === "master";
  const myFactionObj = FACTIONS[me.faction] || { name: "Мастер", emoji: "🎲", color: "#C94040", desc: "Управитель игрового процесса" };

  if (gameState.finale) {
    return (
      <FinaleView
        gameState={gameState}
        me={me}
        setMe={setMe}
        triggerSave={triggerSave}
        logEvent={logEvent}
        addToast={addToast}
        toasts={toasts}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0F0A05] text-[#F3EFE0] font-sans pb-24 md:pb-12 relative">
      {/* Top Header Panel */}
      <header className="sticky top-0 z-40 bg-[#0A0703]/95 border-b border-gold/20 shadow-lg shadow-black/60 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Crown className="w-6 h-6 text-gold animate-[pulse_3s_infinite]" />
              <span className="font-display tracking-[0.15em] font-bold text-gold text-lg">
                ЭРЛАНДИЯ
              </span>
            </div>

            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-gold-dark/20 border border-gold/30 rounded text-xs text-gold-light/90 font-display">
              <Clock className="w-3.5 h-3.5 animate-spin-slow" />
              <span>
                Сезон {gameState.currentSeason}, Месяц {gameState.currentMonth} · {PHASES[gameState.currentPhaseIdx]?.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Profile display */}
            <div className="flex items-center gap-2 px-3 py-1 bg-[#1A1107] border border-gold/15 rounded">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block shadow-sm"
                style={{ backgroundColor: myFactionObj.color }}
              />
              <span className="text-sm font-semibold tracking-wide max-w-[120px] sm:max-w-[200px] truncate">
                {me.name}
              </span>
              <span className="text-xs text-gold-light/45 italic uppercase font-display select-none hidden sm:inline">
                ({myFactionObj.name})
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="px-2 py-1 bg-red-950/30 border border-red-900/30 hover:border-red-500 hover:bg-red-950/60 rounded text-xs font-display text-red-400 duration-200 cursor-pointer"
            >
              Выйти
            </button>
          </div>
        </div>
      </header>

      {/* Main navigation (Desktop only) */}
      <nav className="hidden md:flex border-b border-gold/10 bg-[#140D06] sticky top-[57px] z-30 overflow-x-auto scrollbar-none">
        <div className="max-w-5xl mx-auto w-full px-4 flex">
          {[
            { id: "overview", label: "Обзор", icon: Crown },
            { id: "dossier", label: "Моё досье", icon: BookOpen },
            { 
              id: "letters", 
              label: "Письма", 
              icon: Mail, 
              badge: countMyUnreadLetters() 
            },
            { id: "council", label: "Совет", icon: Users },
            { id: "laws", label: "Свод законов", icon: Scroll },
            { id: "secrets", label: "Тайные действия", icon: Shield },
            { id: "rumors", label: "Шепоты слухов", icon: Flame },
            ...(isMaster ? [{ id: "master", label: "⚙ Мастер КП", icon: Settings }] : []),
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 font-display text-xs sm:text-sm tracking-wider duration-150 uppercase whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? "border-gold text-gold bg-gold-dark/5"
                  : "border-transparent text-gold-light/50 hover:text-gold-light"
              }`}
            >
              <tab.icon className="w-4 h-4 flex-shrink-0" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 ? (
                <span className="ml-1 bg-gold text-ink text-[10px] font-bold px-1.5 py-0.5 rounded-full select-none">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </nav>

      {/* Main body client area */}
      <main className="max-w-5xl mx-auto px-4 mt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* ───── TAB: OVERVIEW ───── */}
            {activeTab === "overview" && (
              <>
                {/* Simulated/Real Crisis Notification */}
                {gameState.crisis && (
                  <div className="bg-gradient-to-r from-red-950/60 to-orange-950/20 border border-red-900/60 rounded-lg p-5 flex items-start gap-4 shadow-lg shadow-black/40">
                    <AlertTriangle className="w-10 h-10 text-red-500 stroke-[1.5] flex-shrink-0 mt-0.5 animate-pulse" />
                    <div>
                      <h4 className="font-display text-xs text-red-500 tracking-[0.2em] font-bold uppercase mb-1">
                        Грозящая Беда Месяца (Текущий Кризис)
                      </h4>
                      <p className="text-parchment-dark font-sans text-base leading-relaxed leading-medium select-text">
                        {gameState.crisis}
                      </p>
                    </div>
                  </div>
                )}

                {/* State Timeline Widget */}
                <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                  <div className="flex items-center gap-2 border-b border-gold/10 pb-3 mb-4">
                    <Clock className="w-4.5 h-4.5 text-gold" />
                    <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                      Разгар месяца — Текущая Фаза
                    </h3>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
                    {PHASES.map((ph, idx) => {
                      const isPast = idx < gameState.currentPhaseIdx;
                      const isCurrent = idx === gameState.currentPhaseIdx;
                      return (
                        <div
                          key={ph.id}
                          className={`p-3 rounded text-center border transition duration-300 ${
                            isCurrent
                              ? "bg-gold-dark/20 border-gold text-gold font-semibold shadow-inner shadow-gold/10"
                              : isPast
                              ? "bg-black/10 border-gold/10 text-gold-light/40 line-through"
                              : "bg-black/20 border-transparent text-parchment-dark/30"
                          }`}
                        >
                          <div className={`w-2.5 h-2.5 rounded-full mx-auto mb-1.5 ${
                            isCurrent ? "bg-gold animate-[ping_2s_infinite]" : isPast ? "bg-gold/40" : "bg-gold-light/10"
                          }`} />
                          <div className="font-display text-xs tracking-wider uppercase truncate">
                            {ph.name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-xs text-parchment-dark/70 italic leading-relaxed bg-black/25 p-3 rounded border border-gold/5 max-w-3xl">
                    <strong className="text-gold uppercase tracking-wider block font-display mb-1 text-[10px]">
                      Описание фазы:
                    </strong>
                    {PHASES[gameState.currentPhaseIdx]?.desc}
                  </p>
                </div>

                {/* Central Stats block */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Government State indicators */}
                  <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                    <div className="flex items-center justify-between border-b border-gold/10 pb-3 mb-4">
                      <div className="flex items-center gap-2">
                        <Crown className="w-4.5 h-4.5 text-gold" />
                        <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                          Состояние Государства (Эрландия)
                        </h3>
                      </div>
                      <span className="text-[10px] text-gold-light/40 italic">Обновляется Мастером</span>
                    </div>

                    <div className="space-y-4">
                      {Object.entries(gameState.erlandia).map(([key, val]) => {
                        const score = Number(val) || 0;
                        const barColor = score > 60 ? "bg-green-700/80" : score > 35 ? "bg-amber-600/80" : "bg-red-800/80";
                        const textBadgeColor = score > 60 ? "text-green-400" : score > 35 ? "text-amber-400" : "text-red-400";
                        
                        return (
                          <div key={key} className="space-y-1.5">
                            <div className="flex justify-between items-center text-sm font-medium">
                              <span className="text-parchment uppercase tracking-wide text-xs">
                                {key.replace(/_/g, " ")}
                              </span>
                              <span className={`font-mono text-xs font-bold ${textBadgeColor}`}>
                                {score} / 100
                              </span>
                            </div>
                            <div className="h-2 w-full bg-[#100B05]/95 border border-gold/10 rounded-full overflow-hidden p-0.5">
                              <div
                                className={`h-full rounded-full transition-all duration-1000 ${barColor}`}
                                style={{ width: `${score}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                      {Object.keys(gameState.erlandia).length === 0 && (
                        <p className="text-xs text-parchment-dark/40 italic text-center py-6">
                          Нет открытых показателей королевства.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Character Local attributes display */}
                  <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                    <div className="flex items-center justify-between border-b border-gold/10 pb-3 mb-4">
                      <div className="flex items-center gap-2">
                        <User className="w-4.5 h-4.5 text-gold" />
                        <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                          Ваши Личные Ресурсы Фракции
                        </h3>
                      </div>
                      <span className="text-[10px] text-gold-light/40 italic">Регулируются в действиях</span>
                    </div>

                    {!isMaster ? (
                      (() => {
                        const pd: PlayerState | undefined = gameState.players[me.faction];
                        if (!pd) {
                          return (
                            <p className="text-xs text-center py-8 text-gold-light/35 italic leading-relaxed">
                              Ваша фракционная учетная запись инициализируется на сервере...
                            </p>
                          );
                        }

                        return (
                          <div className="grid grid-cols-2 gap-4">
                            {[
                              { label: "Золото в Казне", val: pd.gold, icon: Coins, color: "text-[#D4AF37]", desc: "Средства на подкупы и наемников" },
                              { label: "Влияние во Дворце", val: pd.influence, icon: Flame, color: "text-purple-400", desc: "Вес на лоббирование законов" },
                              { label: "Репутация у Люда", val: pd.reputation, icon: Scroll, color: "text-blue-400", desc: "Общественное одобрение" },
                              { label: "Тайные Действия", val: `${pd.actionsLeft} / 3`, icon: Shield, color: "text-red-400", desc: "Свободные слоты интриг в месяц" },
                            ].map((res, i) => (
                              <div key={i} className="bg-black/35 border border-gold/5 p-4.5 rounded transition hover:border-gold/15 duration-200">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[10px] font-display text-gold-light/40 uppercase tracking-widest truncate">
                                    {res.label}
                                  </span>
                                  <res.icon className={`w-4.5 h-4.5 ${res.color}`} />
                                </div>
                                <div className="font-display text-2xl font-bold text-gold-light">
                                  {res.val}
                                </div>
                                <span className="text-[10px] text-parchment-dark/45 italic leading-tight block mt-1">
                                  {res.desc}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 text-center space-y-3">
                        <Sparkles className="w-10 h-10 text-gold stroke-[1.2]" />
                        <h4 className="font-display text-sm text-gold tracking-wide">
                          Длань Творца (Магистр Заседания)
                        </h4>
                        <p className="text-xs text-parchment-dark/75 max-w-xs leading-relaxed">
                          У вас нет личных ресурсов игроков, вы распоряжаетесь целыми легионами и королевской казной Эрландии.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 🏛️ Royal Departments & Regent Ministries Reports */}
                <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-lg mt-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gold/10 pb-3.5 mb-4 gap-2">
                    <div className="flex items-center gap-2">
                      <Crown className="w-5 h-5 text-gold animate-pulse" />
                      <div>
                        <h3 className="font-display text-sm text-gold tracking-widest uppercase">
                          Королевские Ведомства Лордов-Регентов
                        </h3>
                        <p className="text-[11px] text-parchment-dark/60 font-sans mt-0.5">
                          Интерактивные отчеты министерств, меняющиеся динамически под действием ИИ соразмерно вашим актам и интригам.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 8 Department Tabs Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                    {Object.entries({
                      ierarch: { name: "Вера & Святейшество", emoji: "⛪" },
                      keeper: { name: "Суд & Правосудие", emoji: "⚖️" },
                      seneschal: { name: "Казначейство", emoji: "💰" },
                      marshal: { name: "Оборона & Войско", emoji: "⚔️" },
                      wisest: { name: "Магия & Кристалл", emoji: "🔮" },
                      shadow: { name: "Тайная Канцелярия", emoji: "🗡️" },
                      people: { name: "Гильдии & Улицы", emoji: "📢" },
                      ambassador: { name: "Дипломатия Империи", emoji: "👑" },
                    }).map(([key, info]) => {
                      const rep = gameState.departmentReports?.[key] || { score: 50, trend: "stable", report: "Ведомство функционирует в штатном режиме." };
                      const isSelected = activeMinistry === key;
                      const trendSymbol = rep.trend === "up" ? "▲" : rep.trend === "down" ? "▼" : "●";
                      const trendColor = rep.trend === "up" ? "text-green-400" : rep.trend === "down" ? "text-red-400" : "text-gold/40";
                      
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setActiveMinistry(key)}
                          className={`cursor-pointer text-left p-3 border rounded transition-all duration-200 text-parchment flex flex-col justify-between h-20 ${
                            isSelected
                              ? "bg-gold-dark/25 border-gold shadow-md shadow-amber-950/20 font-bold"
                              : "bg-[#100B05]/40 border-gold/5 hover:border-gold/20 hover:bg-gold-dark/5"
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-sm">{info.emoji}</span>
                            <span className={`text-[10px] font-mono font-bold ${trendColor} flex items-center gap-0.5`}>
                              {trendSymbol} {rep.score}%
                            </span>
                          </div>
                          <div>
                            <div className={`text-[10.5px] tracking-wide font-display uppercase truncate ${isSelected ? "text-gold-light" : "text-parchment/65"}`}>
                              {info.name}
                            </div>
                            <div className="text-[9px] text-parchment/35 truncate">
                              {FACTIONS[key]?.name}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Department Details Card */}
                  {(() => {
                    const infoMap: Record<string, { title: string; desc: string; duties: string }> = {
                      ierarch: { title: "Святейшее Ведомство Веры и Морали", desc: "Контролирует еретические шепоты, монастырские владения и религиозный пыл эрландцев.", duties: "Духовный надзор, проведение инквизиции, вера подданных, борьба со скверной." },
                      keeper: { title: "Судейский Корпус и Палата Правосудия", desc: "Утверждает исполнение кодексов Совета, следит за работой стражи и качеством содержания заключенных.", duties: "Судопроизводство, тюрьмы, уложение о наказаниях, сыск тайных преступлений." },
                      seneschal: { title: "Сенешальство и Генеральная Казна", desc: "Следит за притоком пошлин с портов и рудников, выдает субсидии и ведет учет долгов Совета.", duties: "Сбор пошлин и налогов, королевская казна, расходы Совета, торговые гильдейские соглашения." },
                      marshal: { title: "Военное Ведомство и Генеральный Штаб", desc: "Обеспечивает комплектование гарнизонов на границах и следит за выучкой оборонных когорт.", duties: "Охрана рубежей Совета, пограничные форпосты, комплектование и снабжение легионов." },
                      wisest: { title: "Академия Кристалла и Магические Коллегии", desc: "Ведет мониторинг барьеров аномалии, исследует упавшие метеориты и осколки эфира.", duties: "Барьеры Академии Кристалла, изучение древних осколков, алхимические патенты." },
                      shadow: { title: "Тайный Сыск и Служба Осведомителей", desc: "Перехватывает заговоры Лордов, пресекает саботаж и вербует шпионов в лагерях чужеземцев.", duties: "Перехват чужой корреспонденции, тайная контрразведка, нейтрализация шпионов." },
                      people: { title: "Представительство Гильдий и Портовых Улиц", desc: "Защищает интересы работяг в портовых кварталах, пресекает мятежи и координирует профсоюзы.", duties: "Защита гильдий ремесленников, портовые доки, торговля Подгавани, уличные стачки." },
                      ambassador: { title: "Дипломатическая Миссия при Дворе Маррен'Тал", desc: "Ведет переговоры c посланниками Империи, балансируя на грани заключения перемирия или тотальной войны.", duties: "Связь со столицей Империи, внешние переговорные миссии, имперские контракты." },
                    };

                    const currentInfo = infoMap[activeMinistry];
                    if (!currentInfo) return null;

                    const rep = gameState.departmentReports?.[activeMinistry] || { score: 50, trend: "stable", report: "Ведомство функционирует в штатном режиме." };
                    const minPlayer = gameState.players[activeMinistry];
                    const chosenProf = minPlayer?.selectedProfile;
                    const defaultLoreRegent = ALL_FACTION_PROFILES[activeMinistry]?.[0];
                    
                    const regentName = minPlayer ? minPlayer.name : (chosenProf ? chosenProf.fullName.split(" (")[0] : (defaultLoreRegent ? defaultLoreRegent.fullName.split(" (")[0] : FACTIONS[activeMinistry]?.name));
                    const regentTitles = chosenProf ? chosenProf.titles : (defaultLoreRegent ? defaultLoreRegent.titles : "Официальный представитель министерства");
                    const isControlledByPlayer = !!minPlayer;

                    return (
                      <div className="bg-[#100B05]/65 border border-gold/10 p-4.5 rounded-lg grid grid-cols-1 md:grid-cols-12 gap-5 leading-relaxed">
                        {/* Status bar gauge */}
                        <div className="md:col-span-3 flex flex-col items-center justify-center bg-black/45 p-4 rounded-lg border border-gold/5 text-center space-y-2">
                          <span className="text-[10px] font-display text-gold/60 uppercase tracking-widest">
                            Эффективность Ведомства
                          </span>
                          <div className="relative flex items-center justify-center w-20 h-20">
                            {/* Visual circle gauge */}
                            <svg className="w-20 h-20 transform -rotate-90">
                              <circle cx="40" cy="40" r="34" stroke="#1A1107" strokeWidth="4" fill="transparent" />
                              <circle
                                cx="40"
                                cy="40"
                                r="34"
                                stroke="#C9A84C"
                                strokeWidth="4"
                                fill="transparent"
                                strokeDasharray={213.6}
                                strokeDashoffset={213.6 - (213.6 * rep.score) / 100}
                                className="transition-all duration-1000"
                              />
                            </svg>
                            <span className="absolute text-xl font-mono font-bold text-gold-light">
                              {rep.score}%
                            </span>
                          </div>
                          <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded ${
                            rep.trend === "up" ? "bg-green-950/40 text-green-400 border border-green-500/10" :
                            rep.trend === "down" ? "bg-red-950/40 text-red-400 border border-red-500/10" :
                            "bg-black/30 text-parchment-dark/70 border border-gold/5"
                          }`}>
                            Тренд: {rep.trend === "up" ? "Рост ▲" : rep.trend === "down" ? "Падение ▼" : "Стабилен ●"}
                          </span>
                        </div>

                        {/* Text details and report */}
                        <div className="md:col-span-9 space-y-3.5">
                          <div className="border-b border-gold/5 pb-2.5">
                            <h4 className="font-display text-base text-gold-light font-medium tracking-wide">
                              {currentInfo.title}
                            </h4>
                            <p className="text-[11px] text-parchment-dark/50 font-sans italic mt-0.5">
                              {currentInfo.desc}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Current Regent info */}
                            <div className="space-y-1">
                              <span className="text-[10px] font-display text-gold/40 uppercase tracking-widest block">
                                Действующий Глава (Регент)
                              </span>
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-gold-dark/10 border border-gold/20 flex items-center justify-center text-sm flex-shrink-0">
                                  {FACTIONS[activeMinistry]?.emoji}
                                </div>
                                <div className="truncate">
                                  <div className="text-xs font-bold font-display text-gold flex items-center gap-1.5">
                                    <span>{regentName}</span>
                                    {isControlledByPlayer && (
                                      <span className="bg-amber-950/40 text-gold-light border border-gold/30 text-[8px] px-1 rounded uppercase tracking-wider scale-90">
                                        Игрок
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[9px] text-parchment/40 truncate italic select-all" title={regentTitles}>
                                    {regentTitles}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Duties */}
                            <div className="space-y-1">
                              <span className="text-[10px] font-display text-gold/40 uppercase tracking-widest block">
                                Вверенные Сферы Влияния
                              </span>
                              <p className="text-[11px] text-parchment-dark/80 font-sans leading-relaxed">
                                {currentInfo.duties}
                              </p>
                            </div>
                          </div>

                          {/* Dynamic AI Regent Report Statement */}
                          <div className="bg-[#1C140B] border border-gold/15 p-3 rounded-md text-xs space-y-1">
                            <span className="text-[9px] font-display text-amber-500/85 uppercase tracking-wider block font-bold">
                              🔮 ДЕПЕША ИЗ ВЕДОМСТВА (ОТЧЕТ НА ТЕКУЩИЙ ХОД)
                            </span>
                            <p className="text-parchment leading-relaxed text-[12px] select-text">
                              {rep.report}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </>
            )}

            {/* ───── TAB: MY DOSSIER ───── */}
            {activeTab === "dossier" && (
              <>
                {isMaster ? (
                  <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-8 shadow-md text-center max-w-xl mx-auto space-y-4">
                    <Crown className="w-12 h-12 text-gold mx-auto stroke-[1.2]" />
                    <h2 className="font-display text-2xl text-gold-light tracking-widest">
                      МАСТЕРСКАЯ ХРОНИКА
                    </h2>
                    <p className="text-base text-parchment-dark leading-relaxed leading-medium">
                      Вы выполняете верховную роль организатора заговоров и управляете судьбой бояр Эрландии. Раздел личного досье доступен только смертным Регентам великих фракций. Используйте Пул событий и тайных действий для ведения летописи.
                    </p>
                  </div>
                ) : (
                  (() => {
                    const fd = gameState.players[me.faction]?.selectedProfile || FACTION_FULL_DATA[me.faction];
                    const f = FACTIONS[me.faction];
                    if (!fd || !f) return null;

                    return (
                      <div className="space-y-6">
                        {/* Profile Header Block */}
                        <div className="bg-[#1A1208]/95 border border-gold/20 rounded-lg p-6 shadow-md transition-all duration-300">
                          <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start text-center sm:text-left">
                            <div className="w-20 h-20 rounded-full border-2 bg-gold-dark/10 flex items-center justify-center text-4xl shadow-inner shadow-amber-950 flex-shrink-0 overflow-hidden" style={{ borderColor: f.color }}>
                              {gameState.players[me.faction]?.avatarUrl ? (
                                <img 
                                  src={gameState.players[me.faction].avatarUrl} 
                                  alt={fd.fullName} 
                                  className="w-full h-full object-cover"
                                  style={{ imageRendering: "pixelated" }}
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                f.emoji
                              )}
                            </div>

                            <div className="space-y-2 flex-1">
                              <span className="text-[10px] font-display text-gold tracking-[0.2em] font-semibold uppercase block">
                                Член Боярского Совета Эрландии
                              </span>
                              <h2 className="font-display text-3xl font-bold text-gold-light tracking-wide">
                                {fd.fullName}
                              </h2>
                              <div className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1 text-sm text-parchment-dark/70">
                                <span className="flex items-center gap-1">
                                  <User className="w-3.5 h-3.5 text-gold-light/40" />
                                  Возраст: {fd.age}
                                </span>
                                <span>•</span>
                                <span className="italic block text-gold-light/80">
                                  Никнеймы: {fd.nicknames}
                                </span>
                              </div>
                              <p className="text-xs text-parchment/40 font-serif leading-relaxed italic border-t border-gold/10 pt-2 mt-1">
                                Титулы: {fd.titles}
                              </p>
                              <div className="bg-[#0c0804] border border-gold/5 p-3 rounded mt-3">
                                <span className="text-[9px] text-gold-light/40 font-display block uppercase tracking-wider mb-0.5">Внешность и Облик</span>
                                <p className="text-xs text-parchment-dark/85 leading-medium">{fd.appearance}</p>
                              </div>
                            </div>
                          </div>

                          <div className="border-t border-gold/10 mt-6 pt-4 flex flex-col items-center justify-center bg-gold-dark/5 p-4 rounded text-center">
                            <span className="text-[9px] font-display text-gold-light/35 tracking-widest block uppercase mb-1">
                              Личное Кредо Боярина
                            </span>
                            <span className="font-display text-base tracking-wide italic text-gold drop-shadow-sm select-all">
                              {fd.credo}
                            </span>
                          </div>

                          <div className="border-t border-gold/10 mt-4 pt-4 flex flex-col sm:flex-row gap-3 items-center justify-between text-center sm:text-left">
                            <div className="space-y-0.5">
                              <span className="text-xs font-semibold text-gold-light flex items-center gap-1.5 justify-center sm:justify-start">
                                <HelpCircle className="w-4 h-4 text-gold" />
                                Нужна подсказка по механикам Совета?
                              </span>
                              <p className="text-[11px] text-parchment-dark/60 font-sans">
                                Здесь вы можете повторно открыть интерактивный свиток посвящения по интерфейсу или войти в подробный учебник по правилам и тактикам игры.
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2 justify-center sm:justify-end w-full sm:w-auto">
                              <button
                                id="restart-tutorial-dossier"
                                type="button"
                                onClick={handleRestartTutorial}
                                className="px-3.5 py-1.5 bg-[#1C140A] border border-gold/30 hover:border-gold hover:bg-gold/10 transition rounded text-xs font-display text-gold-light tracking-wide duration-150 uppercase whitespace-nowrap cursor-pointer flex items-center gap-1.5"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-gold" />
                                Обучение по интерфейсу
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab("laws");
                                  setLawsSubTab("academy");
                                  addToast("Вы вошли в Академию Лордов Совета. Успешного изучения!", "success");
                                }}
                                className="px-3.5 py-1.5 bg-gold-dark/20 border border-gold/40 hover:border-gold hover:bg-gold-dark/40 transition rounded text-xs font-display text-gold tracking-wide duration-150 uppercase whitespace-nowrap cursor-pointer flex items-center gap-1.5"
                              >
                                <BookOpen className="w-3.5 h-3.5 text-gold" />
                                Школа Лордов 🎓
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Illusory AI Character Portrait Customizer */}
                        <div className="bg-[#1C1309]/95 border border-purple-500/15 rounded-lg p-5 shadow-lg relative overflow-hidden transition-all duration-300">
                          <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-purple-500/5 rounded-full blur-xl pointer-events-none" />
                          <div className="flex items-center gap-2 border-b border-purple-500/10 pb-2.5 mb-4">
                            <Sparkles className="w-4 h-4 text-purple-400" />
                            <h3 className="font-display text-xs text-purple-200 tracking-widest uppercase">
                              Архипелаг Иллюзий: Высекатель Ваших Обликов ИИ
                            </h3>
                          </div>
                          
                          <div className="flex flex-col md:flex-row gap-5">
                            {/* Left Side: Show current/generated image */}
                            <div className="flex flex-col items-center justify-center bg-[#070503] border border-gold/10 rounded-lg p-4 w-full md:w-36 h-36 flex-shrink-0 text-center relative">
                              {gameState.players[me.faction]?.avatarUrl ? (
                                <div className="w-20 h-20 border border-gold/20 shadow-md rounded overflow-hidden bg-[#0C0804] relative">
                                  <img 
                                    src={gameState.players[me.faction].avatarUrl} 
                                    alt="Кастомный Облик" 
                                    className="w-full h-full object-cover animate-fade-in"
                                    style={{ imageRendering: "pixelated" }}
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                              ) : (
                                <div className="w-20 h-20 border border-dashed border-gold/15 rounded flex flex-col items-center justify-center opacity-70">
                                  <span className="text-4xl filter saturate-50 brightness-75 mb-1">{f.emoji}</span>
                                  <span className="text-[9px] text-parchment/40 uppercase font-display">Нет Облика</span>
                                </div>
                              )}
                              
                              {/* Status badge */}
                              {gameState.players[me.faction]?.avatarUrl && (
                                <span className="text-[9px] font-display text-purple-300 bg-purple-950/40 border border-purple-500/20 px-2 py-0.5 rounded mt-2.5 uppercase tracking-wide">
                                  {gameState.players[me.faction].avatarUrl.startsWith("data:image/svg+xml") ? "🎨 Ручная кузня" : "🔮 Иллюзия ИИ"}
                                </span>
                              )}
                            </div>

                            {/* Right Side: Inputs & generator controls */}
                            <div className="flex-1 space-y-3.5">
                              <div>
                                <label className="text-[10px] text-gold-light/40 font-display block uppercase tracking-wider mb-1">
                                  Атмосферное Описание Облика Боярина
                                </label>
                                <textarea
                                  value={avatarDesc || fd.appearance}
                                  onChange={(e) => setAvatarDesc(e.target.value)}
                                  placeholder="Пример: Суровый старик в тяжёлой синей мантии, с седой бородой..."
                                  rows={2}
                                  className="w-full bg-[#0c0804] border border-gold/10 rounded p-2 text-xs text-parchment placeholder-parchment/35 focus:outline-none focus:border-purple-500 transition resize-none leading-relaxed"
                                />
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <span className="text-[10px] text-parchment-dark/60 italic leading-snug max-w-sm">
                                  Наш летописец кует облик ИИ. В отсутствие API-ключей автоматически включится древняя шестнадцатибитная кузница гербов!
                                </span>
                                
                                <button
                                  type="button"
                                  disabled={isGeneratingAvatar}
                                  onClick={handleGenerateAvatar}
                                  className="px-4 py-2 bg-purple-900/20 hover:bg-purple-900/30 border border-purple-500/30 hover:border-purple-400 text-xs font-display text-purple-200 hover:text-white duration-150 rounded uppercase flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                  {isGeneratingAvatar ? (
                                    <>
                                      <div className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                                      Магия творится...
                                    </>
                                  ) : (
                                    <>
                                      <Sparkles className="w-3.5 h-3.5 animate-pulse text-purple-400" />
                                      Сотворить Облик
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* SECRET FACTION OBJECTIVE WIDGET */}
                        {(() => {
                          const player = gameState.players[me.faction];
                          const quest = player?.secretQuest;

                          return (
                            <div className="bg-gradient-to-r from-[#201509] to-[#120801] border-2 border-gold/40 rounded-lg p-5 shadow-lg relative overflow-hidden transition-all duration-300">
                              <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-gold/5 rounded-full blur-xl pointer-events-none" />
                              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center border-b border-gold/10 pb-3 mb-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-9 h-9 rounded bg-amber-950/80 border border-gold/30 flex items-center justify-center text-gold shadow">
                                    <Scroll className="w-5 h-5 stroke-[1.5]" />
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-display text-gold/60 tracking-[0.25em] font-bold uppercase block">
                                      Секретное Поручение Фракции
                                    </span>
                                    <h4 className="font-display text-sm font-bold text-gold-light tracking-wide uppercase">
                                      {quest ? quest.title : "Свитки Запечатаны"}
                                    </h4>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {quest ? (
                                    quest.claimed ? (
                                      <span className="px-2.5 py-1 text-[10px] uppercase font-display bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 rounded">
                                        Награда Получена
                                      </span>
                                    ) : quest.completed ? (
                                      <span className="px-2.5 py-1 text-[10px] uppercase font-display bg-amber-500/20 border border-amber-500/40 text-amber-200 rounded animate-pulse">
                                        Условия Выполнены
                                      </span>
                                    ) : (
                                      <span className="px-2.5 py-1 text-[10px] uppercase font-display bg-red-950/30 border border-red-500/20 text-red-300 rounded">
                                        В процессе
                                      </span>
                                    )
                                  ) : (
                                    <span className="px-2.5 py-1 text-[10px] uppercase font-display bg-yellow-950/30 border border-yellow-500/20 text-yellow-300 rounded">
                                      Сечать Не Вскрыта
                                    </span>
                                  )}
                                </div>
                              </div>

                              {quest ? (
                                <div className="space-y-4">
                                  <div className="bg-[#0b0502]/85 border border-gold/10 p-3 rounded space-y-1.5">
                                    <span className="text-[9px] text-gold/40 font-display block uppercase tracking-wider">Суть поручения на игру:</span>
                                    <p className="text-sm text-parchment-dark font-sans leading-medium leading-relaxed italic">
                                      « {quest.desc} »
                                    </p>
                                    <p className="text-[11px] text-gold-light/60 font-sans mt-2">
                                      <span className="font-semibold text-gold-light">Рекомендуемое направление прогресса:</span> {quest.progressText}
                                    </p>
                                  </div>

                                  <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-gold-dark/5 p-3 rounded border border-gold/5 mt-2">
                                    <div className="flex items-center gap-3">
                                      <span className="text-[11px] font-display text-gold-light/50 uppercase tracking-wider">Обещанная Награда:</span>
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-yellow-500 bg-yellow-950/30 border border-yellow-700/20 px-2 py-0.5 rounded flex items-center gap-1">
                                          💰 {quest.rewardGold} золотых
                                        </span>
                                        <span className="text-xs font-semibold text-sky-400 bg-sky-950/30 border border-sky-800/20 px-2 py-0.5 rounded flex items-center gap-1">
                                          ⚜️ {quest.rewardInfluence} влияния
                                        </span>
                                      </div>
                                    </div>

                                    <div className="flex gap-2 justify-end mt-2 sm:mt-0">
                                      {!quest.claimed && (
                                        <>
                                          <button
                                            type="button"
                                            onClick={handleToggleSecretQuest}
                                            className={`px-3 py-1.5 rounded font-display text-[11px] uppercase tracking-wider border transition-all duration-150 cursor-pointer ${
                                              quest.completed
                                                ? "bg-stone-900 border-gold/20 text-gold/60 hover:text-gold"
                                                : "bg-[#251509] border-gold/40 hover:bg-[#351e0d] text-gold-light hover:text-white"
                                            }`}
                                          >
                                            {quest.completed ? "Вернуть в статус выполнения" : "Отметить выполнение"}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={handleClaimSecretQuestReward}
                                            disabled={!quest.completed}
                                            className={`px-4 py-1.5 rounded font-display text-[11px] uppercase tracking-wider font-semibold shadow-md transition-all duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                              quest.completed
                                                ? "bg-gold hover:bg-gold-light text-neutral-950 hover:scale-[1.03]"
                                                : "bg-neutral-800 border border-neutral-700 text-neutral-500"
                                            }`}
                                          >
                                            Получить награду
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex justify-between items-center bg-[#0c0804] border border-gold/5 p-4 rounded mt-3">
                                  <p className="text-xs text-parchment-dark/70 font-sans max-w-md">
                                    Каждому члену Боярского Совета Советом Инквизиции тайно ставится личная задача. Нажмите вскрыть гербовые печати, чтобы получить поручение фракции.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={handleToggleSecretQuest}
                                    className="px-4 py-2 bg-gradient-to-b from-amber-600 to-amber-900 text-gold-light hover:text-white border border-gold/40 hover:border-gold rounded font-display text-xs uppercase tracking-wider font-semibold duration-150 cursor-pointer hover:scale-[1.02]"
                                  >
                                    Раскрыть поручение
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Story biography */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="md:col-span-2 space-y-6">
                            <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-sm space-y-3">
                              <h3 className="font-display text-[13px] text-gold tracking-widest uppercase border-b border-gold/10 pb-2">
                                Предыстория Персонажа
                              </h3>
                              <p className="text-parchment-dark/95 text-base leading-relaxed leading-medium select-text whitespace-pre-line">
                                {fd.backstory}
                              </p>
                            </div>

                            <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-sm space-y-3">
                              <h3 className="font-display text-[13px] text-gold tracking-widest uppercase border-b border-gold/10 pb-2">
                                Ваши Личные Цели в Игре
                              </h3>
                              <p className="text-parchment-dark font-sans text-base leading-relaxed whitespace-pre-line select-text">
                                {fd.goals}
                              </p>
                            </div>
                          </div>

                          {/* Family & relations side panel */}
                          <div className="space-y-6">
                            {fd.family && fd.family.length > 0 && (
                              <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-sm space-y-3">
                                <h3 className="font-display text-[13px] text-gold tracking-widest uppercase border-b border-gold/10 pb-2">
                                  Семья и Окружение
                                </h3>
                                <div className="space-y-3 divide-y divide-gold/5">
                                  {fd.family.map((member, mIdx) => (
                                    <div key={mIdx} className="pt-2.5 first:pt-0 space-y-1">
                                      <div className="flex justify-between items-baseline">
                                        <span className="font-semibold text-xs text-gold-light">{member.name}</span>
                                        <span className="text-[10px] text-parchment-dark/50 italic font-sans">{member.status}</span>
                                      </div>
                                      <p className="text-[11px] text-parchment-dark/80 font-sans leading-tight">
                                        {member.role}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* State resource limits */}
                            <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-sm space-y-3.5">
                              <h3 className="font-display text-[13px] text-gold tracking-widest uppercase border-b border-gold/10 pb-2">
                                Логистические Факторы
                              </h3>
                              <div>
                                <span className="text-[10px] font-display text-gold-light/40 uppercase block mb-1">Фракционные Активы</span>
                                <p className="text-xs text-parchment-dark/95 leading-relaxed whitespace-pre-line">{fd.resources}</p>
                              </div>
                              <div className="border-t border-gold/5 pt-3">
                                <span className="text-[10px] font-display text-gold-light/40 uppercase block mb-1">Методология Влияния</span>
                                <p className="text-xs text-parchment-dark/95 leading-relaxed whitespace-pre-line">{fd.methods}</p>
                              </div>
                              <div className="bg-red-950/20 border border-red-900/25 p-3 rounded">
                                <span className="text-[10px] font-display text-red-400/80 uppercase block mb-0.5">⚠️ Уязвимости</span>
                                <p className="text-xs text-red-200/80 leading-snug">{fd.weaknesses}</p>
                              </div>
                              <div className="bg-purple-950/20 border border-purple-900/25 p-3 rounded">
                                <span className="text-[10px] font-display text-purple-300 uppercase block mb-0.5">★ Спецприем Фракции</span>
                                <p className="text-xs text-purple-200/90 leading-snug">{fd.special}</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Subordinates & Cohorts block */}
                        {fd.subordinates && fd.subordinates.length > 0 && (
                          <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                            <h3 className="font-display text-[13px] text-gold tracking-widest uppercase border-b border-gold/10 pb-3 mb-4">
                              Доступные Слуги Ордена и Агенты
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              {fd.subordinates.map((sub, sIdx) => (
                                <div key={sIdx} className="bg-black/35 border border-gold/10 rounded p-4 flex flex-col justify-between">
                                  <div>
                                    <div className="flex justify-between items-start mb-1">
                                      <h4 className="font-display text-xs text-gold font-bold tracking-wider">{sub.name}</h4>
                                      <span className="text-[10px] text-purple-400 border border-purple-500/20 bg-purple-500/5 px-2 py-0.5 rounded-full select-none">{sub.uses}</span>
                                    </div>
                                    <p className="text-[11px] text-parchment-dark/75 font-sans leading-relaxed mb-3">{sub.func}</p>
                                  </div>
                                  <div className="space-y-1 mt-2 border-t border-gold/5 pt-2">
                                    <div className="text-[11px] text-green-400 font-medium">✔ Превосходство: {sub.plus}</div>
                                    <div className="text-[11px] text-wrap text-red-400">− Опасность: {sub.minus}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Special Abilities */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-sm space-y-4">
                            <h3 className="font-display text-[13px] text-gold tracking-widest uppercase border-b border-gold/10 pb-2">
                              Особые Придворные Способности
                            </h3>
                            <div className="space-y-3">
                              {fd.abilities.map((ab, abIdx) => (
                                <div key={abIdx} className="bg-black/25 border-l-2 border-gold p-3 rounded">
                                  <div className="font-display text-xs text-gold tracking-wider mb-0.5 uppercase">
                                    ◆ {ab.name}
                                  </div>
                                  <p className="text-xs text-parchment-dark/90 leading-snug">{ab.desc}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Relations with council */}
                          <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-sm space-y-4">
                            <h3 className="font-display text-[13px] text-gold tracking-widest uppercase border-b border-gold/10 pb-2">
                              Мнение Бояр друг о друге
                            </h3>
                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                              {(() => {
                                const myState = gameState.players[me.faction];
                                const activeRelations = myState?.relations || fd.relations;
                                return (Object.entries(activeRelations) as [string, { status: string; action: string }][]).map(([fid, data]) => {
                                  const relF = FACTIONS[fid];
                                  if (!relF) return null;

                                  const isAlly = data.status.toLowerCase().includes("союз") || data.status.toLowerCase().includes("партнёр") || data.status.toLowerCase().includes("уважение");
                                  const isFoe = data.status.toLowerCase().includes("враг") || data.status.toLowerCase().includes("ненависть") || data.status.toLowerCase().includes("угроза") || data.status.toLowerCase().includes("смерть");
                                  const statusColor = isAlly ? "text-green-400" : isFoe ? "text-red-400" : "text-amber-400";

                                  const isEditing = editingRelationFid === fid;

                                  return (
                                    <div key={fid} className="p-2.5 bg-black/15 rounded border border-gold/5 text-xs font-sans">
                                      {isEditing ? (
                                        <div className="space-y-2.5">
                                          <div className="flex items-center gap-1.5 font-display text-gold-light pb-1 border-b border-gold/5">
                                            <span>{relF.emoji}</span>
                                            <span className="truncate">{relF.name}</span>
                                          </div>
                                          <div>
                                            <label className="text-[9px] font-display text-gold uppercase tracking-wider block mb-1">
                                              Статус отношений:
                                            </label>
                                            <input
                                              type="text"
                                              value={relationStatus}
                                              onChange={(e) => setRelationStatus(e.target.value)}
                                              className="w-full bg-black border border-gold/15 rounded px-2 py-1 text-xs text-parchment focus:outline-none focus:border-gold/30"
                                              placeholder="союз, враг, нейтралитет"
                                            />
                                          </div>
                                          <div>
                                            <label className="text-[9px] font-display text-gold uppercase tracking-wider block mb-1">
                                              Тайное намерение / План:
                                            </label>
                                            <input
                                              type="text"
                                              value={relationAction}
                                              onChange={(e) => setRelationAction(e.target.value)}
                                              className="w-full bg-black border border-gold/15 rounded px-2 py-1 text-xs text-parchment focus:outline-none focus:border-gold/30"
                                              placeholder="Планируете объявить вне закона..."
                                            />
                                          </div>
                                          <div className="flex gap-1.5 pt-1">
                                            <button
                                              onClick={() => saveRelationChanges(fid)}
                                              className="bg-gold-dark hover:bg-gold hover:text-ink text-gold-light text-[10px] font-display py-1 px-3 border border-gold rounded cursor-pointer uppercase font-bold"
                                            >
                                              Сохранить
                                            </button>
                                            <button
                                              onClick={() => setEditingRelationFid(null)}
                                              className="bg-black/45 border border-gold/15 hover:border-gold text-parchment font-display text-[10px] py-1 px-3 rounded cursor-pointer uppercase font-bold"
                                            >
                                              Отмена
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="flex flex-col gap-1.5">
                                          <div className="flex justify-between items-center gap-2">
                                            <div className="flex items-center gap-1.5 font-display text-gold-light">
                                              <span>{relF.emoji}</span>
                                              <span className="truncate">{relF.name}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                              <span className={`italic font-semibold ${statusColor}`}>
                                                {data.status}
                                              </span>
                                              <button
                                                onClick={() => {
                                                  setEditingRelationFid(fid);
                                                  setRelationStatus(data.status);
                                                  setRelationAction(data.action);
                                                }}
                                                className="text-gold hover:text-gold-light text-[9px] border border-gold/10 hover:border-gold/30 bg-gold/5 px-1 rounded cursor-pointer leading-tight py-0.5 duration-100 uppercase font-mono"
                                              >
                                                ✎
                                              </button>
                                            </div>
                                          </div>
                                          <p className="text-[11px] text-parchment-dark/50 leading-tight">
                                            Намерение: {data.action}
                                          </p>
                                        </div>
                                      )}
                                    </div>
                                  );
                                });
                              })()}
                            </div>
                          </div>
                        </div>

                        {/* Secret Directive block */}
                        {fd.directive && (
                          <div className="border border-red-900/50 bg-gradient-to-br from-[#1E0909] to-[#0A0505] rounded-lg p-5 shadow-lg shadow-black/35 relative overflow-hidden">
                            <div className="absolute right-4 top-4 text-red-800 opacity-10 select-none">
                              <Lock className="w-24 h-24 stroke-[1]" />
                            </div>

                            <div className="relative z-10 space-y-4">
                              <div className="flex items-center justify-between border-b border-red-900/30 pb-2">
                                <div className="flex items-center gap-1.5">
                                  <Lock className="w-4 h-4 text-red-500" />
                                  <h3 className="font-display text-xs text-red-400 tracking-[0.25em] font-extrabold uppercase">
                                    Тайная Инквизиторская Директива
                                  </h3>
                                </div>
                                <span className="text-[9px] text-red-500/60 font-mono italic select-none">
                                  Отправитель: {fd.directive.from}
                                </span>
                              </div>

                              <div className="space-y-1">
                                <strong className="text-[10px] font-display text-red-400 tracking-wider block uppercase">Истинная цель месяца</strong>
                                <p className="text-sm text-parchment-darker leading-relaxed leading-medium">{fd.directive.goals}</p>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                <div className="space-y-1">
                                  <strong className="text-[10px] font-display text-red-400 tracking-wider block uppercase">Цена успеха</strong>
                                  <p className="text-xs text-parchment-darker/80 leading-relaxed">{fd.directive.price}</p>
                                </div>

                                {fd.directive.warning && (
                                  <div className="space-y-1 bg-black/30 border border-red-900/30 p-2.5 rounded">
                                    <strong className="text-[10px] font-display text-red-400 tracking-wider block uppercase">⚠️ Опасность срыва</strong>
                                    <p className="text-xs text-red-300/80 leading-relaxed font-sans">{fd.directive.warning}</p>
                                  </div>
                                )}
                              </div>

                              <div className="bg-red-950/40 p-4 border-l-2 border-red-700 rounded-r shadow-inner mt-4 italic font-display text-sm tracking-wide text-red-200 leading-normal">
                                {fd.directive.quote}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Achievements Grid Block */}
                        <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                          <div className="flex items-center justify-between border-b border-gold/10 pb-3 mb-4">
                            <div className="flex items-center gap-2">
                              <Trophy className="w-5 h-5 text-gold animate-pulse" />
                              <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                                Свиток Достижений Лорда
                              </h3>
                            </div>
                            <span className="text-xs font-mono font-bold text-gold bg-gold/10 px-2.5 py-0.5 rounded border border-gold/20">
                              Открыто: {unlockedAchievements.length} / {ACHIEVEMENTS.length}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            {ACHIEVEMENTS.map((ach) => {
                              const isUnlocked = unlockedAchievements.includes(ach.id);
                              return (
                                <div
                                  key={ach.id}
                                  className={`p-4 rounded-lg relative overflow-hidden border transition-all duration-300 ${
                                    isUnlocked
                                      ? "bg-[#1E160D] border-gold/30 shadow-lg shadow-gold/5 hover:border-gold/60"
                                      : "bg-black/40 border-gold/5 opacity-60 text-parchment/60"
                                  }`}
                                >
                                  {isUnlocked && (
                                    <div className="absolute top-0 right-0 w-16 h-16 pointer-events-none overflow-hidden">
                                      <div className="absolute top-[8px] right-[-24px] rotate-45 bg-gradient-to-r from-amber-500 to-yellow-500 text-ink text-[8px] font-bold py-0.5 w-[80px] text-center uppercase tracking-widest leading-none shadow">
                                        Слава!
                                      </div>
                                    </div>
                                  )}

                                  <div className="flex items-start gap-3">
                                    <span className={`text-2xl mt-0.5 select-none ${isUnlocked ? "brightness-110 drop-shadow-md" : "grayscale opacity-50"}`}>
                                      {ach.emoji}
                                    </span>
                                    <div className="space-y-1">
                                      <h4 className={`font-display text-xs font-bold leading-tight tracking-wide ${isUnlocked ? "text-gold-light" : "text-parchment-dark/60"}`}>
                                        {ach.title}
                                      </h4>
                                      <p className="text-[11px] leading-snug text-parchment-dark/75 font-sans">
                                        {ach.desc}
                                      </p>
                                      <div className={`text-[10px] italic pt-1 border-t border-gold/5 mt-1.5 flex items-center gap-1 leading-none font-sans ${isUnlocked ? "text-gold-light/45" : "text-parchment-dark/35"}`}>
                                        {!isUnlocked && <Lock className="w-3.5 h-3.5 text-gold-light/20 flex-shrink-0" />}
                                        {isUnlocked ? "✔ Достигнуто" : `Требование: ${ach.hint}`}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })()
                )}
              </>
            )}

            {/* ───── TAB: LETTERS ───── */}
            {activeTab === "letters" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Mail compose form card */}
                <div className="lg:col-span-1 bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                  <div className="flex items-center gap-2 border-b border-gold/10 pb-3 mb-4">
                    <Send className="w-4 h-4 text-gold" />
                    <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                      Написать депешу
                    </h3>
                  </div>

                  <form onSubmit={handleSendLetter} className="space-y-4">
                    <div>
                      <label className="block text-gold-light/75 text-[11px] uppercase tracking-wider mb-1.5 font-display">
                        Кому направить волю
                      </label>
                      <select
                        id="mail-to-select"
                        value={letterTo}
                        onChange={(e) => setLetterTo(e.target.value)}
                        className="w-full bg-[#100B05] border border-gold/20 rounded px-2.5 py-1.5 text-xs text-parchment focus:outline-none focus:border-gold cursor-pointer"
                      >
                        <option value="">— Получатель —</option>
                        {Object.entries(FACTIONS).map(([key, f]) => {
                          if (key === me.faction) return null;
                          return (
                            <option key={key} value={key} className="bg-[#1A1208] text-parchment">
                              {f.emoji} {f.name}
                            </option>
                          );
                        })}
                        {me.faction !== "master" && (
                          <option value="master" className="bg-[#1A1208] text-red-400">
                            🎲 Лорд Мастер (GM)
                          </option>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-gold-light/75 text-[11px] uppercase tracking-wider mb-1.5 font-display">
                        Уровень Секретности
                      </label>
                      <select
                        id="mail-secret-select"
                        value={letterSecret ? "yes" : "no"}
                        onChange={(e) => setLetterSecret(e.target.value === "yes")}
                        className="w-full bg-[#100B05] border border-gold/20 rounded px-2.5 py-1.5 text-xs text-parchment focus:outline-none focus:border-gold cursor-pointer"
                      >
                        <option value="no" className="bg-[#1A1208]">Обычное Боярское письмо (Всеобщее)</option>
                        <option value="yes" className="bg-[#1A1208]">🔒 Тайная Корреспонденция (Только адресат)</option>
                      </select>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="block text-gold-light/75 text-[11px] uppercase tracking-wider font-display">
                          Текст послания
                        </label>
                        <div className="flex gap-1.5">
                          {letterText.trim().length > 0 && (
                            <button
                              id="mail-laws-check-btn-ai"
                              type="button"
                              onClick={checkLetterLaws}
                              disabled={isCheckingLaws}
                              className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 px-2.5 py-0.5 rounded border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/15 transition cursor-pointer disabled:opacity-50"
                            >
                              {isCheckingLaws ? (
                                <>
                                  <span className="animate-pulse">⏳</span> Сверка...
                                </>
                              ) : (
                                <>
                                  <span>⚖️</span> Проверить у юристов
                                </>
                              )}
                            </button>
                          )}
                          {letterText.trim().length > 0 && (
                            <button
                              id="mail-beautify-btn-ai"
                              type="button"
                              onClick={handleBeautifyLetter}
                              disabled={isBeautifying}
                              className="text-[10px] text-gold hover:text-gold-light flex items-center gap-1 px-2 py-0.5 rounded border border-gold/20 bg-gold/5 hover:bg-gold/15 transition cursor-pointer disabled:opacity-50"
                            >
                              {isBeautifying ? (
                                <>
                                  <span className="animate-pulse">🔮</span> Писарь строчит...
                                </>
                              ) : (
                                <>
                                  <span>🔮</span> Писарь: Облагородить слог
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                      <textarea
                        id="mail-content-area"
                        placeholder="Чернила впитают слова... Убеждайте, торгуйтесь, отдавайте приказы подданным..."
                        value={letterText}
                        onChange={(e) => setLetterText(e.target.value)}
                        rows={6}
                        className="w-full bg-[#100B05] border border-gold/20 rounded p-2.5 text-sm text-parchment placeholder-parchment/30 focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition resize-y leading-relaxed"
                      />
                      {lawsCheckResult && (
                        <div className={`mt-2 p-3 rounded border text-[11px] font-sans leading-relaxed text-left ${
                          lawsCheckResult.violated 
                            ? "bg-red-950/40 border-red-900/40 text-red-300"
                            : "bg-emerald-950/40 border-emerald-900/40 text-emerald-300"
                        }`}>
                          <div className="flex justify-between items-start mb-1 text-left">
                            <span className="font-bold uppercase tracking-wider text-[10px]">
                              {lawsCheckResult.violated ? "⚠️ Обнаружено нарушение!" : "✅ Одобрено юристами"}
                            </span>
                            <button 
                              type="button" 
                              onClick={() => setLawsCheckResult(null)}
                              className="text-white/40 hover:text-white"
                            >
                              ✕
                            </button>
                          </div>
                          {lawsCheckResult.violated ? (
                            <>
                              <p className="font-semibold text-gold mb-0.5 text-left">Нарушен: {lawsCheckResult.lawName}</p>
                              <p className="text-white/80 text-left">{lawsCheckResult.explanation}</p>
                              <p className="mt-1 font-semibold text-red-400 text-left text-[10px]">Наказание при огласке: {lawsCheckResult.punishmentText}</p>
                            </>
                          ) : (
                            <p className="text-emerald-400 text-left text-[10px]">Наши судебные инспекторы подтверждают: Ваше письмо полностью законно перед 5 королевскими статутами.</p>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-gold-dark/45 hover:bg-gold border border-gold/30 hover:text-ink hover:border-gold text-gold-light duration-200 py-2 rounded text-xs font-display tracking-widest uppercase cursor-pointer"
                    >
                      Запечатать Сургучом ✉
                    </button>
                  </form>
                </div>

                {/* Inbox display panel */}
                <div className="lg:col-span-2 bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                  <div className="flex items-center justify-between border-b border-gold/10 pb-3 mb-4">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4.5 h-4.5 text-gold" />
                      <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                        Входящие Хроники Совета
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                    {(() => {
                      const visibleLetters = gameState.letters.filter((l) => {
                        // Master can read everything that is not a secret letter between players?
                        // Actually, Master can read all official letters and letters sent to GM.
                        // Let's allow GM to read everything to guide the game! 
                        if (isMaster) return true;
                        
                        // Players read letters that:
                        return (
                          l.to === me.faction || // addressed directly to them
                          l.official ||          // are official GM announcements
                          l.published ||         // have been fully published/declassified
                          l.from === me.faction  // were sent by them
                        );
                      }).sort((a, b) => b.timestamp - a.timestamp);

                      if (visibleLetters.length === 0) {
                        return (
                          <div className="flex flex-col items-center justify-center py-16 text-center text-gold-light/30">
                            <Mail className="w-10 h-10 stroke-[1.2] mb-2" />
                            <span className="font-display text-xs tracking-wider uppercase">Входящие почтовые сундуки пусты</span>
                            <span className="text-[10px] italic leading-tight">Ваш гонец не приносил депеш в этом раунде.</span>
                          </div>
                        );
                      }

                      return visibleLetters.map((letter) => {
                        const isUnread = !letter.read && letter.to === me.faction;
                        const isSentByMe = letter.from === me?.faction;
                        
                        return (
                          <div
                            key={letter.id}
                            onClick={() => {
                              setActiveModalLetter(letter);
                              markLetterAsRead(letter);
                            }}
                            className={`p-3.5 rounded border transition duration-150 cursor-pointer text-left hover:bg-gold-light/5 relative ${
                              isUnread
                                ? "bg-amber-950/15 border-gold/50"
                                : "bg-black/30 border-gold/10"
                            }`}
                          >
                            <div className="flex justify-between items-start gap-4 mb-1.5">
                              <div className="flex items-center gap-1.5">
                                {isUnread && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-gold absolute top-4 left-2.5 shadow shadow-gold animate-ping" />
                                )}
                                <span className="font-display text-xs font-semibold text-gold-light flex items-center gap-1 pl-1">
                                  {letter.official && <Scroll className="w-3.5 h-3.5 text-yellow-500" />}
                                  {letter.secret && <Lock className="w-3 h-3 text-red-400" />}
                                  {letter.published && <Volume2 className="w-3.5 h-3.5 text-green-400" />}
                                  От: {isSentByMe ? "Вас" : letter.fromName}
                                </span>
                              </div>
                              <span className="text-[10px] text-gold-light/40 font-mono font-medium">
                                {new Date(letter.timestamp).toLocaleTimeString("ru", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>

                            <p className="text-sm text-parchment-dark/75 truncate pl-1">
                              {letter.text}
                            </p>
                            
                            <div className="mt-1 flex items-center gap-2 pl-1 select-none">
                              <span className="text-[9px] font-display uppercase tracking-widest text-parchment/40">
                                Получатель: {isSentByMe ? letter.toName : "Вы"}
                              </span>
                              {letter.secret && (
                                <span className="text-[9px] bg-red-950/40 border border-red-900/30 text-red-400 font-mono px-1 pb-0.5 rounded uppercase select-none scale-90">
                                  ТАЙНОЕ
                                </span>
                              )}
                              {letter.published && (
                                <span className="text-[9px] bg-green-950/40 border border-green-900/30 text-green-400 font-mono px-1 pb-0.5 rounded uppercase select-none scale-90">
                                  ОПУБЛИКОВАНО
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* ───── TAB: COUNCIL CO-OP ───── */}
            {activeTab === "council" && (
              <div className="space-y-6">
                {/* Visual grid proposals active */}
                <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                  <div className="flex items-center gap-2 border-b border-gold/10 pb-3 mb-4">
                    <Scroll className="w-4.5 h-4.5 text-gold" />
                    <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                      Активные Голосования в Палате
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {gameState.proposals.filter((p) => !p.closed).map((prop) => {
                      const votesObj = prop.votes || {};
                      const totalVotes = Object.keys(votesObj).length;
                      const forVotes = Object.values(votesObj).filter(Boolean).length;
                      const againstVotes = totalVotes - forVotes;
                      const hasVoted = gameState.players[me.faction]?.votedProposals?.includes(prop.id);
                      
                      const forPct = totalVotes > 0 ? (forVotes / totalVotes) * 100 : 50;

                      return (
                        <div key={prop.id} className="bg-black/30 border border-gold/10 p-4 rounded-lg flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-display text-sm text-gold-light font-bold">
                                {prop.title}
                              </h4>
                              <span className="text-[9px] font-mono border border-gold/10 bg-[#140E07] px-2 py-0.5 rounded text-gold-light/50 select-none">
                                ПОДВИЖНЫЙ
                              </span>
                            </div>
                            <p className="text-xs text-parchment-dark/75 leading-relaxed mb-4">
                              {prop.desc}
                            </p>
                          </div>

                          <div className="border-t border-gold/5 pt-3 space-y-3">
                            {/* Vote status meter */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px] font-medium leading-none">
                                <span className="text-green-400 font-bold font-display">✔ ЗА: {forVotes}</span>
                                <span className="text-red-400 font-bold font-display">✘ ПРОТИВ: {againstVotes}</span>
                              </div>
                              <div className="h-1.5 w-full bg-[#100B05]/95 rounded-full overflow-hidden flex p-0.5 border border-gold/5">
                                <div
                                  className="h-full bg-green-700/80 rounded-l transition-all duration-300"
                                  style={{ width: `${forPct}%` }}
                                />
                                <div
                                  className="h-full bg-red-800/80 rounded-r transition-all duration-300"
                                  style={{ width: `${100 - forPct}%` }}
                                />
                              </div>
                            </div>

                            {/* Cast Vote buttons */}
                            {me.faction !== "master" && (
                              <div className="flex gap-2">
                                {hasVoted ? (
                                  <div className="w-full text-center text-xs text-gold-light/40 border border-gold/5 bg-black/10 py-1 rounded font-display italic">
                                    ✓ Ваш голос учтён судом
                                  </div>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => castVote(prop.id, true)}
                                      className="flex-1 bg-green-950/15 border border-green-900/30 hover:border-green-500 hover:bg-green-950/60 text-green-400 text-xs py-1.5 rounded font-display uppercase font-semibold cursor-pointer tracking-wider duration-150"
                                    >
                                      За ✔
                                    </button>
                                    <button
                                      onClick={() => castVote(prop.id, false)}
                                      className="flex-1 bg-red-950/15 border border-red-900/30 hover:border-red-500 hover:bg-red-950/60 text-red-light text-xs py-1.5 rounded font-display uppercase font-semibold cursor-pointer tracking-wider duration-150"
                                    >
                                      Против ✘
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {gameState.proposals.filter((p) => !p.closed).length === 0 && (
                      <p className="text-xs text-parchment-dark/30 italic text-center py-10 md:col-span-2">
                        В палатах Совета отсутствуют законопроекты на голосовании.
                      </p>
                    )}
                  </div>
                </div>

                {/* Active Council Members (Roster) */}
                <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                  <div className="flex items-center gap-2 border-b border-gold/10 pb-3 mb-4">
                    <Users className="w-4.5 h-4.5 text-gold" />
                    <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                      Список заговорщиков (Действующие Бояре)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    {(Object.entries(gameState.players) as [string, PlayerState][]).map(([factionKey, player]) => {
                      const f = FACTIONS[factionKey];
                      if (!f) return null;
                      return (
                        <div key={factionKey} className="bg-black/30 border border-gold/10 p-3.5 rounded-lg flex flex-col justify-between hover:border-gold/30 transition duration-150">
                          <div className="flex items-center gap-2.5 mb-2 pb-2 border-b border-gold/5 text-xs">
                            {player.avatarUrl ? (
                              <div className="w-8 h-8 rounded-full border bg-gold-dark/10 flex items-center justify-center overflow-hidden flex-shrink-0" style={{ borderColor: f.color }}>
                                <img
                                  src={player.avatarUrl}
                                  alt={player.name}
                                  className="w-full h-full object-cover"
                                  style={{ imageRendering: "pixelated" }}
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            ) : (
                              <span className="text-2xl" style={{ textShadow: `0 0 10px ${f.color}50` }}>{f.emoji}</span>
                            )}
                            <div className="min-w-0 flex-1">
                              <h4 className="font-display text-xs text-gold-light font-bold truncate">{player.name}</h4>
                              <span className="text-[10px] text-parchment/40 uppercase tracking-widest block truncate leading-none">{f.name}</span>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-display">
                            <div className="bg-[#0C0804] border border-gold/5 p-1 rounded">
                              <span className="text-[#D4AF37] block font-semibold">{player.gold}</span>
                              <span className="text-[8px] text-parchment/35 uppercase">Золото</span>
                            </div>
                            <div className="bg-[#0C0804] border border-gold/5 p-1 rounded">
                              <span className="text-purple-300 block font-semibold">{player.influence}</span>
                              <span className="text-[8px] text-parchment/35 uppercase">Влияние</span>
                            </div>
                            <div className="bg-[#0C0804] border border-gold/5 p-1 rounded">
                              <span className="text-blue-300 block font-semibold">{player.reputation}</span>
                              <span className="text-[8px] text-parchment/35 uppercase">Реноме</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {Object.keys(gameState.players).length === 0 && (
                      <p className="text-xs text-parchment-dark/30 italic text-center py-6 col-span-full">
                        Другие вельможи еще не прибыли во дворец.
                      </p>
                    )}
                  </div>
                </div>

                {/* Event log history ticker */}
                <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                  <div className="flex items-center gap-2 border-b border-gold/10 pb-3 mb-4">
                    <Volume2 className="w-4.5 h-4.5 text-gold" />
                    <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                      Архив событий королевства
                    </h3>
                  </div>

                  <div className="bg-[#0C0804] border border-gold/5 rounded p-4 max-h-[300px] overflow-y-auto font-mono text-[11px] sm:text-xs text-gold-light/80 space-y-2 leading-relaxed select-text">
                    {gameState.eventLog.map((log, lIdx) => (
                      <div key={lIdx} className="hover:bg-gold-light/5 py-0.5 rounded transition duration-100 px-1 border-b border-gold/5">
                        {log}
                      </div>
                    ))}
                    {gameState.eventLog.length === 0 && (
                      <p className="text-xs text-parchment-dark/40 italic text-center py-6">
                        История Совета пока пуста. Поступки игроков наполнят пергамент.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ───── TAB: SECRETS ───── */}
            {activeTab === "secrets" && (
              <div className="space-y-6">
                <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                  <div className="flex justify-between items-center border-b border-gold/10 pb-3 mb-4 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4.5 h-4.5 text-gold" />
                      <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                        Каталог Тайных Диверсий
                      </h3>
                    </div>

                    {!isMaster && (
                      (() => {
                        const pd = gameState.players[me.faction];
                        const left = pd ? pd.actionsLeft : 0;
                        return (
                          <span className="px-3 py-1 bg-purple-950/30 border border-purple-500/20 text-purple-300 font-display text-xs rounded shadow">
                            🛡 Доступных действий: <strong className="text-gold font-mono">{left}</strong> / 3
                          </span>
                        );
                      })()
                    )}
                  </div>

                  {/* Character helper tip */}
                  {!isMaster && (
                    <div className="bg-purple-950/10 border-l-2 border-purple-500 p-3 rounded-r text-xs text-purple-300/95 leading-relaxed italic mb-4 font-sans select-none">
                      <strong>Сводка Гильдии Безликих:</strong>{" "}
                      {me.faction === "ierarch" && "Ваши действия наиболее эффективны, когда обвиняют врагов в ереси и уничтожают науку."}
                      {me.faction === "keeper" && "Законы крепки силой. Проводите расследования, блокируйте чужие заговоры и обыскивайте врагов."}
                      {me.faction === "seneschal" && "Манипулируйте деньгами. Подкупайте шпионов, пускайте золото в торговые гавани контрабандой."}
                      {me.faction === "marshal" && "Солдат сапог тверд. Перехват писем и охрана резиденций легионом парализует заговорщиков."}
                      {me.faction === "wisest" && "Ваша сила в расчетах. Загадки, пророчества и некромеханические анимусы путают следы врагов."}
                      {me.faction === "shadow" && "Вы — Маска Завесы. Следите за всеми, подменяйте чужие письма или шантажируйте компроматом."}
                      {me.faction === "people" && "Толпа — ваше оружие. Создавайте забастовки, поднимайте городские бунты и разгоняйте митинги."}
                      {me.faction === "ambassador" && "Империя плетет паутину. Заручайтесь займами, расширяйте дипломатические сети Маррен'Тал."}
                    </div>
                  )}

                  {!isMaster && gameState.players[me.faction]?.actionsLeft === 0 ? (
                    <div className="text-center py-16 bg-black/25 rounded border border-gold/5 max-w-md mx-auto space-y-2">
                      <Shield className="w-10 h-10 text-gold-light/20 mx-auto" />
                      <h4 className="font-display text-xs text-gold-light/40 tracking-wider uppercase">Лимиты интриг исчерпаны</h4>
                      <p className="text-[11px] text-parchment-dark/40 max-w-xs mx-auto italic">
                        Вы исчерпали личные действия на этот месяц. Мастер обновит лимит при продвижении на следующий месяц.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {SECRET_ACTIONS.map((sa) => (
                        <div
                          key={sa.id}
                          onClick={() => {
                            if (isMaster) {
                              addToast("Мастер не разбрасывается заговорами, управляйте ими в КП.", "info");
                              return;
                            }
                            setDraftSecretActionType(sa);
                          }}
                          className="bg-black/30 border border-gold/10 hover:border-gold/40 p-4 rounded-lg text-left cursor-pointer transition hover:-translate-y-0.5 duration-200 shadow-sm flex flex-col justify-between"
                        >
                          <div>
                            <div className="text-2xl mb-1 flex items-center gap-1.5">
                              <span>{sa.icon}</span>
                              <span className="font-display text-xs text-gold capitalize tracking-widest font-semibold block">{sa.name}</span>
                            </div>
                            <p className="text-[11px] text-parchment-dark/70 font-sans leading-relaxed mb-4">
                              {sa.desc}
                            </p>
                          </div>
                          <span className="text-[10px] text-purple-400 font-mono tracking-wider bg-purple-500/5 px-2 py-0.5 rounded border border-purple-500/10 block w-max select-none">
                            Стоимость: {sa.cost}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ───── TAB: LAWS (СВОД ЗАКОНОВ) ───── */}
            {activeTab === "laws" && (
              <div className="space-y-6">
                {/* Header card with decorative border */}
                <div className="relative bg-[#1A1208]/95 border-2 border-gold/30 rounded-xl p-6 sm:p-8 text-center overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-b from-gold/5 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute top-0 left-0 w-12 h-12 border-t-2 border-l-2 border-gold/25 rounded-tl pointer-events-none" />
                  <div className="absolute top-0 right-0 w-12 h-12 border-t-2 border-r-2 border-gold/25 rounded-tr pointer-events-none" />
                  <div className="absolute bottom-0 left-0 w-12 h-12 border-b-2 border-l-2 border-gold/25 rounded-bl pointer-events-none" />
                  <div className="absolute bottom-0 right-0 w-12 h-12 border-b-2 border-r-2 border-gold/25 rounded-br pointer-events-none" />

                  <div className="max-w-2xl mx-auto space-y-3 relative">
                    <div className="flex justify-center mb-1">
                      <Scroll className="w-10 h-10 text-gold animate-pulse" />
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-gold tracking-widest uppercase leading-tight">
                      Архив Королевской Канцелярии
                    </h2>
                    <p className="text-xs sm:text-sm font-serif italic text-gold-light/75 max-w-lg mx-auto">
                      «Закон — это щит праведных и меч карающий для вероломных. Помни свой долг перед Престолом и храни верность Договору Осколков.»
                    </p>
                  </div>
                </div>

                {/* Sub-tab navigation */}
                <div className="flex flex-wrap gap-2 justify-center border-b border-gold/10 pb-4">
                  {[
                    { id: "academy", name: "🎓 Школа Лордов", desc: "Правила, тактика и основы игры" },
                    { id: "treaty", name: "📜 Договор Осколков", desc: "Запрет на магию войны" },
                    { id: "geopolitics", name: "🗺️ Политическая карта", desc: "Устройство и внешние силы" },
                    { id: "factions", name: "👑 Сферы Влияния", desc: "Карта фракций и законы" },
                    { id: "chronicles", name: "📖 Летопись Времен", desc: "Анналы событий Эрландии" }
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => setLawsSubTab(sub.id as any)}
                      className={`flex-1 min-w-[180px] border px-4 py-2.5 rounded-lg text-left duration-150 transition cursor-pointer select-none ${
                        lawsSubTab === sub.id
                          ? "bg-gold-dark/15 border-gold text-gold"
                          : "bg-black/30 border-gold/10 text-gold-light/60 hover:border-gold/30 hover:text-gold-light"
                      }`}
                    >
                      <div className="font-display text-xs font-bold uppercase tracking-wider">
                        {sub.name}
                      </div>
                      <div className="text-[10px] text-parchment-dark/50 font-sans mt-0.5">
                        {sub.desc}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Sub-tab active views */}
                {lawsSubTab === "academy" && (
                  <div className="space-y-6 animate-fade-in" id="academy-view-root">
                    {/* Welcome card */}
                    <div className="bg-[#1C1309] border border-gold/30 rounded-lg p-6 shadow-xl relative overflow-hidden" id="academy-welcome-card">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 rounded-full blur-2xl pointer-events-none" />
                      <div className="flex flex-col md:flex-row gap-5 items-center">
                        <div className="w-14 h-14 rounded-full bg-gold/15 border-2 border-gold/40 flex items-center justify-center text-3xl flex-shrink-0 animate-bounce-slow">
                          🎓
                        </div>
                        <div className="space-y-1 text-center md:text-left flex-1">
                          <h3 className="font-display text-base font-bold text-gold uppercase tracking-wider">
                            Школа Бояр & Заговорщиков Эрландии
                          </h3>
                          <p className="text-xs text-parchment-light/80 font-sans leading-relaxed">
                            Если вы впервые переступили порог Палаты Совета — этот свиток откроет вам священные писания, правила двора и военные хитрости. Выберите раздел ниже, чтобы вооружиться истинным знанием.
                          </p>
                        </div>
                      </div>

                      {/* Horizontal slider tabs for academy */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-6 border-t border-gold/10 pt-4">
                        {[
                          { id: "basics", icon: Crown, label: "1. Основы" },
                          { id: "loop", icon: Clock, label: "2. Ход игры" },
                          { id: "stats", icon: Coins, label: "3. Ресурсы" },
                          { id: "secrets", icon: Shield, label: "4. Интриги" },
                          { id: "rp", icon: Sparkles, label: "5. Отыгрыш" },
                        ].map((sec) => {
                          const Icon = sec.icon;
                          const isSecActive = academySection === sec.id;
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => setAcademySection(sec.id as any)}
                              className={`py-2 px-3 rounded border text-center font-display text-[11px] uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                                isSecActive
                                  ? "bg-gold text-ink border-gold font-bold shadow-md shadow-gold/10"
                                  : "bg-black/40 border-gold/10 text-gold-light/60 hover:text-gold hover:border-gold/30"
                              }`}
                            >
                              <div className="flex items-center justify-center gap-1.5">
                                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                                <span>{sec.label}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ACADEMY SECTION: BASICS */}
                    {academySection === "basics" && (
                      <div className="space-y-5 animate-fade-in" id="academy-sec-basics">
                        <div className="bg-[#120B05] border border-gold/10 rounded-lg p-5 sm:p-6 space-y-4">
                          <h4 className="font-display text-xs text-gold uppercase tracking-widest flex items-center gap-2 border-b border-gold/10 pb-2">
                            <Crown className="w-4 h-4 text-gold-light" />
                            Главная Суть Совета Эрландии
                          </h4>
                          <p className="text-sm text-parchment-light/90 leading-relaxed font-sans">
                            Вы играете роль одного из **8 великих лидеров (Регентов) Совета**. Каждая фракция уникальна — она обладает собственным именем, возрастом, устоями, особыми заклинаниями и послушными слугами.
                          </p>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            <div className="bg-black/30 border border-gold/10 rounded p-4 space-y-2">
                              <span className="font-display text-xs font-semibold text-gold flex items-center gap-1.5">
                                🛡️ Групповая цель: Выжить
                              </span>
                              <p className="text-xs text-parchment-dark/75 leading-relaxed font-sans">
                                Вверху экрана горят показатели государства: **Казна, Стабильность, Военная Сила, Доверие Народа, Влияние Магии**. Каждый раунд приносит беды (Кризисы). Если хоть один показатель упадет до **0%**, королевство будет разрушено — наступит **Крах престола** и проиграют **все игроки**. Вы обязаны тратить ресурсы на спасение страны!
                              </p>
                            </div>
                            <div className="bg-black/30 border border-purple-900/20 rounded p-4 space-y-2">
                              <span className="font-display text-xs font-semibold text-purple-300 flex items-center gap-1.5">
                                🔮 Личная цель: Тайная Директива
                              </span>
                              <p className="text-xs text-parchment-dark/75 leading-relaxed font-sans">
                                Во вкладке **"Моё досье"** скрыта ваша **Тайная Директива** — секретный приказ от вашего ордена или покровителей. Там написано, какие декреты вы должны заставить принять, кого подставить, или сколько золота накопить. Побеждает тот, кто выполнил свои тайные цели, сумев при этом не угробить само Королевство!
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-[#120B05] border border-gold/10 rounded-lg p-5 sm:p-6 space-y-3">
                          <h4 className="font-display text-xs text-gold uppercase tracking-widest flex items-center gap-2">
                            🎓 Экспресс-Чеклист для Новичка на первом ходу:
                          </h4>
                          <ul className="space-y-2.5 text-xs text-parchment-light/85 font-sans pl-2">
                            <li className="flex items-start gap-2">
                              <span className="text-gold mt-0.5">✦</span>
                              <span>**Прочтите Досье:** Изучите свои личные цели, слабые стороны фракции, подчиненных и заклинания.</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-gold mt-0.5">✦</span>
                              <span>**Изучите Свод Законов:** Посмотрите, какие законы («Договор Осколков») действуют в Базе. За военную магию вас могут арестовать!</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-gold mt-0.5">✦</span>
                              <span>**Напишите Тайное Письмо:** Свяжитесь в тайной переписке с лордами, которые кажутся вам потенциальными союзниками.</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-gold mt-0.5">✦</span>
                              <span>**Проведите Разведку:** Потратьте Очки Действий (ОД) на сбор тайн о других Регентах, чтобы знать, какие у них цели.</span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* ACADEMY SECTION: LOOP */}
                    {academySection === "loop" && (
                      <div className="space-y-4 animate-fade-in" id="academy-sec-loop">
                        <div className="bg-[#120B05] border border-gold/10 rounded-lg p-5 sm:p-6 space-y-4">
                          <h4 className="font-display text-xs text-gold uppercase tracking-widest flex items-center gap-2 border-b border-gold/10 pb-2">
                            <Clock className="w-4 h-4 text-gold-light" />
                            Ротационный цикл месяца (фазы раунда)
                          </h4>
                          <p className="text-xs text-parchment-dark/80 font-sans leading-relaxed">
                            Один Месяц на Совете символизирует полный игровой ход, состоящий из строго идущих фаз:
                          </p>

                          <div className="space-y-3 pt-2">
                            {[
                              { num: "I", phase: "Кризис месяца (Теория бед)", desc: "ИИ-Сюжетный Ведущий объявляет новую катастрофу (порча посевов, бунт на границе, появление чудовищ). Это вредит показателям страны. Игроки читают завязку." },
                              { num: "II", phase: "Дебаты в Палате (Заседание)", desc: "Все игроки открывают общий чат Совета. Обсуждают беду, спорят, выкатывают Декреты на голосование, обвиняют друг друга в бедах и защищают показатели королевства." },
                              { num: "III", phase: "Тайные депеши и Продвижение законов (Письма)", desc: "И лорды погружаются в перегородки. Вы тайно строчите письма другим фракциям. Вы голосуете своим Влиянием «За» или «Против» выдвинутых декретов. Здесь же проводятся тайные заговоры за Очки Действий." },
                              { num: "IV", phase: "Разгул Эпаты (Свободное время)", desc: "Рынки и таверны кипят. Игроки шлют слухи, шантажируют, показывают добытый компромат. Можно сливать секретную информацию широкой публике во вред оппонентам." },
                              { num: "V", phase: "Финал и Вычисление Судеб (Итоги)", desc: "ИИ Мастер собирает результаты всех заговоров, распределяет голоса, просчитывает изменения ресурсов, обновляет Свод Законов и публикует Летопись Месяца. Начинается новый сезон!" },
                            ].map((s, idx) => (
                              <div key={idx} className="bg-black/20 border border-gold/5 rounded p-3.5 flex gap-4 text-left">
                                <span className="font-display text-lg font-bold text-gold/50">{s.num}</span>
                                <div className="space-y-1">
                                  <span className="font-display text-xs font-semibold text-gold-light block">{s.phase}</span>
                                  <p className="text-[11px] text-parchment-dark/70 font-sans leading-relaxed">{s.desc}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ACADEMY SECTION: STATS */}
                    {academySection === "stats" && (
                      <div className="space-y-5 animate-fade-in" id="academy-sec-stats">
                        <div className="bg-[#120B05] border border-gold/10 rounded-lg p-5 sm:p-6 space-y-4">
                          <h4 className="font-display text-xs text-gold uppercase tracking-widest flex items-center gap-2 border-b border-gold/10 pb-2">
                            <Coins className="w-4 h-4 text-gold-light" />
                            Ресурсы Лордов: Капитал Интриги
                          </h4>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-black/30 border border-emerald-950/40 rounded p-4 space-y-1.5">
                              <span className="font-display text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                                💰 Золото (Капитал)
                              </span>
                              <p className="text-[11px] text-parchment-dark/75 leading-relaxed font-sans">
                                Ваша монета. Тратится на заговоры, подкуп других бояр, наемников и запуск анонимных слухов. Без золота вы будете бессильны перед заговорами. Накапливается за счет фракционных сборов.
                              </p>
                            </div>

                            <div className="bg-black/30 border border-blue-900/30 rounded p-4 space-y-1.5">
                              <span className="font-display text-xs font-semibold text-blue-300 flex items-center gap-1.5">
                                🏵️ Влияние (Политический Вес)
                              </span>
                              <p className="text-[11px] text-parchment-dark/75 leading-relaxed font-sans">
                                Сила голоса. Нужна для продвижения или срыва декретов (законов) в Совете и проведения официальных процессов. Влияние — это ваш меч в Палате. Сгорает при использовании на голосовании и возвращается.
                              </p>
                            </div>

                            <div className="bg-black/30 border border-yellow-900/30 rounded p-4 space-y-1.5">
                              <span className="font-display text-xs font-semibold text-yellow-500 flex items-center gap-1.5">
                                ⭐ Репутация (Авторитет)
                              </span>
                              <p className="text-[11px] text-parchment-dark/75 leading-relaxed font-sans">
                                Отношение публики и верхов. Высокая репутация дает вес и льготы, снижает штрафы Инквизиции. При падении до нуля вы теряете право голоса на Совете, а Инквизиция открывает на вас охоту.
                              </p>
                            </div>

                            <div className="bg-black/30 border border-red-900/30 rounded p-4 space-y-1.5">
                              <span className="font-display text-xs font-semibold text-red-300 flex items-center gap-1.5">
                                ⚡ Очки Действий (ОД)
                              </span>
                              <p className="text-[11px] text-parchment-dark/75 leading-relaxed font-sans">
                                Сила мысли. Вы получаете определенное ОД каждый месяц. Тратится на проведение тайных интриг: шпионаж, диверсии, шантаж, похищения. Все неиспользованные ОД сгорают в конце месяца.
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-[#120B05] border border-gold/10 rounded-lg p-5 sm:p-6 space-y-3">
                          <h4 className="font-display text-xs text-gold uppercase tracking-widest flex items-center gap-2">
                            🏰 5 Священных Столпов Королевства:
                          </h4>
                          <p className="text-xs text-parchment-dark/75 leading-relaxed font-sans">
                            Эти показатели общие для всей сессии. Вы обязаны следить за ними в Летописи Обзора:
                          </p>
                          <div className="space-y-2 pt-2">
                            {[
                              { label: "💰 Казна Королевства", desc: "При её банкротстве наступает бунт наемников. Пополняется налогами." },
                              { label: "🤝 Стабильность Государства", desc: "При 0% страна тонет в тотальной анархии и гражданской войне." },
                              { label: "🛡️ Сила Армии", desc: "Обороноспособность. Падение в нуль открывает ворота Северной Империи." },
                              { label: "✊ Народное Доверие", desc: "Умиротворенность черни. При низах народ громит склады лордов." },
                              { label: "🔮 Влияние Магии", desc: "Сила тайных чар. Высокая магия злит Церковь, но облегчает алхимию." },
                            ].map((p, idx) => (
                              <div key={idx} className="flex justify-between items-center text-xs bg-black/30 border border-gold/5 p-2 rounded">
                                <span className="font-display font-semibold text-gold-light">{p.label}</span>
                                <span className="text-parchment-dark font-sans text-right max-w-[280px] text-[11px]">{p.desc}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ACADEMY SECTION: SECRETS */}
                    {academySection === "secrets" && (
                      <div className="space-y-4 animate-fade-in" id="academy-sec-secrets">
                        <div className="bg-[#120B05] border border-gold/10 rounded-lg p-5 sm:p-6 space-y-4">
                          <h4 className="font-display text-xs text-gold uppercase tracking-widest flex items-center gap-2 border-b border-gold/10 pb-2">
                            <Shield className="w-4 h-4 text-gold-light" />
                            Тайные Искусства Интриги и Саботажа
                          </h4>
                          <p className="text-xs text-parchment-dark/80 font-sans leading-relaxed">
                            Используйте вкладку **"Тайные действия"**, чтобы сокрушать оппонентов в темноте:
                          </p>

                          <div className="space-y-3 pt-1">
                            <div className="bg-black/30 border border-gold/5 rounded p-3.5 space-y-1.5">
                              <span className="font-display text-xs font-semibold text-gold flex items-center gap-1.5">
                                🔍 Разведка (Шпионаж) — Главное оружие новичка
                              </span>
                              <p className="text-xs text-parchment-dark/70 font-sans leading-relaxed">
                                Не спешите атаковать! Примените Разведку к соседу на 1-м же ходу. Это вскроет его Тайную Директиву, количество золота и репутацию. Зная, чего хочет ваш соперник («Маршал мечтает ввести декрет на союзы с варварами»), вы сможете шантажировать его или сорвать его планы!
                              </p>
                            </div>

                            <div className="bg-black/30 border border-gold/5 rounded p-3.5 space-y-1.5">
                              <span className="font-display text-xs font-semibold text-gold flex items-center gap-1.5">
                                🤝 Заключение тайных Пактов и Распределение Голосов
                              </span>
                              <p className="text-xs text-parchment-dark/70 font-sans leading-relaxed">
                                Вы не протащите декрет в одиночку. Пишите тайные письма, обещайте золото, создавайте альянсы («Проголосуй за мой закон, а я подброшу золото твоему Саботажу во Франции»). Взаимная поддержка на Совете — залог победы.
                              </p>
                            </div>

                            <div className="bg-black/30 border border-gold/5 rounded p-3.5 space-y-1.5">
                              <span className="font-display text-xs font-semibold text-gold flex items-center gap-1.5">
                                🎭 Теневой шантаж и слив Слухов
                              </span>
                              <p className="text-xs text-parchment-dark/70 font-sans leading-relaxed">
                                Запустите анонимный грязный слух на площади во вкладке «Слухи». Если он продержится раунд, цель лишится Репутации и не сможет сполна влиять на Совет. Но будьте бдительны — Судья может устроить расследование на подлинность слуха!
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ACADEMY SECTION: RP */}
                    {academySection === "rp" && (
                      <div className="space-y-4 animate-fade-in" id="academy-sec-rp">
                        <div className="bg-[#120B05] border border-gold/10 rounded-lg p-5 sm:p-6 space-y-4">
                          <h4 className="font-display text-xs text-gold uppercase tracking-widest flex items-center gap-2 border-b border-gold/10 pb-2">
                            <Sparkles className="w-4 h-4 text-gold-light" />
                            Священная Атмосфера и ИИ-Инквизитор
                          </h4>
                          <p className="text-sm text-parchment-light/90 leading-relaxed font-sans">
                            «Осколки Трона» — это глубокая словесно-ролевая игра. Мы тщательно храним дух средневековья.
                          </p>

                          <div className="space-y-3 pt-2">
                            <div className="border border-red-900/30 bg-red-950/10 rounded p-4 space-y-2">
                              <span className="font-display text-xs font-bold text-red-400 flex items-center gap-1.5">
                                🚫 Против Бреда и Современного ООС
                              </span>
                              <p className="text-xs text-parchment-dark/80 font-sans leading-relaxed">
                                Категорически запрещено использовать современную лексику («оффтоп», «лол», «прога», «чатгпт», «сыграем», «нажми кнопку»). Если вы напишете бессмыслицу или нарушите ролевую маску — ваш завет перехватит **ИИ-Инквизитор**. Письмо будет отвергнуто, а Инквизиция оштрафует вас на Золото и Влияние за «ересь и скверну»!
                              </p>
                            </div>

                            <div className="border border-gold/20 bg-gold-dark/[0.05] rounded p-4 space-y-2">
                              <span className="font-display text-xs font-bold text-gold flex items-center gap-1.5">
                                🔮 Волшебный ИИ-Писарь Эрландии
                              </span>
                              <p className="text-xs text-parchment-dark/80 font-sans leading-relaxed">
                                Не умеете красиво писать изысканным стилем? Не проблема! Напишите черновик простыми словами, как в обычном мессенджере (например: *«эй маршал, давай сорвем совет и уберем закон о магах, я помогу тебе казной»*), а затем нажмите фиолетовую иконку волшебства **«ИИ-Писарь»** рядом с полем ввода. Нейросеть мгновенно превратит ваш текст в высокопарную, дипломатическую депешу средневекового Лорда!
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {lawsSubTab === "treaty" && (
                  <div className="space-y-6">
                    {/* Inner tab selector for Treaty (shards) vs Royal Statutes */}
                    <div className="flex justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setInnerTreatyTab("shards")}
                        className={`px-4 py-2 text-xs font-display uppercase tracking-widest border transition duration-200 rounded ${
                          innerTreatyTab === "shards"
                            ? "bg-gold-dark/20 border-gold/60 text-gold font-bold shadow-md shadow-gold/5"
                            : "bg-[#100B05] border-gold/10 text-gold-light/40 hover:text-gold hover:border-gold/30 hover:bg-gold/5"
                        }`}
                      >
                        📜 Договор Осколков
                      </button>
                      <button
                        type="button"
                        onClick={() => setInnerTreatyTab("statutes")}
                        className={`px-4 py-2 text-xs font-display uppercase tracking-widest border transition duration-200 rounded ${
                          innerTreatyTab === "statutes"
                            ? "bg-gold-dark/20 border-gold/60 text-gold font-bold shadow-md shadow-gold/5"
                            : "bg-[#100B05] border-gold/10 text-gold-light/40 hover:text-gold hover:border-gold/30 hover:bg-gold/5"
                        }`}
                      >
                        ⚖️ Королевские Статуты
                      </button>
                    </div>

                    {innerTreatyTab === "shards" ? (
                      /* Shard treaty header */
                      <div className="bg-[#1C140A]/90 border border-gold/20 rounded-lg p-6 relative text-left">
                        <div className="text-center space-y-2 mb-6">
                          <div className="inline-block text-[11px] font-mono uppercase bg-red-950/40 text-red-400 border border-red-900/40 px-3 py-1 rounded">
                            ★ Священный декрет палаты регентов ★
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-bold text-gold tracking-wide text-center">
                            Договор Осколков — Запрет на Магию Войны
                          </h3>
                          <p className="text-xs text-parchment-dark/75 max-w-xl mx-auto italic font-serif text-center">
                            «Принято единогласно Советом Регентов Эрландии, скреплено Печатью Правосудия и Кровавым Кристаллом Катастрофы. Нарушение приравнивается к государственной измене.»
                          </p>
                        </div>

                        <div className="space-y-5">
                          {/* Article 1 */}
                          <div className="bg-black/25 border-l-2 border-gold p-4 rounded-r">
                            <h4 className="font-display text-xs font-bold text-gold uppercase tracking-widest mb-1.5">
                              Статья I — Суть запрета
                            </h4>
                            <p className="text-xs text-parchment/80 leading-relaxed font-sans">
                              Любая форма магии, используемая в военных, разрушительных, противочеловеческих или массово-поражающих целях, считается вне закона. Запрет действует на всей территории Эрландии, включая автономные анклавы, монастыри, исследовательские и военные объекты.
                            </p>
                          </div>

                          {/* Article 2 */}
                          <div className="bg-black/25 border-l-2 border-gold p-4 rounded-r">
                            <h4 className="font-display text-xs font-bold text-gold uppercase tracking-widest mb-2">
                              Статья II — Определения
                            </h4>
                            <div className="space-y-2 text-xs font-sans">
                              <p className="text-parchment/85 leading-relaxed">
                                <strong className="text-gold-light">Магия разрушения</strong> — любые заклинания или артефакты, вызывающие массовую гибель, разрушение построек или психофизическое искажение.
                              </p>
                              <p className="text-parchment/85 leading-relaxed">
                                <strong className="text-gold-light">Противочеловеческие цели</strong> — создание/использование нежити, големов, мутантов, магических существ для войны, пыток, подавления населения.
                              </p>
                              <p className="text-parchment/85 leading-relaxed">
                                <strong className="text-gold-light">Военное применение</strong> — наложение магии на армию, оружие, осадные машины, транспорт, разведку, коммуникации и снабжение.
                              </p>
                            </div>
                          </div>

                          {/* Article 3 */}
                          <div className="bg-black/25 border-l-2 border-gold p-4 rounded-r">
                            <h4 className="font-display text-xs font-bold text-gold uppercase tracking-widest mb-2">
                              Статья III — Допустимые исключения
                            </h4>
                            <ol className="list-decimal list-inside space-y-1.5 text-xs text-parchment/80 font-sans">
                              <li>
                                <strong className="text-gold-light font-sans">Алхимия и целительство</strong> — допускается строго в гражданских целях.
                              </li>
                              <li>
                                <strong className="text-gold-light font-sans">Иллюзии</strong> — допускаются при контроле Магистра Теней, если не используются для убийства.
                              </li>
                              <li>
                                <strong className="text-gold-light font-sans">Исследования</strong> — разрешены только в зоне наблюдения Совета.
                              </li>
                            </ol>
                          </div>

                          {/* Article 4 */}
                          <div className="bg-black/25 border-l-2 border-gold p-4 rounded-r">
                            <h4 className="font-display text-xs font-bold text-gold uppercase tracking-widest mb-2">
                              Статья IV — Санкции
                            </h4>
                            <ul className="list-disc list-inside space-y-1.5 text-xs text-parchment/80 font-sans">
                              <li>
                                <strong className="text-red-400 font-sans">Первый случай</strong>: изъятие артефактов, допрос, запрет на практику.
                              </li>
                              <li>
                                <strong className="text-red-400 font-sans">Повторное нарушение</strong>: арест, допрос под Печатью Закона, публичный суд.
                              </li>
                              <li>
                                <strong className="text-red-500 font-bold font-sans">Массовое или осознанное нарушение</strong>: казнь без суда, по решению Совета.
                              </li>
                            </ul>
                          </div>

                          {/* Article 5 */}
                          <div className="bg-black/25 border-l-2 border-gold p-4 rounded-r">
                            <h4 className="font-display text-xs font-bold text-gold uppercase tracking-widest mb-2">
                              Статья V — Особые случаи
                            </h4>
                            <ul className="list-disc list-inside space-y-1.5 text-xs text-parchment/80 font-sans text-left">
                              <li>
                                Глава Мудрейших обязан ежегодно отчитываться о всех магических исследованиях.
                              </li>
                              <li>
                                Иерарх имеет право требовать немедленного ареста колдунов и еретиков.
                              </li>
                              <li>
                                Хранитель Законов несёт личную ответственность за соблюдение Статьи I.
                              </li>
                            </ul>
                          </div>
                        </div>

                        {/* Footer epic quote */}
                        <div className="mt-8 pt-4 border-t border-gold/10 text-center font-serif text-xs italic text-gold-light/60">
                          «Мы видели, что может сотворить магия без узды. Этот закон — клятва перед мертвыми. Нарушь её — и сам станешь прахом.»
                        </div>
                      </div>
                    ) : (
                      /* Royal Statutes ordinary laws */
                      <div className="bg-[#1C140A]/90 border border-gold/20 rounded-lg p-6 relative text-left">
                        <div className="text-center space-y-2 mb-6">
                          <div className="inline-block text-[11px] font-mono uppercase bg-amber-950/40 text-amber-400 border border-amber-900/40 px-3 py-1 rounded">
                            ★ Свод Королевских Статутов Эрландии ★
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-bold text-gold tracking-wide text-center">
                            Обычные Законы и Статуты Мирного Землепользования
                          </h3>
                          <p className="text-xs text-parchment-dark/75 max-w-xl mx-auto italic font-serif text-center">
                            «Каждое письмо и уличный слух перед отправкой шепотом инспектируются юристами Совета. В случае огласки преступных мыслей, виновный Дом понесет суровую кару.»
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Law 1 */}
                          <div className="bg-black/25 border-l-2 border-amber-500 p-4 rounded-r flex flex-col justify-between">
                            <div>
                              <span className="text-[9px] text-amber-500 font-mono font-bold tracking-wider uppercase block mb-1">Статут I</span>
                              <h4 className="font-display text-xs font-bold text-gold uppercase tracking-wider mb-2">
                                О посягательстве на Престол и госизмене
                              </h4>
                              <p className="text-xs text-parchment/80 leading-relaxed font-sans mb-4">
                                Любое тайное соглашение с враждебными северными племенами, еретиками, пропаганда роспуска или свержения Высокого Синода признаются тяжелым преступлением.
                              </p>
                            </div>
                            <div className="pt-2 border-t border-gold/5 mt-2">
                              <span className="text-[10px] text-red-400 font-mono block">⚖️ Кара при огласке: -15 Влияния, -10 Репутации</span>
                            </div>
                          </div>

                          {/* Law 2 */}
                          <div className="bg-black/25 border-l-2 border-amber-500 p-4 rounded-r flex flex-col justify-between">
                            <div>
                              <span className="text-[9px] text-amber-500 font-mono font-bold tracking-wider uppercase block mb-1">Статут II</span>
                              <h4 className="font-display text-xs font-bold text-gold uppercase tracking-wider mb-2">
                                Междоусобные козни и отравители
                              </h4>
                              <p className="text-xs text-parchment/80 leading-relaxed font-sans mb-4">
                                Категорически запрещена вербовка убийц, наемных бандитов или наемников ради совершения диверсий на вельможных землях других Домов без ведома Регента.
                              </p>
                            </div>
                            <div className="pt-2 border-t border-gold/5 mt-2">
                              <span className="text-[10px] text-red-400 font-mono block">⚖️ Кара при огласке: -15 Влияния, -10 Репутации</span>
                            </div>
                          </div>

                          {/* Law 3 */}
                          <div className="bg-black/25 border-l-2 border-amber-500 p-4 rounded-r flex flex-col justify-between">
                            <div>
                              <span className="text-[9px] text-amber-500 font-mono font-bold tracking-wider uppercase block mb-1">Статут III</span>
                              <h4 className="font-display text-xs font-bold text-gold uppercase tracking-wider mb-2">
                                Нарушение тайны государственной почты
                              </h4>
                              <p className="text-xs text-parchment/80 leading-relaxed font-sans mb-4">
                                Перехват, вскрытие или умышленное предание гласности (публикации) чужих гербовых свитков и депеш без санкций Иерарха приравнивается к воровству.
                              </p>
                            </div>
                            <div className="pt-2 border-t border-gold/5 mt-2">
                              <span className="text-[10px] text-red-400 font-mono block">⚖️ Кара при огласке: -15 Влияния, -10 Репутации</span>
                            </div>
                          </div>

                          {/* Law 4 */}
                          <div className="bg-black/25 border-l-2 border-amber-500 p-4 rounded-r flex flex-col justify-between">
                            <div>
                              <span className="text-[9px] text-amber-500 font-mono font-bold tracking-wider uppercase block mb-1">Статут IV</span>
                              <h4 className="font-display text-xs font-bold text-gold uppercase tracking-wider mb-2">
                                Финансовая контрабанда кристаллов
                              </h4>
                              <p className="text-xs text-parchment/80 leading-relaxed font-sans mb-4">
                                Утаивание налоговой десятины, продажа редких осколков кристаллов или древесины зарубежным дельцам в обход пошлин Короны и ордена Казначеев.
                              </p>
                            </div>
                            <div className="pt-2 border-t border-gold/5 mt-2">
                              <span className="text-[10px] text-red-400 font-mono block">⚖️ Кара при огласке: -15 Влияния, -10 Репутации</span>
                            </div>
                          </div>

                          {/* Law 5 */}
                          <div className="bg-black/25 border-l-2 border-amber-500 p-4 rounded-r md:col-span-2 flex flex-col justify-between">
                            <div>
                              <span className="text-[9px] text-amber-500 font-mono font-bold tracking-wider uppercase block mb-1">Статут V</span>
                              <h4 className="font-display text-xs font-bold text-gold uppercase tracking-wider mb-2">
                                Изучение запретного Звездного Оккультизма
                              </h4>
                              <p className="text-xs text-parchment/80 leading-relaxed font-sans mb-4">
                                Чтение манускриптов Падшего Звездного Мага, осуществление темных обрядов слияния душ с реликвиями, богохульство против Света и наем сектантских проповедников.
                              </p>
                            </div>
                            <div className="pt-2 border-t border-gold/5 mt-2">
                              <span className="text-[10px] text-red-500 font-mono font-bold block">⚖️ Инквизиционный приговор: -15 Влияния, -10 Репутации</span>
                            </div>
                          </div>
                        </div>

                        {/* Footer info card */}
                        <div className="bg-amber-950/10 border border-amber-500/10 p-3 mt-4 rounded text-center">
                          <p className="text-[10px] text-parchment-dark/70 font-sans leading-relaxed">
                            💡 <span className="font-semibold text-gold-light">Рекомендация Доверенных Юристов</span>: Перед тем как нажать "Запечатать Сургучом" или "Запустить слух", воспользуйтесь кнопкой <span className="text-gold font-bold">⚖️ Проверить у юристов</span> прямо под черновиком. Наши ИИ-писцы расшифруют подозрительные мотивы на соответствие этим 5 Статутам.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {lawsSubTab === "geopolitics" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Internal Structure */}
                    <div className="bg-[#1C140A]/90 border border-gold/20 rounded-lg p-5 space-y-4 text-left">
                      <div className="border-b border-gold/10 pb-2 mb-3">
                        <h3 className="font-display text-xs font-bold text-gold uppercase tracking-widest">
                          🏛️ Внутреннее Устройство Совета
                        </h3>
                      </div>
                      
                      <div className="space-y-4 text-xs font-sans">
                        <div className="bg-black/20 p-3 rounded border border-gold/5">
                          <strong className="text-gold-light block font-display text-[10px] uppercase tracking-wider mb-1">Центральная власть</strong>
                          <p className="text-parchment/80 leading-relaxed">
                            Верховный Совет Эрландии — временный орган, управляющий страной в отсутствие законного монарха.
                          </p>
                        </div>

                        <div className="bg-black/20 p-3 rounded border border-gold/5">
                          <strong className="text-gold-light block font-display text-[10px] uppercase tracking-wider mb-1">Состав Совета</strong>
                          <p className="text-parchment/80 leading-relaxed">
                            Состоит из <span className="font-bold text-gold">7 уполномоченных представителей фракций</span> (Вера, Армия, Казна, Суд, Магия, Народ, Тени) и <span className="font-bold text-gold">1 иностранного наблюдателя</span> (Посол Империи).
                          </p>
                        </div>

                        <div className="bg-black/20 p-3 rounded border border-gold/5">
                          <strong className="text-gold-light block font-display text-[10px] uppercase tracking-wider mb-1">Обязанности Совета</strong>
                          <ul className="list-disc list-inside space-y-1 mt-1 text-parchment/80 text-left">
                            <li>Решение критических кризисов месяца</li>
                            <li>Утверждение государственного бюджета и указов</li>
                            <li>Поддержание мира, стабильности и порядка в провинциях</li>
                          </ul>
                        </div>

                        <div className="bg-black/20 p-3 rounded border border-gold/5">
                          <strong className="text-gold-light block font-display text-[10px] uppercase tracking-wider mb-1">Региональное деление</strong>
                          <p className="text-parchment/80 leading-relaxed">
                            Столица: Арксентум — Северные границы, Южные Храмовые провинции, Центр, Внешняя Граница и Академические Земли. Фракции имеют разную степень укоренения и доминирования в этих землях.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Geopolitics & External Forces */}
                    <div className="bg-[#1C140A]/90 border border-gold/20 rounded-lg p-5 space-y-4 text-left">
                      <div className="border-b border-gold/10 pb-2 mb-3">
                        <h3 className="font-display text-xs font-bold text-gold uppercase tracking-widest">
                          🛡️ Внешние силы (Геополитика)
                        </h3>
                      </div>

                      <div className="space-y-4 text-xs font-sans">
                        <div className="bg-black/25 p-3 rounded border border-indigo-950/30">
                          <div className="flex justify-between items-center mb-1">
                            <strong className="text-indigo-300 font-display text-[11px] uppercase tracking-wider">Империя Маррен’Тал</strong>
                            <span className="text-[9px] px-1.5 py-0.5 bg-indigo-950 text-indigo-300 rounded border border-indigo-500/20 uppercase">Угроза / Друг</span>
                          </div>
                          <p className="text-parchment/80 leading-relaxed">
                            Великое государство за юго-восточным морем. Представлено в Совете благородным наблюдателем Леди Селеной Воррен. Официально декларируется как союзник и зоркий наблюдатель, однако лорды опасаются тайного расширения её влияния через дипломатические ловушки и торговую зависимость.
                          </p>
                        </div>

                        <div className="bg-black/25 p-3 rounded border border-amber-950/30">
                          <div className="flex justify-between items-center mb-1">
                            <strong className="text-amber-300 font-display text-[11px] uppercase tracking-wider">Свободные Города</strong>
                            <span className="text-[9px] px-1.5 py-0.5 bg-amber-950 text-amber-300 rounded border border-amber-500/20 uppercase">Торговля</span>
                          </div>
                          <p className="text-parchment/80 leading-relaxed">
                            Нестабильные, вольные торговые конгломераты. Всегда готовы заключать выгодные союзы, совершать дерзкие контрабанды и сделки, но их лояльность Совету неустойчива и напрямую зависит от веса золота в казне и экономической выгоды.
                          </p>
                        </div>

                        <div className="bg-[#1F1111] p-3 rounded border border-red-950/30">
                          <div className="flex justify-between items-center mb-1">
                            <strong className="text-red-400 font-display text-[11px] uppercase tracking-wider">Северные Кланы</strong>
                            <span className="text-[9px] px-1.5 py-0.5 bg-red-950 text-red-400 rounded border border-red-500/20 uppercase">Враги</span>
                          </div>
                          <p className="text-parchment/80 leading-relaxed">
                            Исторические яростные враги Эрландии, обитающие за великими хребтами Севера. В данный момент Совет удерживает с ними напряжённое, шаткое перемирие под прикрытием пограничных гарнизонов армии. Любое проявление слабости спровоцирует их набег.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {lawsSubTab === "factions" && (
                  <div className="space-y-6 text-left">
                    {/* Core Fundamental Law Quote Box */}
                    <div className="bg-amber-950/15 border border-amber-900/30 p-4 rounded-lg flex gap-3 items-center">
                      <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
                      <div className="text-xs">
                        <strong className="text-amber-300 block mb-0.5 uppercase tracking-wide font-display text-[10px]">Основной Закон Королевства (Открытые свитки):</strong>
                        <p className="text-parchment/85 italic leading-relaxed">
                          «Использование магии в военных или противочеловеческих целях — строжайше запрещено Советом. Наказания варьируются от тотального изъятия имущества и изгнания до смертной казни через пламя веры. Этот закон безусловно поддержан Храмом, юристами трибунала и регулярной армией.»
                        </p>
                      </div>
                    </div>

                    {/* Factions and Sphaera table cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      {[
                        { name: "Церковь", strong: "Юг, священные храмы", rules: "Вера, мораль общества, присяги лордов", bg: "border-yellow-900/30", color: "text-yellow-400", emoji: "⛪" },
                        { name: "Армия", strong: "Северные крепости, внешняя граница", rules: "Гарнизоны охраны, оборона королевства, вербовка", bg: "border-red-900/30", color: "text-red-400", emoji: "🛡️" },
                        { name: "Казна", strong: "Центральные торговые плазы, столица", rules: "Золото, рынки, налоги, купеческие пошлины", bg: "border-emerald-950/30", color: "text-emerald-400", emoji: "💰" },
                        { name: "Суд", strong: "Судейские трибуналы столицы, архивы", rules: "Законы, проведение расследований, фиксация улик", bg: "border-blue-900/30", color: "text-blue-400", emoji: "⚖️" },
                        { name: "Маги", strong: "Академии тайных наук, высокие башни", rules: "Ответственные исследования, наука, архивные знания", bg: "border-cyan-900/30", color: "text-cyan-400", emoji: "🔮" },
                        { name: "Тени", strong: "Морские порты, секретные подземелья Арксентума", rules: "Шпионаж, тайный перехват писем, подмена депеш", bg: "border-purple-900/30", color: "text-purple-400", emoji: "👥" },
                        { name: "Народ", strong: "Городские густонаселённые кварталы", rules: "Обсуждение слухов, забастовки, толпы рабочих, митинги", bg: "border-orange-900/30", color: "text-orange-400", emoji: "✊" },
                        { name: "Империя", strong: "Внешние прибыльные торговые узлы", rules: "Переговоры резидентов, 'долговые обязательства', новости", bg: "border-pink-900/30", color: "text-pink-400", emoji: "🌍" },
                      ].map((f, idx) => (
                        <div
                          key={idx}
                          className={`bg-[#140E06]/90 border ${f.bg} rounded-lg p-4 space-y-2 hover:-translate-y-1 hover:border-gold/30 duration-200 transition-all shadow`}
                        >
                          <div className="flex items-center gap-2 border-b border-gold/10 pb-1.5">
                            <span className="text-lg">{f.emoji}</span>
                            <span className={`font-display text-xs font-bold tracking-wide uppercase ${f.color}`}>
                              {f.name}
                            </span>
                          </div>
                          
                          <div className="space-y-1.5 text-[11px] font-sans">
                            <div>
                              <span className="text-gold-light/40 block text-[9px] uppercase tracking-wider font-semibold">Где фракция сильна:</span>
                              <p className="text-parchment/80 leading-snug">{f.strong}</p>
                            </div>
                            <div>
                              <span className="text-gold-light/40 block text-[9px] uppercase tracking-wider font-semibold">Сфера прямого контроля:</span>
                              <p className="text-parchment/80 leading-snug">{f.rules}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="text-center font-serif text-[11px] italic text-gold-light/30 pt-2 border-t border-gold/5">
                      «Мир Эрландии держится на равновесии фракционных интересов. Нарушь этот баланс — и ты либо падёшь под гнётом, либо воспаришь к величию престола.»
                    </div>
                  </div>
                )}

                {lawsSubTab === "chronicles" && (
                  <div className="space-y-6">
                    <div className="bg-[#191107]/95 border border-gold/15 rounded-lg p-5 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="space-y-1 text-left">
                        <h3 className="font-display text-sm font-bold text-gold uppercase tracking-widest flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-gold-light" />
                          Королевские Хронологи Канцелярии
                        </h3>
                        <p className="text-xs text-parchment-dark/70 font-sans leading-relaxed">
                          Искусственный интеллект Канцелярии собирает все события текущего собрания (официальные логи, законы, тайные коварства, запечатанные письма) и превращает их в эпическое, художественное средневековое повествование.
                        </p>
                      </div>

                      <div className="w-full md:w-auto flex-shrink-0 text-right">
                        <button
                          type="button"
                          onClick={handleGenerateChronicles}
                          disabled={isGeneratingChronicles}
                          className="w-full md:w-auto px-5 py-2.5 bg-gradient-to-r from-amber-700 to-amber-900 hover:from-amber-600 hover:to-amber-800 border border-gold/40 hover:border-gold text-gold-light hover:text-white rounded font-display text-xs uppercase tracking-wider font-bold transition duration-150 cursor-pointer disabled:opacity-40"
                        >
                          {isGeneratingChronicles ? (
                            <span className="flex items-center gap-2 justify-center">
                              <span className="w-3.5 h-3.5 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                              Каллиграф трудится...
                            </span>
                          ) : me.faction === "master" ? (
                            "✍️ Сложить Летопись ИИ (Бесплатно)"
                          ) : (
                            "✍️ Нанять Летописца Канцелярии (40 💰)"
                          )}
                        </button>
                      </div>
                    </div>

                    {gameState.compiledChronicles ? (
                      <div className="relative bg-[#1A1208]/95 border-2 border-gold/30 rounded-xl p-6 sm:p-10 shadow-2xl max-w-4xl mx-auto overflow-hidden">
                        {/* Decorative watermark and corners */}
                        <div className="absolute top-0 left-0 w-16 h-16 border-t-2 border-l-2 border-gold/15 rounded-tl pointer-events-none" />
                        <div className="absolute top-0 right-0 w-16 h-16 border-t-2 border-r-2 border-gold/15 rounded-tr pointer-events-none" />
                        <div className="absolute bottom-0 left-0 w-16 h-16 border-b-2 border-l-2 border-gold/15 rounded-bl pointer-events-none" />
                        <div className="absolute bottom-0 right-0 w-16 h-16 border-b-2 border-r-2 border-gold/15 rounded-br pointer-events-none" />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-gold/[0.015] rounded-full blur-3xl pointer-events-none" />

                        <div className="font-serif text-parchment-dark text-base space-y-6 leading-relaxed select-text tracking-wide text-left whitespace-pre-line border-b border-gold/10 pb-6 mb-6">
                          {gameState.compiledChronicles}
                        </div>

                        <div className="text-center font-display text-[10px] text-gold/30 tracking-[0.3em] uppercase">
                          ☦ Запись Запечатана Королевской Гербовой Печатью Эрландии ☦
                        </div>
                      </div>
                    ) : (
                      <div className="bg-[#120B05] border border-gold/5 rounded-lg p-16 text-center shadow-inner space-y-3">
                        <Scroll className="w-12 h-12 text-gold/20 mx-auto stroke-[1]" />
                        <h4 className="font-display text-sm text-gold/75 uppercase tracking-wider">Фолиант Архива Пуст</h4>
                        <p className="text-xs text-parchment-dark/50 max-w-md mx-auto leading-relaxed font-sans">
                          Королевские летописцы ещё не структурировали интриги и декреты этого года. Канцелярия ждёт, пока Магистр или любой лорд профинансируют грандиозный созыв писцов для сбора летописи времен.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ───── TAB: WHISPERS & RUMORS ───── */}
            {activeTab === "rumors" && (
              <div className="space-y-6">
                {/* Board header */}
                <div className="relative bg-[#1A0E05]/95 border-2 border-red-900/40 rounded-xl p-6 sm:p-8 text-center overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-b from-red-500/5 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute top-0 left-0 w-12 h-12 border-t-2 border-l-2 border-red-500/20 rounded-tl pointer-events-none" />
                  <div className="absolute top-0 right-0 w-12 h-12 border-t-2 border-r-2 border-red-500/20 rounded-tr pointer-events-none" />
                  <div className="absolute bottom-0 left-0 w-12 h-12 border-b-2 border-l-2 border-red-500/20 rounded-bl pointer-events-none" />
                  <div className="absolute bottom-0 right-0 w-12 h-12 border-b-2 border-r-2 border-red-500/20 rounded-br pointer-events-none" />

                  <div className="max-w-2xl mx-auto space-y-3 relative">
                    <div className="flex justify-center mb-1">
                      <Flame className="w-10 h-10 text-red-500 animate-[pulse_2s_infinite]" />
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-amber-500 tracking-widest uppercase leading-tight">
                      Доска Отрезанных Языков
                    </h2>
                    <p className="text-xs sm:text-sm font-serif italic text-parchment-dark/70 max-w-lg mx-auto">
                      «Стены имеют уши, а улочки Подгавани шепчут громче, чем кричат королевские герольды. Любое слово имеет цену, а любая тайна — свой весовой эквивалент в золоте.»
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Left Column: Form to post a rumor */}
                  {!isMaster ? (
                    <div className="bg-[#160F0A]/95 border border-gold/15 rounded-lg p-5 space-y-4">
                      <div className="border-b border-gold/10 pb-2.5">
                        <h3 className="font-display text-xs font-bold text-gold uppercase tracking-widest flex items-center gap-2">
                          <Plus className="w-4 h-4 text-gold-light" />
                          Купить Глашатая
                        </h3>
                        <p className="text-[10px] text-parchment-dark/50 font-sans mt-0.5">
                          Пустите анонимную сплетню в подворотнях Подгавани для воздействия на умы Совета
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center">
                            <label className="text-[10px] font-display text-gold-light/60 uppercase tracking-wider block">Текст Слуха</label>
                            {rumorInput.trim().length > 0 && (
                              <button
                                type="button"
                                onClick={checkRumorLaws}
                                disabled={isCheckingRumorLaws}
                                className="text-[9px] text-amber-400 hover:text-amber-300 flex items-center gap-1 px-1.5 py-0.5 rounded border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/15 transition cursor-pointer disabled:opacity-50"
                              >
                                {isCheckingRumorLaws ? (
                                  <>
                                    <span className="animate-pulse">⏳</span> Сверка...
                                  </>
                                ) : (
                                  <>
                                    <span>⚖️</span> Проверить у юристов
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                          <textarea
                            value={rumorInput}
                            onChange={(e) => setRumorInput(e.target.value)}
                            placeholder="Например: Архимаг тайно общается с пограничными заставами Империи, суля им золотое перемирие..."
                            rows={4}
                            maxLength={200}
                            className="w-full bg-[#0a0704] border border-gold/10 rounded p-2.5 text-xs text-parchment font-sans focus:outline-none focus:border-amber-500/50 resize-hidden"
                          />
                          <div className="flex justify-between items-center text-[10px] text-parchment/30">
                            <span>Минимум 10 знаков</span>
                            <span>{rumorInput.length}/200 знаков</span>
                          </div>

                          {rumorLawsCheckResult && (
                            <div className={`mt-2 p-3 rounded border text-[10px] font-sans leading-relaxed text-left ${
                              rumorLawsCheckResult.violated 
                                ? "bg-red-950/40 border-red-900/40 text-red-300"
                                : "bg-emerald-950/40 border-emerald-900/40 text-emerald-300"
                            }`}>
                              <div className="flex justify-between items-start mb-1 text-left">
                                <span className="font-bold uppercase tracking-wider text-[9px]">
                                  {rumorLawsCheckResult.violated ? "⚠️ Опасный слух!" : "✅ Лояльный слух"}
                                </span>
                                <button 
                                  type="button" 
                                  onClick={() => setRumorLawsCheckResult(null)}
                                  className="text-white/40 hover:text-white"
                                >
                                  ✕
                                </button>
                              </div>
                              {rumorLawsCheckResult.violated ? (
                                <>
                                  <p className="font-semibold text-gold mb-0.5 text-left">Статут: {rumorLawsCheckResult.lawName}</p>
                                  <p className="text-white/80 text-left">{rumorLawsCheckResult.explanation}</p>
                                  <p className="mt-1 font-semibold text-red-400 text-left">Закон карает виновных: -15 Влияния / -10 Репутации немедленно!</p>
                                </>
                              ) : (
                                <p className="text-emerald-400 text-left">Судейский писарь кивает: слух не нарушает имперские законы. Его можно распространять без штрафа.</p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Cost selection */}
                        <div className="space-y-2">
                          <label className="text-[10px] font-display text-gold-light/40 uppercase tracking-wider block">Плата Шептунам</label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setRumorPayType("gold")}
                              className={`p-2.5 border rounded text-left transition duration-150 cursor-pointer ${
                                rumorPayType === "gold"
                                  ? "bg-[#25190e] border-amber-500 text-gold-light"
                                  : "bg-[#0b0805] border-gold/10 text-parchment-dark/60 hover:border-gold/25"
                              }`}
                            >
                              <div className="font-display font-bold text-[11px] uppercase tracking-wider">💰 Золото</div>
                              <div className="text-[10px] opacity-75 font-sans mt-0.5">Стоимость: 15 золотых</div>
                            </button>

                            <button
                              type="button"
                              onClick={() => setRumorPayType("influence")}
                              className={`p-2.5 border rounded text-left transition duration-150 cursor-pointer ${
                                rumorPayType === "influence"
                                  ? "bg-[#25190e] border-amber-500 text-gold-light"
                                  : "bg-[#0b0805] border-gold/10 text-parchment-dark/60 hover:border-gold/25"
                              }`}
                            >
                              <div className="font-display font-bold text-[11px] uppercase tracking-wider">⚜️ Влияние</div>
                              <div className="text-[10px] opacity-75 font-sans mt-0.5">Стоимость: 5 влияния</div>
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handlePostRumor}
                          disabled={isPostingRumor}
                          className="w-full py-2 bg-gradient-to-r from-red-800 to-amber-800 hover:from-red-700 hover:to-amber-700 border border-gold/30 hover:border-gold text-neutral-100 rounded font-display text-xs uppercase tracking-widest font-bold duration-150 transition cursor-pointer disabled:opacity-40"
                        >
                          {isPostingRumor ? "Проводятся переговоры..." : "Запустить Шепот улиц"}
                        </button>
                        
                        <div className="p-3 bg-red-950/10 border border-red-500/10 rounded flex items-start gap-2">
                          <Shield className="w-4.5 h-4.5 text-amber-500/60 flex-shrink-0 mt-0.5" />
                          <p className="text-[10px] text-parchment-dark/50 leading-relaxed font-sans">
                            <span className="font-semibold text-gold-light">Регламент Тайны</span>: Все слухи пускаются анонимно. Однако Священная Инквизиция проводит официальный допрос свидетелей и может подтвердить или опровергнуть текст, оставив официальную ИИ-печать.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#160F0A]/95 border border-gold/15 rounded-lg p-5 flex flex-col items-center justify-center text-center space-y-3 h-fit">
                      <Crown className="w-10 h-10 text-gold/30" />
                      <h4 className="font-display text-xs text-gold uppercase tracking-widest">Алтарь Мастера</h4>
                      <p className="text-[11px] text-parchment-dark/60 font-sans max-w-xs leading-relaxed">
                        Вы — Оракул и распорядитель таинств. Вы имеете право бесплатно санкционировать детективные облавы Инквизиции на любые сплетни.
                      </p>
                    </div>
                  )}

                  {/* Right 2 Columns: Rumors Feed */}
                  <div className="md:col-span-2 space-y-4">
                    <div className="flex justify-between items-center bg-[#140D06] border border-gold/15 px-4 py-2.5 rounded">
                      <span className="text-xs font-display text-gold/70 uppercase tracking-widest flex items-center gap-2">
                        <Flame className="w-3.5 h-3.5 text-red-500" />
                        Городская Пыль (Слухов в архиве: {gameState.rumors?.length || 0})
                      </span>
                      <span className="text-[10px] text-parchment/40 font-sans italic">Сортировка по времени</span>
                    </div>

                    <div className="space-y-4 max-h-[700px] overflow-y-auto scrollbar-none pr-1">
                      {gameState.rumors && gameState.rumors.length > 0 ? (
                        [...gameState.rumors]
                          .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                          .map((rumor) => {
                            const isKeeperOrMaster = me.faction === "keeper" || me.faction === "master";
                            const hasUpvoted = rumor.upvotes && rumor.upvotes[me.faction];
                            const upvotesCount = rumor.upvotes ? Object.keys(rumor.upvotes).length : 0;
                            const isCheckLoading = isCheckingRumor[rumor.id];

                            return (
                              <div
                                key={rumor.id}
                                className={`bg-gradient-to-b from-[#140E06]/95 to-[#0b0704]/95 border rounded p-4 relative overflow-hidden transition-all duration-300 ${
                                  rumor.verdict === "истина"
                                    ? "border-emerald-500/25 shadow-md shadow-emerald-950/10"
                                    : rumor.verdict === "ложь"
                                    ? "border-red-500/25 shadow-md shadow-red-950/10"
                                    : rumor.verdict === "частично верно"
                                    ? "border-amber-500/25 shadow-md shadow-amber-950/10"
                                    : "border-gold/15"
                                }`}
                              >
                               {/* Background stamp highlights */}
                               {rumor.verdict === "истина" && (
                                 <div className="absolute top-0 right-0 w-8 h-8 bg-emerald-500/10 rounded-bl border-l border-b border-emerald-500/25 flex items-center justify-center text-[10px] text-emerald-400 font-bold select-none">
                                   ✓
                                 </div>
                               )}
                               {rumor.verdict === "ложь" && (
                                 <div className="absolute top-0 right-0 w-8 h-8 bg-red-500/10 rounded-bl border-l border-b border-red-500/25 flex items-center justify-center text-[10px] text-red-400 font-bold select-none">
                                   ✗
                                 </div>
                               )}

                                <div className="flex justify-between items-start border-b border-gold/5 pb-2 mb-2">
                                  <div className="flex items-center gap-1.5 text-[10px] text-parchment-dark/50">
                                    <Flame className="w-3 h-3 text-red-400/40" />
                                    <span>Шепот улиц</span>
                                    <span>•</span>
                                    <span>{new Date(rumor.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    <span>•</span>
                                    <span className="capitalize text-gold/30">Плата: {rumor.costType === "gold" ? "💰 золото" : "⚜️ влияние"}</span>
                                  </div>

                                  {/* Verdict Badge */}
                                  {rumor.verdict ? (
                                    <span className={`px-2 py-0.5 text-[9px] uppercase font-display border rounded tracking-wider ${
                                      rumor.verdict === "истина"
                                        ? "bg-emerald-950/30 border-emerald-500/40 text-emerald-300"
                                        : rumor.verdict === "ложь"
                                        ? "bg-red-950/30 border-red-500/40 text-red-300"
                                        : "bg-amber-950/30 border-amber-500/40 text-amber-300"
                                    }`}>
                                      ☦ Инквизиция: {rumor.verdict}
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 text-[9px] uppercase font-display border border-stone-800 bg-stone-900/40 text-stone-500 rounded">
                                      💤 Ждёт расследования
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs sm:text-sm text-parchment-dark leading-relaxed font-sans italic my-2">
                                  « {rumor.text} »
                                </p>

                                {/* Verdict Explanation */}
                                {rumor.verdictExplanation && (
                                  <div className="mt-2.5 p-2 bg-black/40 border border-gold/5 rounded space-y-1 text-left">
                                    <span className="text-[9px] text-amber-500/60 font-display block uppercase tracking-wider">
                                      ☦ Следственная справка Инквизиции (ИИ-Архивариус)
                                    </span>
                                    <p className="text-[11px] text-parchment/75 font-sans leading-relaxed">
                                      {rumor.verdictExplanation}
                                    </p>
                                  </div>
                                )}

                                <div className="flex justify-between items-center border-t border-gold/5 mt-3 pt-2">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleUpvoteRumor(rumor.id)}
                                      className={`px-2.5 py-1 rounded text-xs font-sans font-semibold duration-100 flex items-center gap-1 ${
                                        hasUpvoted
                                          ? "bg-gold text-neutral-950"
                                          : "bg-[#181109] border border-gold/10 hover:border-gold/30 text-gold-light"
                                      }`}
                                    >
                                      <span>💬</span>
                                      <span>Подтвердить достоверность</span>
                                      <span className="ml-0.5 bg-black/10 px-1 py-0.5 rounded text-[10px]">
                                        {upvotesCount}
                                      </span>
                                    </button>

                                    {/* Show who upvoted when hovered, up to some limits */}
                                    {upvotesCount > 0 && rumor.upvotes && (
                                      <span className="text-[10px] text-parchment-dark/40 font-sans italic ml-1.5 hidden sm:inline">
                                        Поджато лордами фракций: {Object.keys(rumor.upvotes).map(k => FACTIONS[k]?.name || k).join(", ")}
                                      </span>
                                    )}
                                  </div>

                                  {/* Investigation trigger button */}
                                  {!rumor.verdict && (
                                    <button
                                      type="button"
                                      onClick={() => handleCheckRumorInquisition(rumor.id)}
                                      disabled={isCheckLoading}
                                      className="px-2.5 py-1 bg-[#1c0f05] text-amber-500 border border-amber-900/40 hover:border-amber-500 rounded text-[10px] font-display uppercase tracking-wider duration-150 cursor-pointer disabled:opacity-40"
                                    >
                                      {isCheckLoading ? (
                                        "Идет сверка с архивом..."
                                      ) : isKeeperOrMaster ? (
                                        "🔔 Инквизитор: Вести следствие (Бесплатно)"
                                      ) : (
                                        "👁️ Выслать Ищеек Инквизиции (5 влияния)"
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                      ) : (
                        <div className="bg-black/10 border border-gold/5 rounded p-12 text-center">
                          <p className="text-xs text-parchment/30 italic">
                            В Подгавани подозрительно тихо. Сплетники безмолвствуют, спя под присмотром соборных стражников.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ───── TAB: MASTER GM CONSOLE ───── */}
            {activeTab === "master" && isMaster && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* GM Phase and Indicators control */}
                <div className="md:col-span-2 space-y-6">
                  {/* Phase Control Panel */}
                  <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                    <div className="flex items-center gap-2 border-b border-gold/10 pb-3 mb-4">
                      <Clock className="w-4.5 h-4.5 text-gold" />
                      <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                        КП: Ход Месяцев и Фазы Заседания
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                      {PHASES.map((ph, phIdx) => (
                        <button
                          key={ph.id}
                          onClick={() => setManualPhase(phIdx)}
                          className={`p-2.5 rounded border text-xs font-display tracking-wider uppercase text-center transition duration-150 cursor-pointer ${
                            phIdx === gameState.currentPhaseIdx
                              ? "bg-gold-dark text-gold-light border-gold font-bold shadow-md shadow-amber-900/30"
                              : "bg-[#0C0804] border-gold/10 text-gold-light/40 hover:border-gold/30 hover:text-gold-light"
                          }`}
                        >
                          {phIdx === gameState.currentPhaseIdx ? "● " : ""}
                          {ph.name}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        onClick={advancePhase}
                        className="flex-1 bg-amber-900/30 hover:bg-gold/80 border border-gold hover:text-ink text-gold font-display text-xs tracking-widest py-2 rounded uppercase font-bold duration-150 shadow cursor-pointer"
                      >
                        Продвинуть Далее ➔ (Следующая фаза)
                      </button>

                      <button
                        onClick={() => {
                          setAppConfirmModal({
                            title: "⚖️ Досрочно Завершить Совет и Перейти к Финалу?",
                            message: "Вы уверены, что хотите досрочно завершить игру и распустить Синод? Это остановит все тайные действия и голосования и переведет все экраны игроков в зал ожидания Манифеста Мастера.",
                            onConfirm: () => {
                              const finalLog = logEvent(`🏛️ Мастер игры принял решение досрочно распустить собор и начать сбор великой Повести...`, gameState.eventLog);
                              triggerSave({
                                ...gameState,
                                eventLog: finalLog,
                                finale: {
                                  status: "writing",
                                  writtenBy: "master",
                                  content: "",
                                }
                              });
                              addToast("Игра досрочно переведена в фазу Финала.", "success");
                              setAppConfirmModal(null);
                            }
                          });
                        }}
                        className="bg-red-950/40 hover:bg-red-900/40 border border-red-500/30 text-red-300 font-display text-[11px] tracking-widest px-4 py-2 rounded uppercase duration-150 cursor-pointer"
                      >
                        ⚖️ Завершить игру (Финал)
                      </button>
                    </div>
                  </div>

                  {/* Indicators Editor Panel */}
                  <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                    <div className="flex items-center justify-between border-b border-gold/10 pb-3 mb-4">
                      <div className="flex items-center gap-2">
                        <Crown className="w-4.5 h-4.5 text-gold" />
                        <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                          КП: Корректировка Государственных Сил
                        </h3>
                      </div>
                      <span className="text-[10px] text-parchment/40">Диапазон: 0 – 100</span>
                    </div>

                    <div className="space-y-4">
                      {Object.entries(gameState.erlandia).map(([key, val]) => (
                        <div key={key} className="flex items-center gap-4 text-xs font-display justify-between">
                          <label className="text-gold-light uppercase tracking-wide min-w-[120px]">
                            {key.replace(/_/g, " ")}
                          </label>
                          <div className="flex items-center gap-2.5">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={val}
                              onChange={(e) => updateErlandiaStat(key, parseInt(e.target.value) || 0)}
                              className="w-24 sm:w-44 accent-gold cursor-pointer"
                            />
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={val}
                              onChange={(e) => updateErlandiaStat(key, parseInt(e.target.value) || 0)}
                              className="w-14 bg-black border border-gold/20 text-center rounded text-xs py-0.5 text-gold font-mono focus:outline-none"
                            />
                            <button
                              onClick={() => deleteStat(key)}
                              className="text-red-400 hover:text-red-500 px-1 border border-red-500/20 bg-red-500/5 rounded text-[10px] cursor-pointer"
                            >
                              Удал.
                            </button>
                          </div>
                        </div>
                      ))}

                      {/* Add new Custom Indicator */}
                      <div className="flex gap-2 pt-3 border-t border-gold/10">
                        <input
                          id="new-indicator-input"
                          type="text"
                          placeholder="Новый параметр (например, Ересь)"
                          value={newStatName}
                          onChange={(e) => setNewStatName(e.target.value)}
                          className="flex-1 bg-black border border-gold/15 rounded text-xs px-2 py-1 text-parchment placeholder-parchment/35 focus:outline-none"
                        />
                        <button
                          onClick={addNewCustomStat}
                          className="bg-gold-dark hover:bg-gold text-gold-light hover:text-ink text-xs px-3 rounded font-display tracking-wider border border-gold cursor-pointer"
                        >
                          Добавить +
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Players Stats Controller Panel */}
                  <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-md">
                    <div className="flex items-center justify-between border-b border-gold/10 pb-3 mb-4">
                      <div className="flex items-center gap-2">
                        <Users className="w-4.5 h-4.5 text-gold" />
                        <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                          КП: Ресурсы и Сила Великих Бояр
                        </h3>
                      </div>
                      <span className="text-[10px] text-parchment/40">Редактор Казны, Влияния и Репутации</span>
                    </div>

                    <div className="space-y-4 divide-y divide-gold/10">
                      {(Object.entries(gameState.players) as [string, PlayerState][]).map(([factionKey, player]) => {
                        const f = FACTIONS[factionKey];
                        if (!f) return null;
                        return (
                          <div key={factionKey} className="pt-3 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{f.emoji}</span>
                              <div>
                                <span className="font-display font-bold text-gold-light tracking-wide block">{player.name}</span>
                                <span className="text-[10px] text-parchment/40 uppercase tracking-widest leading-none">{f.name}</span>
                              </div>
                            </div>

                            {/* Stat Incremetors */}
                            <div className="flex flex-wrap gap-2">
                              {/* ZOLOTO */}
                              <div className="flex items-center gap-1 bg-black/45 border border-gold/5 p-1 px-2 rounded">
                                <Coins className="w-3.5 h-3.5 text-[#D4AF37]" />
                                <span className="font-mono text-gold-light min-w-[24px] text-center font-semibold">{player.gold}</span>
                                <div className="flex gap-1 ml-1.5">
                                  <button
                                    onClick={() => updatePlayerStat(factionKey, "gold", player.gold - 25)}
                                    className="bg-red-950/20 hover:bg-red-900 border border-red-500/10 text-red-400 text-[10px] w-5 h-5 rounded cursor-pointer flex items-center justify-center font-bold"
                                  >
                                    -
                                  </button>
                                  <button
                                    onClick={() => updatePlayerStat(factionKey, "gold", player.gold + 25)}
                                    className="bg-green-950/20 hover:bg-green-900 border border-green-500/10 text-green-450 text-[10px] w-5 h-5 rounded cursor-pointer flex items-center justify-center font-bold"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>

                              {/* VLIE */}
                              <div className="flex items-center gap-1 bg-black/45 border border-gold/5 p-1 px-2 rounded">
                                <Flame className="w-3.5 h-3.5 text-purple-400" />
                                <span className="font-mono text-purple-300 min-w-[20px] text-center font-semibold">{player.influence}</span>
                                <div className="flex gap-1 ml-1.5">
                                  <button
                                    onClick={() => updatePlayerStat(factionKey, "influence", player.influence - 5)}
                                    className="bg-red-950/20 hover:bg-red-900 border border-red-500/10 text-red-400 text-[10px] w-5 h-5 rounded cursor-pointer flex items-center justify-center font-bold"
                                  >
                                    -
                                  </button>
                                  <button
                                    onClick={() => updatePlayerStat(factionKey, "influence", player.influence + 5)}
                                    className="bg-green-950/20 hover:bg-green-900 border border-green-500/10 text-green-450 text-[10px] w-5 h-5 rounded cursor-pointer flex items-center justify-center font-bold"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>

                              {/* REPUTATION */}
                              <div className="flex items-center gap-1 bg-black/45 border border-gold/5 p-1 px-2 rounded">
                                <Scroll className="w-3.5 h-3.5 text-blue-400" />
                                <span className="font-mono text-blue-300 min-w-[20px] text-center font-semibold">{player.reputation}</span>
                                <div className="flex gap-1 ml-1.5">
                                  <button
                                    onClick={() => updatePlayerStat(factionKey, "reputation", player.reputation - 5)}
                                    className="bg-red-950/20 hover:bg-red-900 border border-red-500/10 text-red-400 text-[10px] w-5 h-5 rounded cursor-pointer flex items-center justify-center font-bold"
                                  >
                                    -
                                  </button>
                                  <button
                                    onClick={() => updatePlayerStat(factionKey, "reputation", player.reputation + 5)}
                                    className="bg-green-950/20 hover:bg-green-900 border border-green-500/10 text-green-450 text-[10px] w-5 h-5 rounded cursor-pointer flex items-center justify-center font-bold"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>

                              {/* ACTIONS LEFT */}
                              <div className="flex items-center gap-1 bg-black/45 border border-gold/5 p-1 px-2 rounded">
                                <Shield className="w-3.5 h-3.5 text-red-400" />
                                <span className="font-mono text-red-300 min-w-[15px] text-center font-semibold">{player.actionsLeft}</span>
                                <div className="flex gap-1 ml-1.5">
                                  <button
                                    onClick={() => updatePlayerStat(factionKey, "actionsLeft", player.actionsLeft - 1)}
                                    className="bg-red-950/20 hover:bg-red-900 border border-red-500/10 text-red-400 text-[10px] w-5 h-5 rounded cursor-pointer flex items-center justify-center font-bold"
                                  >
                                    -
                                  </button>
                                  <button
                                    onClick={() => updatePlayerStat(factionKey, "actionsLeft", player.actionsLeft + 1)}
                                    className="bg-green-950/20 hover:bg-green-900 border border-green-500/10 text-green-450 text-[10px] w-5 h-5 rounded cursor-pointer flex items-center justify-center font-bold"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {Object.keys(gameState.players).length === 0 && (
                        <p className="text-xs text-parchment-dark/30 italic text-center py-6">
                          Во дворце пока нет вельмож (используйте личные аккаунты для входа).
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Crisis and decree creators */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 animate-pulse-slow">
                    {/* Announce Crisis block */}
                    <div className="bg-[#1a1208]/90 border border-gold/20 rounded-lg p-5 shadow space-y-4">
                      <div className="flex items-center gap-1 border-b border-gold/10 pb-2">
                        <AlertTriangle className="w-4 h-4 text-red-light" />
                        <h4 className="font-display text-xs text-red-400 uppercase tracking-widest font-bold">
                          Объявить Беду Совета
                        </h4>
                      </div>

                      <form onSubmit={announceCrisis} className="space-y-3">
                        <textarea
                          id="crisis-text-area"
                          placeholder="Опишите кризис месяца глобального масштаба для всех бояр..."
                          value={crisisBody}
                          onChange={(e) => setCrisisBody(e.target.value)}
                          rows={3}
                          className="w-full bg-black border border-gold/15 rounded p-2 text-xs placeholder-parchment/30 text-parchment focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            className="bg-red-950/20 hover:bg-red-800 hover:text-white border border-red-700 text-red-300 text-[11px] font-display uppercase tracking-wider py-1 rounded flex-1 min-w-[120px] cursor-pointer"
                          >
                            Объявить беду ⚠️
                          </button>
                          <button
                            type="button"
                            onClick={handleGenerateCrisisAI}
                            disabled={isGeneratingCrisis}
                            className="bg-gold-dark/20 hover:bg-gold/30 border border-gold/30 text-gold-light text-[11px] font-display uppercase tracking-wider py-1 px-2.5 rounded cursor-pointer disabled:opacity-50"
                          >
                            {isGeneratingCrisis ? "🔮 Думаем..." : "🔮 Сгенерировать ИИ"}
                          </button>
                          {gameState.crisis && (
                            <button
                              type="button"
                              onClick={clearCrisis}
                              className="bg-black/45 border border-gold/20 hover:border-gold hover:text-ink hover:bg-gold text-gold-light text-[11px] font-display uppercase tracking-wider py-1 px-2.5 rounded cursor-pointer"
                            >
                              Очистить
                            </button>
                          )}
                        </div>
                      </form>
                    </div>

                    {/* Announce Official Decree to All */}
                    <div className="bg-[#1A1208]/90 border border-gold/20 rounded-lg p-5 shadow space-y-4">
                      <div className="flex items-center gap-1.5 border-b border-gold/10 pb-2">
                        <Scroll className="w-4 h-4 text-gold-light" />
                        <h4 className="font-display text-xs text-gold uppercase tracking-widest font-bold">
                          Официальный Декрет Совета
                        </h4>
                      </div>

                      <form onSubmit={sendOfficialMessage} className="space-y-3">
                        <textarea
                          id="decree-text-area"
                          placeholder="Текст официального декрета или новости королевства..."
                          value={officialText}
                          onChange={(e) => setOfficialText(e.target.value)}
                          rows={3}
                          className="w-full bg-black border border-gold/15 rounded p-2 text-xs placeholder-parchment/30 text-parchment focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="bg-gold-dark/30 hover:bg-gold border border-gold/30 hover:text-ink text-gold-light text-[11px] font-display uppercase tracking-wider py-1 rounded w-full cursor-pointer"
                        >
                          Опубликовать всем 🔊
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Create proposal panel */}
                  <div className="bg-[#1a1208]/90 border border-gold/15 rounded-lg p-5 shadow-md space-y-4">
                    <div className="flex items-center gap-1.5 border-b border-gold/10 pb-2">
                      <Plus className="w-4 h-4 text-gold" />
                      <h4 className="font-display text-xs text-gold uppercase tracking-widest font-bold">
                        Внести проект на голосование Совета
                      </h4>
                    </div>

                    <form onSubmit={createProposalGM} className="space-y-3">
                      <div>
                        <input
                          id="proposal-title-input"
                          type="text"
                          placeholder="Название законопроекта (например, Восстановление стен)"
                          value={newProposalTitle}
                          onChange={(e) => setNewProposalTitle(e.target.value)}
                          className="w-full bg-black border border-gold/15 rounded px-2.5 py-1 text-xs text-parchment placeholder-parchment/30 focus:outline-none"
                        />
                      </div>
                      <div>
                        <textarea
                          id="proposal-desc-input"
                          placeholder="Краткое описание сущности закона — влияние на фракции..."
                          value={newProposalDesc}
                          onChange={(e) => setNewProposalDesc(e.target.value)}
                          rows={2}
                          className="w-full bg-black border border-gold/15 rounded p-2 text-xs placeholder-parchment/30 text-parchment focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="bg-gold-dark/40 hover:bg-gold hover:text-ink border border-gold text-gold-light text-xs py-1 rounded font-display uppercase tracking-widest w-full cursor-pointer"
                      >
                        Выставить в палату заседаний 🏛
                      </button>
                    </form>
                  </div>
                </div>

                {/* Secret Actions list for GM to read and execute */}
                <div className="bg-[#1A1208]/90 border border-gold/15 rounded-lg p-5 shadow-lg space-y-4.5">
                  <div className="flex items-center justify-between border-b border-gold/10 pb-3">
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-4.5 h-4.5 text-gold" />
                      <h3 className="font-display text-[13px] text-gold tracking-widest uppercase">
                        Входящие Заговоры Бояр
                      </h3>
                    </div>
                    {gameState.secretActions.filter((sa) => !sa.masterRead).length > 0 && (
                      <span className="bg-red-700 text-white font-bold font-mono text-[9px] px-1.5 py-0.5 rounded-full shadow animate-pulse">
                        {gameState.secretActions.filter((sa) => !sa.masterRead).length} НОВЫХ
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {gameState.secretActions.map((action) => {
                      const originF = FACTIONS[action.faction] || { emoji: "🎲", name: action.faction };

                      return (
                        <div
                          key={action.id}
                          className={`p-3 rounded border text-xs text-left relative ${
                            action.masterRead
                              ? "bg-black/25 border-gold/10 opacity-70"
                              : "bg-purple-950/20 border-purple-500/40 shadow shadow-purple-950/30"
                          }`}
                        >
                          <div className="flex justify-between items-start gap-4 mb-2">
                            <span className="font-display text-[11px] text-purple-300 font-bold flex items-center gap-1.5 leading-none">
                              {originF.emoji} {action.playerName}
                              <ChevronRight className="w-3 h-3 text-gold-light" />
                              <strong className="text-gold uppercase tracking-wider">{action.typeName}</strong>
                            </span>
                            <span className="text-[9px] text-parchment/30 font-mono">
                              {new Date(action.timestamp).toLocaleTimeString("ru", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          <div className="space-y-1 block border-t border-gold/5 pt-1.5 select-text">
                            <div className="text-[10px] text-parchment/40 font-display uppercase tracking-wider">
                              Объект / Цель операции:
                            </div>
                            <p className="text-xs text-gold-light/95 font-semibold leading-tight">
                              {action.target}
                            </p>
                          </div>

                          <div className="space-y-1 block mt-2 select-text">
                            <div className="text-[10px] text-parchment/40 font-display uppercase tracking-wider">
                              Детализированный План заговорщика:
                            </div>
                            <p className="text-xs text-parchment-dark/90 leading-relaxed font-sans block whitespace-pre-line bg-black/35 p-2 rounded border border-gold/5 mt-0.5">
                              {action.details}
                            </p>
                          </div>

                          {/* Execute Actions controllers internally */}
                          <div className="mt-3 flex gap-2 border-t border-gold/5 pt-2 font-display select-none">
                            {!action.masterRead ? (
                              <button
                                onClick={() => markSecretActionRead(action.id)}
                                className="bg-purple-900 border border-purple-500 hover:bg-purple-500 text-purple-100 text-[10px] uppercase px-2.5 py-1 rounded cursor-pointer duration-150"
                              >
                                Рассмотрено ✓
                              </button>
                            ) : (
                              <span className="text-green-400 font-mono text-[10px] bg-green-950/20 border border-green-900/30 px-2 py-0.5 rounded capitalize">
                                В архиве ✓
                              </span>
                            )}
                            <button
                              onClick={() => deleteSecretActionGM(action.id)}
                              className="bg-black/30 border border-red-500/20 hover:border-red-500 text-red-400 text-[10px] uppercase px-2 py-1 rounded cursor-pointer duration-150 ml-auto"
                            >
                              Удалить
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {gameState.secretActions.length === 0 && (
                      <p className="text-xs text-parchment-dark/30 italic text-center py-10">
                        Игроки еще не отправляли заговоров в этой сессии.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ───── POPUPS AND MODALS ───── */}
      {/* 1. View Mail detail popup dialog Modal */}
      <AnimatePresence>
        {activeModalLetter && (
          <div
            onClick={() => setActiveModalLetter(null)}
            className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#1A1208] border border-gold/30 rounded-lg p-6 max-w-md w-full shadow-2xl relative"
            >
              <button
                onClick={() => setActiveModalLetter(null)}
                className="absolute top-4 right-4 text-gold-light/40 hover:text-gold text-lg cursor-pointer select-none"
              >
                ✕
              </button>

              <div className="space-y-4">
                <div className="border-b border-gold/15 pb-2">
                  <span className="text-[10px] font-display text-gold tracking-widest uppercase block mb-1">
                    {activeModalLetter.official ? "ОФИЦИАЛЬНЫЙ ДЕКРЕТ СОВЕТА" : "ПОСЛАНИЕ В ПАЛАТУ"}
                  </span>
                  <div className="flex justify-between items-baseline text-xs text-parchment/60">
                    <span>{activeModalLetter.fromName}</span>
                    <span>➔</span>
                    <span>{activeModalLetter.toName}</span>
                  </div>
                </div>

                <div className="bg-[#0C0804] border border-gold/5 p-4 rounded text-parchment text-base leading-relaxed leading-medium select-text max-h-[300px] overflow-y-auto block whitespace-pre-wrap font-sans">
                  {activeModalLetter.text}
                </div>

                <div className="text-[10px] text-parchment-dark/40 font-mono">
                  Запечатано: {new Date(activeModalLetter.timestamp).toLocaleString("ru")}
                </div>

                {/* Actions context on letters */}
                <div className="flex gap-2.5 pt-2 border-t border-parchment/5 font-display select-none">
                  {activeModalLetter.to === me.faction && !activeModalLetter.official && !activeModalLetter.published && (
                    <button
                      onClick={() => publishLetter(activeModalLetter)}
                      className="bg-gold-dark text-gold-light border border-gold/40 hover:bg-gold hover:text-ink text-xs px-3.5 py-1.5 rounded uppercase font-semibold duration-150 flex-1 cursor-pointer"
                    >
                      🔊 Обнародовать всему Совету
                    </button>
                  )}
                  <button
                    onClick={() => setActiveModalLetter(null)}
                    className="bg-black/45 border border-gold/15 text-parchment hover:border-gold text-xs px-3.5 py-1.5 rounded uppercase font-semibold duration-150 cursor-pointer"
                  >
                    Закрыть Ларь
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. Configure dialog model for submitting Secret Actions */}
      <AnimatePresence>
        {draftSecretActionType && (
          <div
            onClick={() => setDraftSecretActionType(null)}
            className="fixed inset-0 bg-black/95 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#1A1208] border border-gold/30 rounded-lg p-6 max-w-lg w-full shadow-2xl relative"
            >
              <button
                onClick={() => setDraftSecretActionType(null)}
                className="absolute top-4 right-4 text-gold-light/40 hover:text-gold text-lg cursor-pointer"
              >
                ✕
              </button>

              <div className="space-y-4">
                <div className="border-b border-gold/15 pb-2 flex gap-2 items-center">
                  <span className="text-2xl">{draftSecretActionType.icon}</span>
                  <div>
                    <h4 className="font-display text-sm tracking-wide text-gold uppercase font-bold leading-none">
                      Тайная Операция: {draftSecretActionType.name}
                    </h4>
                    <span className="text-[10px] text-purple-300 font-mono block mt-1">{draftSecretActionType.cost}</span>
                  </div>
                </div>

                <p className="text-xs text-parchment-dark/75 leading-relaxed bg-[#0C0804] p-2.5 rounded border border-gold/5 select-none">
                  {draftSecretActionType.desc}
                </p>

                <form onSubmit={submitSecretAction} className="space-y-4 text-xs font-display">
                  <div>
                    <label className="block text-gold-light/80 text-[10px] uppercase mb-1 font-display tracking-widest">
                      Цель операции / Регион / Лорд
                    </label>
                    <input
                      id="secret-target-input"
                      type="text"
                      placeholder="Пример: Лорд Кассиус Судья или Купеческая биржа столицы..."
                      value={secretActionTarget}
                      onChange={(e) => setSecretActionTarget(e.target.value)}
                      className="w-full bg-black border border-gold/20 rounded px-2.5 py-1.5 text-parchment focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400 transition"
                    />
                  </div>

                   <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-gold-light/80 text-[10px] uppercase font-display tracking-widest">
                        Действия лазутчиков (Опишите подробный план)
                      </label>
                      {secretActionDetails.trim().length > 0 && (
                        <button
                          id="secret-beautify-btn-ai"
                          type="button"
                          onClick={handleBeautifySecretAction}
                          disabled={isBeautifying}
                          className="text-[9px] text-purple-300 hover:text-purple-100 flex items-center gap-1 px-1.5 py-0.5 rounded border border-purple-500/20 bg-purple-950/10 hover:bg-purple-950/30 transition cursor-pointer disabled:opacity-50"
                        >
                          {isBeautifying ? (
                            <>
                              <span className="animate-pulse">🔮</span> Писарь строчит...
                            </>
                          ) : (
                            <>
                              <span>🔮</span> Писарь: Составить план
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <textarea
                      id="secret-details-area"
                      placeholder="Опишите, как действуют ваши шпионы. Это описание прочтёт Мастер и определит успех согласно кубикам или аргументам..."
                      value={secretActionDetails}
                      onChange={(e) => setSecretActionDetails(e.target.value)}
                      rows={5}
                      className="w-full bg-black border border-gold/20 rounded p-2.5 text-sm text-parchment focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400 transition leading-relaxed resize-y font-sans"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2 border-t border-gold/5 select-none font-display">
                    <button
                      type="submit"
                      className="bg-purple-950/40 hover:bg-purple-700 border border-purple-500/50 hover:border-purple-400 text-purple-200 text-xs px-3.5 py-1.5 rounded uppercase font-semibold duration-150 flex-1 cursor-pointer"
                    >
                      Отдать секретный приказ 🗡
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftSecretActionType(null)}
                      className="bg-black/45 border border-gold/15 text-parchment hover:border-gold text-xs px-3.5 py-1.5 rounded uppercase font-semibold duration-150 cursor-pointer"
                    >
                      Отменить
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. Global Toasts Floating container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`p-3 rounded text-sm shadow-xl font-sans border flex items-center gap-2 text-parchment bg-[#1A1208]/95 max-w-xs ${
              t.type === "success"
                ? "border-green-500/50 shadow-green-950/20"
                : t.type === "error"
                ? "border-red-500/50 shadow-red-950/20 text-red-100"
                : "border-gold/30 shadow-gold/10"
            }`}
          >
            {t.type === "success" && <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />}
            {t.type === "error" && <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />}
            {t.type === "info" && <Sparkles className="w-4 h-4 text-gold flex-shrink-0" />}
            <span>{t.msg}</span>
          </div>
        ))}
      </div>

      {/* 4. Interactive Tutorial Scroll Modal */}
      <AnimatePresence>
        {showTutorial && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-[#1C140A] border-2 border-gold/40 rounded-xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative overflow-hidden text-left"
            >
              {/* Decorative gilded corner accents */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-gold/30 rounded-tl-lg pointer-events-none" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-gold/30 rounded-tr-lg pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-gold/30 rounded-bl-lg pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-gold/30 rounded-br-lg pointer-events-none" />

              <div className="space-y-6">
                {/* Header indicators */}
                <div className="flex justify-between items-center border-b border-gold/15 pb-3">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-gold animate-pulse" />
                    <span className="font-display tracking-[0.1em] text-xs font-bold text-gold uppercase">
                      Манускрипт Посвящения Лорда
                    </span>
                  </div>
                  <span className="text-[11px] text-gold-light/40 font-mono">
                    {tutorialStep + 1} / {tutorialSteps.length}
                  </span>
                </div>

                {/* Content body */}
                <div className="space-y-3.5">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-gold tracking-wide leading-tight">
                    {tutorialSteps[tutorialStep].title}
                  </h3>
                  <p className="text-sm text-parchment/80 leading-relaxed font-sans bg-[#0F0A05] p-4 rounded border border-gold/10 whitespace-pre-line">
                    {tutorialSteps[tutorialStep].desc}
                  </p>
                </div>

                {/* Step Indicators */}
                <div className="flex justify-center gap-1.5 py-1">
                  {tutorialSteps.map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === tutorialStep ? "w-6 bg-gold" : "w-1.5 bg-gold/25"
                      }`}
                    />
                  ))}
                </div>

                {/* Action Controls */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2 font-display select-none">
                  <button
                    type="button"
                    onClick={handleSkipTutorial}
                    className="px-4 py-2 bg-transparent text-parchment/60 hover:text-red-300 border border-gold/10 hover:border-red-900/40 rounded text-xs uppercase font-medium duration-150 transition cursor-pointer order-2 sm:order-1"
                  >
                    Пропустить обучение
                  </button>
                  <button
                    type="button"
                    onClick={handleNextTutorial}
                    className="flex-1 px-5 py-2.5 bg-gradient-to-r from-gold-dark to-gold text-ink font-bold text-xs uppercase tracking-wider rounded shadow hover:brightness-110 active:scale-[0.98] transition cursor-pointer order-1 sm:order-2 text-center"
                  >
                    {tutorialSteps[tutorialStep].actionText}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. Glorious Achievement Celebration Popup (Toast Alert) */}
      <AnimatePresence>
        {lastUnlockedAchievement && (
          <motion.div
            initial={{ opacity: 0, y: -100, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.9, transition: { duration: 0.2 } }}
            className="fixed top-20 right-4 sm:right-6 z-50 bg-gradient-to-b from-[#2E1F0E] to-[#1C1207] border-2 border-gold/60 p-4 rounded-xl shadow-2xl shadow-gold/25 max-w-sm w-full select-none"
          >
            {/* Ambient gold glow backplate */}
            <div className="absolute inset-0 bg-gold/5 blur-xl rounded-xl pointer-events-none" />
            
            <div className="relative flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-2xl flex-shrink-0 animate-pulse">
                🏆
              </div>

              <div className="space-y-0.5 flex-1 text-left">
                <span className="text-[10px] font-display text-gold tracking-widest font-extrabold uppercase block">
                  ✨ Достижение Открыто! ✨
                </span>
                <h4 className="font-display text-xs font-bold text-gold-light tracking-wide">
                  {lastUnlockedAchievement.title}
                </h4>
                <p className="text-[11px] text-parchment-dark leading-tight font-sans">
                  {lastUnlockedAchievement.desc}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setLastUnlockedAchievement(null)}
                className="text-gold-light/40 hover:text-gold-light text-xs font-mono p-1 leading-none rounded transition duration-150 cursor-pointer self-start"
              >
                ✕
              </button>
            </div>
            {/* Miniature shiny baseline indicator */}
            <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-gold/50 to-transparent mt-3" />
          </motion.div>
        )}
      </AnimatePresence>
      {/* 6. Custom Confirmation Modal */}
      <AnimatePresence>
        {appConfirmModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#1C1208] border-2 border-gold/45 rounded-xl p-6 max-w-sm w-full shadow-2xl relative"
            >
              <div className="absolute top-0 right-0 w-16 h-16 border-t border-r border-gold/15 pointer-events-none rounded-tr-xl" />
              <div className="absolute bottom-0 left-0 w-16 h-16 border-b border-l border-gold/15 pointer-events-none rounded-bl-xl" />
              
              <h3 className={`font-serif text-[17px] font-bold mb-2 ${appConfirmModal.isDanger ? "text-red-400" : "text-gold"}`}>
                {appConfirmModal.title}
              </h3>
              <p className="text-xs text-parchment-dark/80 mb-5 leading-relaxed">
                {appConfirmModal.message}
              </p>
              
              <div className="flex gap-3 justify-end text-xs">
                <button
                  type="button"
                  onClick={() => setAppConfirmModal(null)}
                  className="px-4 py-2 bg-stone-900 border border-gold/25 hover:bg-stone-850 text-gold-light/80 font-display tracking-wider uppercase rounded duration-150 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={appConfirmModal.onConfirm}
                  className={`px-4 py-2 font-display tracking-wider uppercase rounded duration-150 cursor-pointer ${
                    appConfirmModal.isDanger 
                      ? "bg-red-950/80 border border-red-500/50 text-red-200 hover:bg-red-900/60"
                      : "bg-[#4C3B14] border border-gold text-gold-light hover:bg-[#5E4C1C]"
                  }`}
                >
                  Подтвердить
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation Bar (Visible only on mobile devices) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0A0703]/95 border-t border-gold/20 z-50 px-2 py-1.5 flex justify-around items-center backdrop-blur-md shadow-2xl">
        {[
          { id: "overview", label: "Обзор", icon: Crown },
          { id: "dossier", label: "Досье", icon: BookOpen },
          { 
            id: "letters", 
            label: "Письма", 
            icon: Mail, 
            badge: countMyUnreadLetters() 
          },
          { id: "council", label: "Совет", icon: Users },
          { id: "laws", label: "Законы", icon: Scroll },
          { id: "secrets", label: "Тайны", icon: Shield },
          { id: "rumors", label: "Слухи", icon: Flame },
          ...(isMaster ? [{ id: "master", label: "Мастер", icon: Settings }] : []),
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1 relative text-[10px] tracking-tight font-display duration-100 ${
                isActive ? "text-gold font-bold scale-105" : "text-gold-light/45"
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 mb-0.5 duration-100 ${isActive ? "stroke-[2]" : "stroke-[1.5]"}`} />
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[8px] font-extrabold px-1 py-0.2 rounded-full leading-none min-w-[15px] text-center">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[9px] transform scale-90 sm:scale-100">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
