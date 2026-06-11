import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Crown, 
  Sparkles, 
  Trophy, 
  RotateCcw, 
  FileText, 
  CheckCircle, 
  LogOut, 
  Award, 
  TrendingUp, 
  DollarSign, 
  Users, 
  ArrowLeft,
  Scroll,
  Loader2
} from "lucide-react";
import { GameState, PlayerState } from "../types";
import { FACTIONS } from "../constants";

interface FinaleViewProps {
  gameState: GameState;
  me: { name: string; faction: string } | null;
  setMe: (me: { name: string; faction: string } | null) => void;
  triggerSave: (newState: GameState) => void;
  logEvent: (text: string, currentLog: string[]) => string[];
  addToast: (msg: string, type: "success" | "error" | "info") => void;
  toasts: Array<{ id: string; msg: string; type: "success" | "error" | "info" }>;
}

export default function FinaleView({
  gameState,
  me,
  setMe,
  triggerSave,
  logEvent,
  addToast,
  toasts
}: FinaleViewProps) {
  const isMaster = me?.faction === "master";

  const [draftContent, setDraftContent] = useState(gameState.finale?.content || "");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [activeTab, setActiveTab] = useState<"narrative" | "scoreboard">("narrative");
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    isDanger?: boolean;
  } | null>(null);

  // Keep draft content synchronized with DB content in case of external changes
  useEffect(() => {
    if (gameState.finale?.content && !isGenerating) {
      setDraftContent(gameState.finale.content);
    }
  }, [gameState.finale?.content]);

  const handleGenerateAI = async () => {
    setIsGenerating(true);
    setGenerateError("");
    try {
      const res = await fetch("/api/generate-finale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          players: gameState.players,
          eventLog: gameState.eventLog,
          proposals: gameState.proposals,
          secretActions: gameState.secretActions,
        }),
      });
      if (!res.ok) {
        throw new Error("Не удалось получить ответ от сервера летописей.");
      }
      const data = await res.json();
      if (data && data.finaleText) {
        setDraftContent(data.finaleText);
        addToast("Великий ИИ-архивариус успешно соткал финальную повесть!", "success");
      } else {
        throw new Error("Хроники пусты. Попробуйте еще раз.");
      }
    } catch (err: any) {
      console.error(err);
      setGenerateError(err.message || "Генерация прервана по техническим причинам.");
      addToast("Ошибка при сложении эпитафии эпохи.", "error");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublishFinale = () => {
    if (!draftContent.trim()) {
      addToast("Сначала заполните или сгенерируйте текст финала.", "error");
      return;
    }

    setConfirmModal({
      title: "Скрепить Манифест Скрепной Печатью",
      message: "Вы уверены, что хотите запечатать и опубликовать этот финал? Игра будет официально остановлена для всех вельмож, и они увидят летопись эпохи.",
      onConfirm: () => {
        const updatedLog = logEvent("Мастер игры официально огласил Великий Дескрипт и завершил Синод Эрландии!", gameState.eventLog);
        triggerSave({
          ...gameState,
          eventLog: updatedLog,
          finale: {
            status: "completed",
            writtenBy: draftContent.includes("ИИ-летописец") ? "ai" : "master",
            content: draftContent,
          }
        });
        addToast("Грандиозный финал официально опубликован!", "success");
        setConfirmModal(null);
      }
    });
  };

  const handleCancelFinale = () => {
    setConfirmModal({
      title: "Отменить Фазу Финала?",
      message: "Действительно отменить фазу финала и вернуться к залу заседаний за 3 месяц? Все залы будут вновь открыты.",
      onConfirm: () => {
        const updatedLog = logEvent("Мастер игры передумал завершать заседание и вернул Совет в зал заседаний.", gameState.eventLog);
        const newState = { ...gameState };
        delete newState.finale;
        newState.currentMonth = 3;
        newState.currentPhaseIdx = 5; // Phase Results of Month 3
        newState.eventLog = updatedLog;
        triggerSave(newState);
        addToast("Фаза финалов аннулирована. Работа Совета возобновлена.", "info");
        setConfirmModal(null);
      }
    });
  };

  const handleResetBoard = () => {
    setConfirmModal({
      title: "🚨 ПОЛНЫЙ СБРОС СЕРВЕРА ИГРЫ",
      message: "ВНИМАНИЕ: Это необратимое действие! Все государственные казначейства, игроки, секретные действия, декреты и письма во дворце будут безвозвратно стёрты. Игрокам придётся регистрировать лордов заново.",
      isDanger: true,
      onConfirm: () => {
        const INITIAL_STATE = {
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
          eventLog: [
            `Начата новая эпоха великого Совета Эрландии! Займите свои места во дворце.`
          ],
        };
        triggerSave(INITIAL_STATE);
        addToast("Королевская доска полностью обнулена. Зал ожидает новых лордов!", "success");
        setConfirmModal(null);
      }
    });
  };

  const handleLogoutLocal = () => {
    setConfirmModal({
      title: "Покинуть Дворец?",
      message: "Вы уверены, что хотите выйти из дворца в главное меню?",
      onConfirm: () => {
        localStorage.removeItem("erlandia_me");
        setMe(null);
        addToast("Вы покинули дворец. Благодарим за великую игру!", "info");
        setConfirmModal(null);
      }
    });
  };

  // Scoreboard Calculations
  const getFactionsSorted = () => {
    if (!gameState.players) return [];
    return Object.entries(gameState.players).map(([key, p]) => ({
      key,
      ...p,
      score: (p.gold || 0) + (p.influence || 0) * 3 + (p.reputation || 0) * 2
    })).sort((a, b) => b.score - a.score);
  };

  const sortedFactions = getFactionsSorted();

  return (
    <div className="min-h-screen bg-[#0A0703]/98 text-parchment font-sans relative overflow-hidden select-none pb-24">
      {/* Decorative radial background light */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-[radial-gradient(rgba(201,168,76,0.035)_0%,transparent_70%)] pointer-events-none rounded-full blur-3xl z-0" />
      
      {/* Interactive Symmetrical Overlay Grid */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(201,168,76,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(201,168,76,0.015)_1px,transparent_1px)] bg-[size:40px_40px] z-0" />

      {/* Header Panel */}
      <header className="sticky top-0 z-40 bg-[#070502]/95 border-b border-gold/15 shadow-xl shadow-black/80 backdrop-blur-sm relative">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Crown className="w-7 h-7 text-gold animate-[pulse_4s_infinite]" />
            <div className="flex flex-col">
              <span className="font-display tracking-[0.2em] font-extrabold text-gold text-base">
                СВЯЩЕННЫЙ ЗОЛОТОЙ ФИНАЛ
              </span>
              <span className="text-[10px] text-gold-light/40 font-display tracking-widest uppercase">
                Заседание завершено · Подведение Итогов
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {me && (
              <span className="px-3 py-1 bg-gold-dark/15 border border-gold/20 rounded text-xs text-gold-light font-display">
                {isMaster ? "🎲 Мастер Игры" : `👑 ${me.name}`}
              </span>
            )}
            <button
              onClick={handleLogoutLocal}
              className="px-2.5 py-1 bg-red-950/25 hover:bg-red-900/40 border border-red-500/30 rounded text-xs text-red-300 font-display flex items-center gap-1.5 duration-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Выйти</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-8 relative z-10">
        
        {/* Status Indicator Bar */}
        <div className="mb-8 p-4 bg-[#140E06]/90 border border-gold/25 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg shadow-black/50">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-gold animate-ping" />
            <div>
              <h2 className="text-sm font-display text-gold uppercase tracking-wider font-bold">
                {gameState.finale?.status === "writing" ? "✍️ Синод Слагает Кодекс" : "☦ Великий Манифест Скреплён Печатью"}
              </h2>
              <p className="text-xs text-parchment-dark/70 mt-0.5 max-w-lg">
                {gameState.finale?.status === "writing"
                  ? "Советники покинули палаты. Мастер игры собирает ведомости, чтобы скрепить вердикт прошедших трех месяцев."
                  : "Текст финала утвержден. Ознакомьтесь с итогами вашей политической карьеры, великими свершениями и судьбой Эрландии."}
              </p>
            </div>
          </div>

          {/* Tab selector for completed status */}
          {gameState.finale?.status === "completed" && (
            <div className="flex bg-gold-dark/10 border border-gold/30 rounded p-1">
              <button
                onClick={() => setActiveTab("narrative")}
                className={`px-4 py-1.5 text-xs font-display uppercase tracking-widest rounded duration-150 ${activeTab === "narrative" ? "bg-gold text-ink font-bold" : "text-gold-light/60 hover:text-gold"}`}
              >
                📜 Летопись
              </button>
              <button
                onClick={() => setActiveTab("scoreboard")}
                className={`px-4 py-1.5 text-xs font-display uppercase tracking-widest rounded duration-150 ${activeTab === "scoreboard" ? "bg-gold text-ink font-bold" : "text-gold-light/60 hover:text-gold"}`}
              >
                🏆 Совет Стояния
              </button>
            </div>
          )}
        </div>

        {/* ==================================== */}
        {/* VIEW 1: FINALE IN WRITING STATE      */}
        {/* ==================================== */}
        {gameState.finale?.status === "writing" && (
          <div className="space-y-8">
            
            {/* Master Control Panel */}
            {isMaster ? (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#1C1309]/95 border-2 border-gold/45 rounded-xl p-6 sm:p-8 shadow-2xl space-y-6 relative"
              >
                <div className="absolute top-0 right-0 w-24 h-24 border-t-2 border-r-2 border-gold/15 rounded-tr pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-24 h-24 border-b-2 border-l-2 border-gold/15 rounded-bl pointer-events-none" />

                <div className="border-b border-gold/10 pb-4">
                  <h3 className="font-serif text-2xl text-gold tracking-wide">Кабинет Мастера: Написание Финала саги</h3>
                  <p className="text-xs text-parchment-dark/60 mt-1">
                    Сгенерируйте эпическую развязку через ИИ или напишите её от руки. По завершению опубликуйте манифест.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleGenerateAI}
                    disabled={isGenerating}
                    className="flex-1 min-w-[200px] bg-gold border border-gold hover:bg-gold-light text-ink font-display font-medium tracking-wide py-3 px-5 rounded shadow-lg duration-150 flex items-center justify-center gap-2 text-sm disabled:opacity-40"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Летописец собирает свитки...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>🤖 Сочинить ИИ Финал (Рекомендовано)</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleCancelFinale}
                    disabled={isGenerating}
                    className="bg-stone-900 hover:bg-stone-850 border border-gold/25 text-gold-light/80 text-sm font-display px-4 py-2 rounded duration-150 flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Вернуться к Созыву</span>
                  </button>
                </div>

                {generateError && (
                  <div className="text-red-400 bg-red-950/20 border border-red-900/50 p-3 rounded text-xs select-text">
                    ⚠️ Ошибка компиляции ИИ: {generateError}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-gold text-xs uppercase tracking-wider font-display font-bold">
                    Текст Свода Финала (Поддерживает Markdown Абзацы)
                  </label>
                  <textarea
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                    placeholder="Напишите грандиозное завершение или нажмите кнопку ИИ генератора выше..."
                    className="w-full h-80 bg-[#120B05]/95 border border-gold/30 rounded p-4 text-parchment placeholder-parchment/30 font-serif leading-relaxed text-base focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold select-text"
                    disabled={isGenerating}
                  />
                  <span className="text-[11px] text-parchment-dark/40 italic block">
                    Вы можете свободно форматировать текст, расписывать союзы, триумфы бояр и последствия кризисов.
                  </span>
                </div>

                <div className="pt-4 border-t border-gold/10 flex justify-end gap-3">
                  <button
                    onClick={handlePublishFinale}
                    disabled={isGenerating || !draftContent.trim()}
                    className="w-full sm:w-auto bg-[#4C3B14] hover:bg-[#5E4C1C] border border-gold text-gold-light font-display font-bold text-xs uppercase tracking-widest py-3.5 px-6 rounded shadow duration-150 flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>📢 Скрепить Свиток и Завершить Игру</span>
                  </button>
                </div>

              </motion.div>
            ) : (
              /* Player Waiting Area */
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-[#120B05]/90 border border-gold/15 rounded-xl p-8 text-center space-y-6 shadow-2xl relative"
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-gold/[0.01] rounded-full blur-2xl flex-shrink-0" />
                <Scroll className="w-16 h-16 text-gold/30 mx-auto animate-[pulse_2.5s_infinite] stroke-[1]" />
                
                <div className="space-y-2 max-w-md mx-auto">
                  <h3 className="font-serif text-2xl text-gold-light">Слово Мастера запечатывается...</h3>
                  <p className="text-sm text-parchment-dark/65 leading-relaxed font-sans">
                    3-месячный цикл Совета исчерпан. Дипломатические курьеры прекратили скакать, ассасины сложили клинки. Мастер игры слагает финальный указ, собирая все ваши триумфы воедино.
                  </p>
                </div>

                <div className="p-4 bg-gold-dark/5 border border-gold/10 rounded-lg max-w-sm mx-auto text-left space-y-2">
                  <span className="text-[10px] text-gold tracking-wider uppercase font-display block text-center border-b border-gold/10 pb-1 mb-2 font-bold">Последние события в хрониках</span>
                  <div className="max-h-32 overflow-y-auto text-[11px] font-mono text-parchment-dark/50 space-y-1.5 leading-normal pr-1">
                    {gameState.eventLog && gameState.eventLog.slice(-5).reverse().map((log, lIdx) => (
                      <div key={lIdx} className="truncate">
                        {log}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-center items-center gap-2 text-xs text-gold/30">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="font-display uppercase tracking-widest">Ожидайте оглашения вердикта...</span>
                </div>
              </motion.div>
            )}

            {/* General standings Preview during compiling */}
            <div className="bg-[#120B05]/50 border border-gold/10 rounded-lg p-5">
              <h4 className="text-xs uppercase tracking-wider text-gold font-display font-bold mb-4">Статистика лордов к концу Совета</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(gameState.players || {}).map(([key, p]) => (
                  <div key={key} className="flex items-center justify-between border-b border-gold/5 pb-2.5 text-xs">
                    <span className="font-semibold text-gold-light">
                      {FACTIONS[key]?.emoji || "👤"} {FACTIONS[key]?.name || key}
                    </span>
                    <div className="flex gap-3 text-parchment-dark text-[11px]">
                      <span>💰 {p.gold || 0}</span>
                      <span>👑 {p.influence || 0}</span>
                      <span>⭐ {p.reputation || 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ==================================== */}
        {/* VIEW 2: FINALE COMPLETED STATE        */}
        {/* ==================================== */}
        {gameState.finale?.status === "completed" && (
          <AnimatePresence mode="wait">
            
            {/* COMPONENT: NARRATIVE SCREEN */}
            {activeTab === "narrative" && (
              <motion.div
                key="narrative"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="bg-[#1D1409]/95 border-2 border-gold/40 rounded-xl p-6 sm:p-12 shadow-2xl relative space-y-6"
              >
                {/* Vintage corners and watermarks */}
                <div className="absolute top-0 left-0 w-20 h-20 border-t-2 border-l-2 border-gold/15 rounded-tl pointer-events-none" />
                <div className="absolute top-0 right-0 w-20 h-20 border-t-2 border-r-2 border-gold/15 rounded-tr pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-20 h-20 border-b-2 border-l-2 border-gold/15 rounded-bl pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-20 h-20 border-b-2 border-r-2 border-gold/15 rounded-br pointer-events-none" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gold/[0.012] rounded-full blur-3xl pointer-events-none" />

                <div className="text-center pb-6 border-b border-gold/10 relative">
                  <div className="w-14 h-14 bg-gold-dark/15 border border-gold rounded-full flex items-center justify-center mx-auto mb-3">
                    <Crown className="w-7 h-7 text-gold" />
                  </div>
                  <h1 className="font-serif text-3xl text-gold tracking-wide uppercase">ВЕЛИКИЙ МАНИФЕСТ СОВЕТА</h1>
                  <p className="text-[10px] text-gold-light/40 tracking-[0.2em] font-display uppercase mt-1">Окончание {gameState.currentSeason} Сезона Синода Эрландии</p>
                </div>

                {/* Main scroll content with majestic font scaling */}
                <div className="font-serif text-parchment-dark text-base sm:text-lg space-y-6 leading-relaxed select-text tracking-wide text-left whitespace-pre-line border-b border-gold/10 pb-8 mb-8">
                  {gameState.finale.content}
                </div>

                <div className="text-center font-display text-[10px] text-gold/30 tracking-[0.3em] uppercase flex items-center justify-center gap-2">
                  <span>☦ Завещание Скреплено Королевским Сигилом и Клятвой ☦</span>
                </div>
              </motion.div>
            )}

            {/* COMPONENT: SCOREBOARD / STANDINGS */}
            {activeTab === "scoreboard" && (
              <motion.div
                key="scoreboard"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                
                {/* Standings list */}
                <div className="bg-[#120B05]/95 border border-gold/15 rounded-xl p-6 shadow-2xl space-y-5">
                  <h3 className="text-lg font-serif text-gold flex items-center gap-2 border-b border-gold/10 pb-3">
                    <Trophy className="w-5 h-5 text-gold" />
                    <span>Итоговая Таблица Положения Фракций</span>
                  </h3>

                  <div className="space-y-4">
                    {sortedFactions.map((f, i) => {
                      const factionInfo = FACTIONS[f.key] || { name: f.key, emoji: "👤", color: "#FF0000" };
                      const isWinner = i === 0;

                      return (
                        <div
                          key={f.key}
                          className={`relative border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 duration-300 ${
                            isWinner
                              ? "bg-gold/10 border-gold shadow-lg shadow-amber-950/20"
                              : "bg-[#181006]/80 border-gold/10"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-display font-black border ${
                              isWinner ? "bg-gold text-ink border-gold" : "bg-gold-dark/10 border-gold/20 text-gold-light"
                            }`}>
                              {i + 1}
                            </div>
                            
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-serif text-lg font-bold text-parchment transition">
                                  {factionInfo.emoji} {factionInfo.name}
                                </span>
                                {isWinner && (
                                  <span className="bg-gold text-dark text-[9px] uppercase font-display font-black px-1.5 py-0.5 rounded tracking-wider">
                                    Триумфатор
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-parchment-dark/50 block mt-0.5">Лорд Регент: {f.name}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-6">
                            <div className="grid grid-cols-3 gap-4 text-center">
                              <div>
                                <span className="text-[10px] text-parchment-dark/40 tracking-wider font-display uppercase block">Золото</span>
                                <span className="text-xs font-mono text-gold font-bold">💰 {f.gold || 0}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-parchment-dark/40 tracking-wider font-display uppercase block">Влияние</span>
                                <span className="text-xs font-mono text-cyan-400 font-bold">👑 {f.influence || 0}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-parchment-dark/40 tracking-wider font-display uppercase block">Репутация</span>
                                <span className="text-xs font-mono text-green-400 font-bold">⭐ {f.reputation || 0}</span>
                              </div>
                            </div>

                            <div className="border-l border-gold/10 pl-6 text-right">
                              <span className="text-[9px] text-parchment-dark/40 tracking-wider font-display uppercase block">Итоговый Счёт</span>
                              <span className="text-sm font-display font-medium text-gold">{f.score}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Faction Quests and Achievements Standings */}
                <div className="bg-[#120B05]/40 border border-gold/10 rounded-xl p-5 shadow-lg space-y-4">
                  <h4 className="text-xs uppercase tracking-widest text-gold font-display font-bold border-b border-gold/5 pb-2">📜 Тайные поручения Синода</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {Object.entries(gameState.players || {}).map(([key, p]) => (
                      <div key={key} className="bg-[#120B05]/60 border border-gold/5 rounded p-3.5 space-y-2 text-xs">
                        <div className="flex justify-between items-center border-b border-gold/5 pb-2">
                          <span className="font-serif text-gold-light">{FACTIONS[key]?.emoji} {FACTIONS[key]?.name}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded uppercase font-display font-semibold tracking-wider ${
                            p.secretQuest?.completed ? "bg-green-950 text-green-400 border border-green-500/30" : "bg-red-950/40 text-red-400 border border-red-900/30"
                          }`}>
                            {p.secretQuest?.completed ? "Успешно выполнено" : "Провалено / Не завершено"}
                          </span>
                        </div>
                        {p.secretQuest && (
                          <div className="space-y-1">
                            <span className="font-serif block text-parchment/80 font-semibold">{p.secretQuest.title}</span>
                            <span className="text-parchment-dark/65 leading-relaxed text-[11px] block">{p.secretQuest.desc}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

              </motion.div>
            )}

            {/* Master administrative panel for final stage reset */}
            {isMaster && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-red-950/10 border border-red-500/20 rounded-xl p-6 shadow-xl space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-display text-red-300 uppercase tracking-wider font-bold">Сброс Игрового Мира</h4>
                    <p className="text-xs text-red-200/50 mt-1">
                      Вы можете очистить доску и обнулить базу. Все игроки автоматически перезайдут на экран регистрации лордов для следующего созыва Совета.
                    </p>
                  </div>
                  <button
                    onClick={handleResetBoard}
                    className="w-full sm:w-auto bg-red-950/60 hover:bg-red-900/80 border border-red-500/30 text-red-200 text-xs font-display font-medium uppercase tracking-widest py-3 px-5 rounded duration-150 flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4 animate-spin-slow" />
                    <span>Обнулить Кабинет и Начать Заново</span>
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        )}

      </main>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {confirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#1C1208] border-2 border-gold/40 rounded-xl p-6 max-w-md w-full shadow-2xl relative"
            >
              <div className="absolute top-0 right-0 w-16 h-16 border-t border-r border-gold/10 pointer-events-none rounded-tr-xl" />
              <div className="absolute bottom-0 left-0 w-16 h-16 border-b border-l border-gold/10 pointer-events-none rounded-bl-xl" />
              
              <h3 className={`font-serif text-lg font-bold mb-3 ${confirmModal.isDanger ? "text-red-400" : "text-gold"}`}>
                {confirmModal.title}
              </h3>
              <p className="text-sm text-parchment-dark/80 mb-6 leading-relaxed">
                {confirmModal.message}
              </p>
              
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmModal(null)}
                  className="px-4 py-2 bg-stone-900 border border-gold/25 hover:bg-stone-850 text-gold-light/80 text-xs font-display tracking-wider uppercase rounded duration-150 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={confirmModal.onConfirm}
                  className={`px-4 py-2 text-xs font-display tracking-wider uppercase rounded duration-150 cursor-pointer ${
                    confirmModal.isDanger 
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

      {/* Global Toast Alerts Container */}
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
            {t.type === "error" && <Trophy className="w-4 h-4 text-red-405 flex-shrink-0" />}
            {t.type === "info" && <Sparkles className="w-4 h-4 text-gold flex-shrink-0" />}
            <span>{t.msg}</span>
          </div>
        ))}
      </div>

    </div>
  );
}
