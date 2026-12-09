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

export interface TeamDetail {
  id: string;
  name: string;
  code: string;
  myRole: Role;
  members: MemberRow[];
  assignments: AssignmentRow[];
}

