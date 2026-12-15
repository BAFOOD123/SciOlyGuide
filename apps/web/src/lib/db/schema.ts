import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    /** Lower-cased, unique. We deliberately collect no email or real name. */
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    passwordHash: text("password_hash").notNull(),
    /** "admin" unlocks /admin (site stats, every user and team). */
    role: text("role", { enum: ["user", "admin"] }).notNull().default("user"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [uniqueIndex("users_username_idx").on(t.username)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    /** SHA-256 of the session token; the raw token only lives in the cookie. */
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const tests = sqliteTable(
  "tests",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    level: text("level", { enum: ["regional", "state"] }).notNull(),
    seed: integer("seed").notNull(),
    /** JSON: number[] — indices of special-bonus questions. */
    specials: text("specials").notNull(),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    endsAt: integer("ends_at", { mode: "timestamp_ms" }).notNull(),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
    /** Seconds to solve the timed question, if solved within the limit. */
    timedSeconds: integer("timed_seconds"),
    score: integer("score"),
    maxScore: integer("max_score").notNull(),
  },
  (t) => [index("tests_user_idx").on(t.userId, t.startedAt)],
);

export const attempts = sqliteTable(
  "attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["practice", "timed", "test"] }).notNull(),
    cipherType: text("cipher_type").notNull(),
    /** JSON PuzzleSpec — the puzzle is regenerated from this on the server. */
    spec: text("spec").notNull(),
    testId: text("test_id").references(() => tests.id, { onDelete: "cascade" }),
    questionIndex: integer("question_index"),
    status: text("status", { enum: ["active", "solved", "unsolved", "revealed", "skipped"] }).notNull(),
    /** JSON Response (answer boxes + final field) — autosaved. */
    response: text("response").notNull(),
    /** JSON: client-side tool state (A/B assignments, trigraph notes, …). */
    notes: text("notes"),
    points: integer("points").notNull(),
    score: integer("score"),
    errors: integer("errors"),
    checks: integer("checks").notNull().default(0),
    hints: integer("hints").notNull().default(0),
    /** Active solving time reported by the client (practice) or wall clock (timed/test). */
    elapsedMs: integer("elapsed_ms").notNull().default(0),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
  },
  (t) => [
    index("attempts_user_type_idx").on(t.userId, t.cipherType, t.status),
    index("attempts_user_finished_idx").on(t.userId, t.finishedAt),
    index("attempts_test_idx").on(t.testId, t.questionIndex),
  ],
);

/** The events a student has chosen to study. */
export const userEvents = sqliteTable(
  "user_events",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    eventSlug: text("event_slug").notNull(),
    addedAt: integer("added_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventSlug] })],
);

/** A run of questions: a practice set or a timed station test (Rocks and Minerals). */
export const quizSessions = sqliteTable(
  "quiz_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    mode: text("mode", { enum: ["practice", "stations"] }).notNull(),
    /** JSON: practice → QuestionSpec[]; stations → StationTest. */
    plan: text("plan").notNull(),
    /** JSON: QResponse | null per question (flattened order). */
    responses: text("responses").notNull(),
    /** JSON: settings shown back to the student (focus, timing…). */
    config: text("config").notNull(),
    stationSeconds: integer("station_seconds"),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    endsAt: integer("ends_at", { mode: "timestamp_ms" }),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
    score: integer("score"),
    maxScore: integer("max_score").notNull(),
  },
  (t) => [index("quiz_sessions_user_idx").on(t.userId, t.event, t.startedAt)],
);

/** One answered question, for per-specimen and per-skill mastery. */
export const rmAnswers = sqliteTable(
  "rm_answers",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionId: text("session_id").references(() => quizSessions.id, { onDelete: "cascade" }),
    specimenId: text("specimen_id"),
    skill: text("skill").notNull(),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    /** Photo ID: the specimen id the student guessed (for mix-up tracking). */
    guess: text("guess"),
    answeredAt: integer("answered_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("rm_answers_user_idx").on(t.userId, t.answeredAt)],
);

/** Leitner-box flashcards (one per specimen per student). */
export const flashcards = sqliteTable(
  "flashcards",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cardId: text("card_id").notNull(),
    box: integer("box").notNull(),
    dueAt: integer("due_at", { mode: "timestamp_ms" }).notNull(),
    reviews: integer("reviews").notNull().default(0),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.cardId] })],
);

/** A finished Anatomy & Physiology quiz: a practice set or a timed test. */
export const anatomyRuns = sqliteTable(
  "anatomy_runs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mode: text("mode", { enum: ["practice", "test"] }).notNull(),
    /** JSON: string[] — the topic slugs the run drew from. */
    topics: text("topics").notNull(),
    total: integer("total").notNull(),
    score: integer("score").notNull(),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("anatomy_runs_user_idx").on(t.userId, t.finishedAt)],
);

