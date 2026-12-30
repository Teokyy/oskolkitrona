export interface SecretQuest {
  id: string;
  title: string;
  desc: string;
  rewardGold: number;
  rewardInfluence: number;
  completed: boolean;
  claimed: boolean;
  progressText: string;
}

export interface PlayerState {
  name: string;
  gold: number;
  influence: number;
  reputation: number;
  actionsLeft: number;
  votedProposals: string[];
  relations?: Record<string, { status: string; action: string }>;
  avatarUrl?: string;
  secretQuest?: SecretQuest;
  email?: string; // Google Email to uniquely identify and link characters persistently
  picture?: string; // Google Profile Picture
  selectedProfile?: FactionData; // The chosen unique character profile for variability
}

export interface Letter {
  id: string;
  from: string;
  fromName: string;
  to: string | null;
  toName: string;
  text: string;
  secret: boolean;
  read: boolean;
  timestamp: number;
  official: boolean;
  published: boolean;
  legalViolation?: {
    violated: boolean;
    lawName: string;
    explanation: string;
    punishmentText: string;
    penaltyApplied: boolean;
  };
}

export interface Proposal {
  id: string;
  title: string;
  desc: string;
  votes: Record<string, boolean>; // factionKey -> inFavor
  closed: boolean;
}

export interface SecretAction {
  id: string;
  faction: string;
  playerName: string;
  type: string;
  typeName: string;
  target: string;
  details: string;
  timestamp: number;
  masterRead: boolean;
  status?: "pending" | "approved" | "rejected";
  reviewNote?: string;
  reviewedAt?: number;
}

export interface Rumor {
  id: string;
  text: string;
  faction: string; // The faction that posted it
  authorName: string; // The author's name
  timestamp: number;
  costPaid: number;
  costType: "gold" | "influence";
  checkedByInquisition: boolean;
  inquisitionVerdict?: string; // "Истина" | "Ложь" | "Частично верно" | "Неизвестно"
  inquisitionExplanation?: string;
  upvotes?: Record<string, boolean>; // factionKey -> boolean (other players confirming/upvoting it)
  legalViolation?: {
    violated: boolean;
    lawName: string;
    explanation: string;
    punishmentText: string;
  };
}

export interface FinaleState {
  status: "writing" | "completed";
  writtenBy: "master" | "ai";
  content: string;
}

export interface GameState {
  currentPhaseIdx: number;
  currentMonth: number;
  currentSeason: number;
  crisis: string;
  erlandia: Record<string, number>;
  players: Record<string, PlayerState>;
  letters: Letter[];
  proposals: Proposal[];
  secretActions: SecretAction[];
  eventLog: string[];
  rumors?: Rumor[];
  compiledChronicles?: string;
  finale?: FinaleState;
  departmentReports?: Record<string, { score: number; trend: "up" | "down" | "stable"; report: string }>;
}

export interface FactionData {
  fullName: string;
  age: string;
  titles: string;
  nicknames: string;
  appearance: string;
  credo: string;
  backstory: string;
  family: Array<{ name: string; status: string; role: string }>;
  resources: string;
  methods: string;
  weaknesses: string;
  special: string;
  goals: string;
  directive: {
    from: string;
    goals: string;
    price: string;
    quote: string;
    warning?: string;
  };
  subordinates: Array<{
    name: string;
    uses: string;
    func: string;
    plus: string;
    minus: string;
  }>;
  abilities: Array<{ name: string; desc: string }>;
  relations: Record<string, { status: string; action: string }>;
}
