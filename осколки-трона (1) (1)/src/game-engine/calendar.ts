/**
 * Deterministic campaign calendar for «Осколки трона».
 * Rules: 3 seasons × 3 months; each month has six table-play phases.
 * This module is pure: it never performs political decisions or resolves intrigue.
 */
export const SEASONS_PER_CAMPAIGN = 3;
export const MONTHS_PER_SEASON = 3;
export const TOTAL_MONTHS = SEASONS_PER_CAMPAIGN * MONTHS_PER_SEASON;

export const MONTH_PHASES = [
  "crisis",
  "council",
  "letters-and-voting",
  "epata",
  "final-mail-room",
  "month-results",
] as const;

export type MonthPhase = (typeof MONTH_PHASES)[number];

export interface CalendarState {
  currentPhaseIdx: number;
  currentMonth: number;
  currentSeason: number;
  players: Record<string, { actionsLeft: number; votedProposals?: string[] }>;
  eventLog: string[];
  campaignCompleted?: boolean;
}

export interface CalendarTransition {
  state: CalendarState;
  advancedMonth: boolean;
  seasonEnded: boolean;
  campaignEnded: boolean;
}

export function getSeasonForMonth(month: number): number {
  if (!Number.isInteger(month) || month < 1 || month > TOTAL_MONTHS) {
    throw new RangeError(`Month must be an integer from 1 to ${TOTAL_MONTHS}`);
  }
  return Math.floor((month - 1) / MONTHS_PER_SEASON) + 1;
}

export function getMonthInSeason(month: number): number {
  getSeasonForMonth(month);
  return ((month - 1) % MONTHS_PER_SEASON) + 1;
}

export function getMonthPhase(index: number): MonthPhase {
  if (!Number.isInteger(index) || index < 0 || index >= MONTH_PHASES.length) {
    throw new RangeError(`Phase index must be from 0 to ${MONTH_PHASES.length - 1}`);
  }
  return MONTH_PHASES[index];
}

/**
 * Advances exactly one phase. Action allowances are restored only when a new
 * month begins. At the end of month nine the campaign is marked complete and
 * the state remains on the final results phase.
 */
export function advanceCalendar(state: CalendarState): CalendarTransition {
  if (state.campaignCompleted) {
    return { state: clone(state), advancedMonth: false, seasonEnded: false, campaignEnded: true };
  }
  if (!Number.isInteger(state.currentMonth) || state.currentMonth < 1 || state.currentMonth > TOTAL_MONTHS) {
    throw new RangeError(`Current month must be from 1 to ${TOTAL_MONTHS}`);
  }
  getMonthPhase(state.currentPhaseIdx);

  const next = clone(state);
  next.eventLog = [...(state.eventLog ?? [])];
  const lastPhase = MONTH_PHASES.length - 1;

  if (state.currentPhaseIdx < lastPhase) {
    next.currentPhaseIdx = state.currentPhaseIdx + 1;
    next.eventLog.push(`Фаза месяца ${state.currentMonth}: ${MONTH_PHASES[next.currentPhaseIdx]}.`);
    return {
      state: trimLog(next),
      advancedMonth: false,
      seasonEnded: false,
      campaignEnded: false,
    };
  }

  if (state.currentMonth === TOTAL_MONTHS) {
    next.campaignCompleted = true;
    next.eventLog.push("Завершён девятый месяц. Кампания завершена; мастер подводит финальные итоги.");
    return {
      state: trimLog(next),
      advancedMonth: false,
      seasonEnded: true,
      campaignEnded: true,
    };
  }

  const previousSeason = getSeasonForMonth(state.currentMonth);
  next.currentMonth = state.currentMonth + 1;
  next.currentSeason = getSeasonForMonth(next.currentMonth);
  next.currentPhaseIdx = 0;
  for (const player of Object.values(next.players ?? {})) {
    player.actionsLeft = 3;
    if (player.votedProposals) player.votedProposals = [];
  }
  const seasonEnded = getSeasonForMonth(next.currentMonth) !== previousSeason;
  next.eventLog.push(
    seasonEnded
      ? `Завершён сезон ${previousSeason}. Начинается сезон ${next.currentSeason}, месяц ${next.currentMonth}.`
      : `Завершён месяц ${state.currentMonth}. Начинается месяц ${next.currentMonth}.`,
  );
  return {
    state: trimLog(next),
    advancedMonth: true,
    seasonEnded,
    campaignEnded: false,
  };
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function trimLog(state: CalendarState): CalendarState {
  state.eventLog = state.eventLog.slice(-100);
  return state;
}
