import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const at = (name: string) => timestamp(name, { withTimezone: true });
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const createdAt = () => at("created_at").notNull().defaultNow();
const updatedAt = () =>
  at("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// ── Accounts (tables owned by Better Auth) ──────────────────────────────────

export const users = pgTable("user", {
  id: id(),
  name: text("name").notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable(
  "session",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: at("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("ix_session_user").on(t.userId)],
);

export const accounts = pgTable(
  "account",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: at("access_token_expires_at"),
    refreshTokenExpiresAt: at("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("ix_account_user").on(t.userId)],
);

export const verifications = pgTable(
  "verification",
  {
    id: id(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: at("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("ix_verification_identifier").on(t.identifier)],
);

// ── Projects ─────────────────────────────────────────────────────────────────

/** Project roles, as in Jira team-managed projects. There is no instance-wide role. */
export const projectRole = pgEnum("project_role", ["admin", "member", "viewer"]);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    name: varchar("name", { length: 100 }).notNull(),
    /** Prefix of story keys, e.g. "SB" in SB-27. */
    key: varchar("key", { length: 10 }).notNull(),
    nextStoryNumber: integer("next_story_number").notNull().default(1),
    createdById: text("created_by_id").references(() => users.id, { onDelete: "set null" }),
    importedFromProjectId: text("imported_from_project_id"),
    importedAt: at("imported_at"),
    /** Token for the public read-only board view; NULL = link disabled. */
    publicToken: text("public_token").unique(),
    /** Public repository linked to the project; NULL = not linked. */
    repoUrl: varchar("repo_url", { length: 255 }),
    /** Soft delete — set when moved to Trash; NULL = active project. */
    deletedAt: at("deleted_at"),
    createdAt: createdAt(),
  },
  (t) => [index("ix_projects_imported_from").on(t.importedFromProjectId)],
);

export const projectMembers = pgTable(
  "project_members",
  {
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: projectRole("role").notNull().default("member"),
    /** Hours per week this member can spend in a sprint. NULL = not set. */
    weeklyCapacityHours: integer("weekly_capacity_hours"),
    joinedAt: at("joined_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.userId] }),
    index("ix_project_members_user").on(t.userId),
  ],
);

/** Invitation links. Only a hash of the token is stored. */
export const projectInvites = pgTable(
  "project_invites",
  {
    id: id(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    role: projectRole("role").notNull().default("member"),
    createdById: text("created_by_id").references(() => users.id, { onDelete: "set null" }),
    expiresAt: at("expires_at").notNull(),
    revokedAt: at("revoked_at"),
    createdAt: createdAt(),
  },
  (t) => [index("ix_project_invites_project").on(t.projectId)],
);

export const boardColumns = pgTable(
  "board_columns",
  {
    id: id(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    position: integer("position").notNull().default(0),
    /** Advisory limit of stories in progress — NULL = none; a warning, it does not block. */
    wipLimit: integer("wip_limit"),
    /** Explicit "done" marker — at most one column per project. */
    isDone: boolean("is_done").notNull().default(false),
  },
  (t) => [
    index("ix_board_columns_project").on(t.projectId),
    uniqueIndex("uq_board_columns_done").on(t.projectId).where(sql`is_done`),
  ],
);

export const sprintStatus = pgEnum("sprint_status", ["planned", "active", "completed"]);

export const sprints = pgTable(
  "sprints",
  {
    id: id(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    goal: text("goal"),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    status: sprintStatus("status").notNull().default("planned"),
    createdAt: createdAt(),
  },
  (t) => [
    index("ix_sprints_project").on(t.projectId),
    uniqueIndex("uq_sprints_one_active").on(t.projectId).where(sql`status = 'active'`),
  ],
);

export const retroCategory = pgEnum("retro_category", ["good", "bad"]);

/** Sprint retrospective items — written once a sprint is completed. */
export const sprintRetroItems = pgTable(
  "sprint_retro_items",
  {
    id: id(),
    sprintId: text("sprint_id")
      .notNull()
      .references(() => sprints.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => users.id, { onDelete: "set null" }),
    authorName: varchar("author_name", { length: 201 }).notNull().default(""),
    authorEmail: varchar("author_email", { length: 255 }).notNull().default(""),
    category: retroCategory("category").notNull(),
    body: varchar("body", { length: 1000 }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ix_retro_sprint").on(t.sprintId)],
);

// ── Peer QA between projects ─────────────────────────────────────────────────

export const qaStatus = pgEnum("qa_status", ["pending", "active", "closed"]);

/** One project invites another to test it; bugs land in the tested project's backlog. */
export const qaSessions = pgTable(
  "qa_sessions",
  {
    id: id(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    /** NULL until the invited project accepts. */
    testerProjectId: text("tester_project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    name: varchar("name", { length: 100 }).notNull(),
    deadline: date("deadline", { mode: "string" }).notNull(),
    status: qaStatus("status").notNull().default("pending"),
    tokenHash: text("token_hash").notNull().unique(),
    createdAt: createdAt(),
  },
  (t) => [
    index("ix_qa_sessions_project").on(t.projectId),
    index("ix_qa_sessions_tester").on(t.testerProjectId),
  ],
);

// ── Stories ──────────────────────────────────────────────────────────────────

export const storyPriority = pgEnum("story_priority", ["low", "medium", "high"]);
export const storyType = pgEnum("story_type", ["story", "bug"]);
export const bugSeverity = pgEnum("bug_severity", ["low", "medium", "high"]);
export const bugStatus = pgEnum("bug_status", ["open", "confirmed", "not_a_bug", "resolved"]);

export const stories = pgTable(
  "stories",
  {
    id: id(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    /** Sequential within the project; together with the project key: SB-27. */
    number: integer("number").notNull(),
    columnId: text("column_id").references(() => boardColumns.id, { onDelete: "set null" }),
    sprintId: text("sprint_id").references(() => sprints.id, { onDelete: "set null" }),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    position: integer("position").notNull().default(0),
    authorId: text("author_id").references(() => users.id, { onDelete: "set null" }),
    authorName: varchar("author_name", { length: 201 }).notNull().default(""),
    authorEmail: varchar("author_email", { length: 255 }).notNull().default(""),
    assigneeId: text("assignee_id").references(() => users.id, { onDelete: "set null" }),
    /** Expected duration in whole hours. NULL = not estimated. */
    estimatedHours: integer("estimated_hours"),
    priority: storyPriority("priority").notNull().default("medium"),
    dueDate: date("due_date", { mode: "string" }),
    /** Set when the story enters the Done column, cleared when it leaves (sprint chart). */
    completedAt: at("completed_at"),
    type: storyType("type").notNull().default("story"),
    severity: bugSeverity("severity"),
    bugStatus: bugStatus("bug_status"),
    qaSessionId: text("qa_session_id").references(() => qaSessions.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // Covers the most common query: filter by (project, column) + ORDER BY position.
    index("ix_stories_project_column_position").on(t.projectId, t.columnId, t.position),
    index("ix_stories_sprint").on(t.sprintId),
    index("ix_stories_assignee").on(t.assigneeId),
    uniqueIndex("uq_stories_project_number").on(t.projectId, t.number),
  ],
);

/** Story checklist items. */
export const storyTasks = pgTable(
  "story_tasks",
  {
    id: id(),
    storyId: text("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    done: boolean("done").notNull().default(false),
    position: integer("position").notNull().default(0),
    assigneeId: text("assignee_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("ix_story_tasks_story").on(t.storyId)],
);

export const labels = pgTable(
  "labels",
  {
    id: id(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 40 }).notNull(),
    color: varchar("color", { length: 16 }).notNull().default("violet"),
  },
  (t) => [uniqueIndex("uq_labels_project_name").on(t.projectId, t.name)],
);

export const storyLabels = pgTable(
  "story_labels",
  {
    storyId: text("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    labelId: text("label_id")
      .notNull()
      .references(() => labels.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.storyId, t.labelId] })],
);

export const comments = pgTable(
  "comments",
  {
    id: id(),
    storyId: text("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => users.id, { onDelete: "set null" }),
    authorName: varchar("author_name", { length: 201 }).notNull().default(""),
    authorEmail: varchar("author_email", { length: 255 }).notNull().default(""),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ix_comments_story").on(t.storyId)],
);

export const PROJECT_EVENT_TYPES = [
  "story_created",
  "story_moved",
  "story_updated",
  "story_deleted",
  "comment_added",
  "task_done",
  "sprint_started",
  "sprint_completed",
  "member_added",
  "member_removed",
  "repo_linked",
] as const;

export const projectEventType = pgEnum("project_event_type", PROJECT_EVENT_TYPES);

/** Project activity log — feeds the calendar; history outlives the story (FK set null). */
export const projectEvents = pgTable(
  "project_events",
  {
    id: id(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorName: varchar("actor_name", { length: 201 }).notNull().default(""),
    actorEmail: varchar("actor_email", { length: 255 }).notNull().default(""),
    type: projectEventType("type").notNull(),
    storyId: text("story_id").references(() => stories.id, { onDelete: "set null" }),
    /** Snapshot of context (story title, column, member name...) — survives source deletion. */
    detail: varchar("detail", { length: 500 }).notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("ix_project_events_project_created").on(t.projectId, t.createdAt)],
);

/** Files on a story, stored in the database so that one dump backs up everything. */
export const attachments = pgTable(
  "attachments",
  {
    id: id(),
    storyId: text("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    uploaderId: text("uploader_id").references(() => users.id, { onDelete: "set null" }),
    uploaderName: varchar("uploader_name", { length: 201 }).notNull().default(""),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 127 }).notNull(),
    size: integer("size").notNull(),
    data: bytea("data").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ix_attachments_story").on(t.storyId)],
);

export const notificationType = pgEnum("notification_type", ["assigned", "comment"]);

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationType("type").notNull(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    storyId: text("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    actorName: varchar("actor_name", { length: 201 }).notNull().default(""),
    /** Start of the comment; empty for an assignment. */
    excerpt: varchar("excerpt", { length: 200 }).notNull().default(""),
    readAt: at("read_at"),
    createdAt: createdAt(),
  },
  (t) => [index("ix_notifications_user_created").on(t.userId, t.createdAt)],
);
