import type { StoryPriority } from "./story.types";

export type StoryType = "story" | "bug";
export type BugStatus = "open" | "confirmed" | "not_a_bug" | "resolved";
export type QaStatus = "pending" | "active" | "closed";

export const BUG_STATUSES: BugStatus[] = ["open", "confirmed", "not_a_bug", "resolved"];

interface QaSessionBase {
  id: string;
  name: string;
  /** Last day on which bugs can be reported (yyyy-mm-dd). */
  deadline: string;
  status: QaStatus;
}

/** A session as the tested project sees it. */
export interface QaSessionDto extends QaSessionBase {
  testerName: string | null;
  bugs: Record<BugStatus, number>;
}

export interface QaReportDto {
  id: string;
  key: string;
  title: string;
  severity: StoryPriority;
  status: BugStatus;
  authorName: string;
  createdAt: string;
}

/** A session as the testing project sees it: the other project's name and its own reports. */
export interface QaAssignmentDto extends QaSessionBase {
  testedName: string;
  reports: QaReportDto[];
}
