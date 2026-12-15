/** Team data shapes shared by the server, the team page and the demo. */

export type Role = "owner" | "coach" | "member";

export interface TeamSummary {
  id: string;
  name: string;
  role: Role;
  members: number;
}

export interface MemberRow {
  userId: string;
  displayName: string;
  role: Role;
  events: string[];
  week: number;
  weekCorrect: number;
  lastAt: number | null;
}

export interface AssignmentRow {
  id: string;
  title: string;
  share: string;
  dueAt: number | null;
  createdAt: number;
  events: string[];
  count: number;
  minutes: number;
  /** userId → best score / total. */
  results: Record<string, { score: number; total: number }>;
}

/** Practice statistics for one person (question bank + Codebusters + Rocks and Minerals). */
export interface MemberStats {
  answered: number;
  correct: number;
  /** Last 7 days. */
  week: number;
  weekCorrect: number;
  streak: number;
  bestStreak: number;
  activeDays: number;
  lastAt: number | null;
  /** Activity per day, oldest first, ending today. */
  days14: number[];
  byEvent: { event: string; answered: number; correct: number; lastAt: number | null }[];
  /** Weakest topics (≥3 answers, under 80%), weakest first. */
  weak: { event: string; topic: string; label: string; answered: number; correct: number }[];
  official: {
    count: number;
    recent: { testId: string; title: string; event: string; pct: number; at: number }[];
    /** Event → best official-test percentage. */
    best: Record<string, number>;
  };
}

export interface TeamDetail {
  id: string;
  name: string;
  code: string;
  createdAt: number;
  /** null when a site admin is viewing a team they are not on. */
  myRole: Role | null;
  /** Captain, coach or site admin: may see everyone's stats. */
  canSeeAll: boolean;
  members: MemberRow[];
  assignments: AssignmentRow[];
  /** userId → stats. Everyone for staff and admins; only yourself otherwise. */
  stats: Record<string, MemberStats>;
}