/** One answered Anatomy question, for per-topic and per-system accuracy. */
export const anatomyAnswers = sqliteTable(
  "anatomy_answers",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    runId: text("run_id").references(() => anatomyRuns.id, { onDelete: "cascade" }),
    topic: text("topic").notNull(),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    answeredAt: integer("answered_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("anatomy_answers_user_idx").on(t.userId, t.answeredAt)],
);

/* ------------------------- Question bank (every event) ------------------------- */

/** Teams: a roster that shares assignments (any member can join with the code). */
export const teams = sqliteTable(
  "teams",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    /** Join code, upper-case, unique. */
    code: text("code").notNull(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [uniqueIndex("teams_code_idx").on(t.code)],
);

export const teamMembers = sqliteTable(
  "team_members",
  {
    teamId: text("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "coach", "member"] }).notNull(),
    joinedAt: integer("joined_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.teamId, t.userId] }), index("team_members_user_idx").on(t.userId)],
);

/** A test assigned to a team: a share code (config + seed), so everyone gets the same questions. */
export const teamAssignments = sqliteTable(
  "team_assignments",
  {
    id: text("id").primaryKey(),
    teamId: text("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    share: text("share").notNull(),
    dueAt: integer("due_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("team_assignments_team_idx").on(t.teamId, t.createdAt)],
);

/** A practice set, test, unlimited session or mistake review (saved as it goes). */
export const qbRuns = sqliteTable(
  "qb_runs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** JSON: string[] event slugs. */
    events: text("events").notNull(),
    mode: text("mode", { enum: ["practice", "test", "unlimited", "review"] }).notNull(),
    /** JSON: the share code / config, so the run can be retaken. */
    config: text("config").notNull(),
    title: text("title"),
    assignmentId: text("assignment_id").references(() => teamAssignments.id, { onDelete: "set null" }),
    total: integer("total").notNull(),
    score: integer("score").notNull(),
    durationMs: integer("duration_ms"),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("qb_runs_user_idx").on(t.userId, t.finishedAt), index("qb_runs_assignment_idx").on(t.assignmentId)],
);

/** One answered question (blanks in a test are not stored). */
export const qbAnswers = sqliteTable(
  "qb_answers",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    runId: text("run_id").references(() => qbRuns.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    topic: text("topic").notNull(),
    qid: text("qid").notNull(),
    correct: integer("correct", { mode: "boolean" }).notNull(),
    answeredAt: integer("answered_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("qb_answers_user_idx").on(t.userId, t.answeredAt), index("qb_answers_user_qid_idx").on(t.userId, t.qid)],
);

export const bookmarks = sqliteTable(
  "bookmarks",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    qid: text("qid").notNull(),
    event: text("event").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.qid] })],
);

/** "Report a problem" on a question: reviewed by maintainers. */
export const questionReports = sqliteTable(
  "question_reports",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    qid: text("qid").notNull(),
    reason: text("reason", { enum: ["wrong-answer", "unclear", "typo", "outdated", "other"] }).notNull(),
    detail: text("detail"),
    status: text("status", { enum: ["open", "fixed", "dismissed"] }).notNull().default("open"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("question_reports_qid_idx").on(t.qid)],
);

/**
 * A sitting of an official (invitational) test: scored by the app against the
 * official key when one is transcribed, otherwise self-scored with the key PDF.
 */
export const officialAttempts = sqliteTable(
  "official_attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Id from the official test index (official-tests.generated.ts). */
    testId: text("test_id").notNull(),
    event: text("event").notNull(),
    score: real("score").notNull(),
    maxScore: real("max_score").notNull(),
    durationMs: integer("duration_ms"),
    /** "graded" (answer sheet checked by the app) or "self" (self-scored). */
    kind: text("kind", { enum: ["graded", "self"] }).notNull(),
    /** JSON: per-question answers and marks for graded attempts. */
    detail: text("detail"),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("official_attempts_user_idx").on(t.userId, t.finishedAt)],
);

export const userSettings = sqliteTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** Questions per day the student is aiming for. */
  dailyGoal: integer("daily_goal").notNull().default(20),
  /** Default tournament level for new quizzes (1 Regional, 2 State, 3 National). */
  level: integer("level").notNull().default(3),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export type User = typeof users.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;
export type TestRow = typeof tests.$inferSelect;
export type QuizSession = typeof quizSessions.$inferSelect;
export type AnatomyRun = typeof anatomyRuns.$inferSelect;
