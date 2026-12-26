/**
 * Integration test against a real PostgreSQL database (DATABASE_URL): sign-up,
 * roles, invitations, drag & drop ordering, concurrency, sprints, export and
 * import. Creates and removes its own throwaway data. See scripts/test-db.sh.
 */
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../src/infrastructure/db/client";
import { projectMembers, projects, sessions, stories, users, verifications } from "../src/infrastructure/db/schema";
import { boardService } from "../src/application/board.service";
import { projectsService } from "../src/application/projects.service";
import { sprintsService } from "../src/application/sprints.service";
import { qaService } from "../src/application/qa.service";
import { toPublicStories } from "../src/features/board/public-board";
import { eventsService } from "../src/application/events.service";
import { invitesService } from "../src/application/invites.service";
import { projectExportService } from "../src/application/project-export.service";
import { projectImportService } from "../src/application/project-import.service";
import { projectImportRelationshipError, projectImportSchema } from "../src/domain/validation/project-import.schema";
import { auth } from "../src/lib/auth";
import type { ActionResult } from "../src/lib/action-result";
import { labelsService } from "../src/application/labels.service";
import { attachmentsService } from "../src/application/attachments.service";
import { notificationsService } from "../src/application/notifications.service";
import { nextMessage, startFakeSmtp } from "./fake-smtp";

const RUN_ID = Date.now();
let failures = 0;

function check(label: string, condition: boolean, detail?: unknown) {
  if (condition) {
    console.log(`  ok  - ${label}`);
  } else {
    console.error(`FAIL  - ${label}`, detail ?? "");
    failures++;
  }
}

function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

const sameOrder = (a: string[], b: string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

async function main() {
  console.log("Board integrity test starting...\n");

  const account = async (firstName: string, label: string) => {
    const email = `${label}-${RUN_ID}@example.com`;
    const { user } = await auth.api.signUpEmail({
      body: { name: `${firstName} Test`, firstName, lastName: "Test", email, password: `${label}-password` },
    });
    return { id: user.id, email, password: `${label}-password` };
  };
  const owner = await account("Ana", "owner");
  const other = await account("Boris", "other");
  const project = unwrap(await projectsService.create(owner.id, "Board integration"));
  const foreign = unwrap(await projectsService.create(other.id, "Foreign project"));
  const pid = project.id;
  const created = [project.id, foreign.id];

  try {
    const [todo, doing, done] = await boardService.getColumns(pid);
    await sprintsService.create(pid, { name: "S1", goal: "", startDate: "2026-01-01", endDate: "2026-01-14" });
    await sprintsService.create(pid, { name: "S2", goal: "", startDate: "2026-01-15", endDate: "2026-01-28" });
    const [s1, s2] = await sprintsService.listByProject(pid);
    unwrap(await sprintsService.setStatus(pid, s1.id, "active"));

    const titleIds = new Map<string, string>();
    const create = async (title: string, columnId: string | null, sprintId: string | null = null) => {
      unwrap(await boardService.createStory(pid, owner.id, { title, description: "" , columnId, sprintId }));
      const all = await db.select({ id: stories.id, title: stories.title }).from(stories).where(eq(stories.projectId, pid));
      titleIds.set(title, all.find((s) => s.title === title)!.id);
      return titleIds.get(title)!;
    };
    const titleOf = (id: string) => [...titleIds].find(([, v]) => v === id)?.[0] ?? id;
    const columnOrder = async (columnId: string) => {
      const board = await boardService.getBoard(pid);
      return board.find((c) => c.id === columnId)!.stories.map((s) => titleOf(s.id));
    };
    const move = (title: string, toColumnId: string | null, toIndex: number) =>
      boardService.moveStory(pid, { storyId: titleIds.get(title)!, toColumnId, toIndex });

    // Hidden stories: same column, but in the planned sprint S2 — not visible on the board.
    await create("H1", todo.id, s2.id);
    await create("H2", todo.id, s2.id);
    for (const t of ["A", "B", "C", "D", "E"]) await create(t, todo.id);
    // Put the hidden ones at the top of the shared position space.
    await db.update(stories).set({ position: -2 }).where(eq(stories.id, titleIds.get("H1")!));
    await db.update(stories).set({ position: -1 }).where(eq(stories.id, titleIds.get("H2")!));

    console.log("Ordering within a column (with hidden stories in the same column):");
    check("initial order", sameOrder(await columnOrder(todo.id), ["A", "B", "C", "D", "E"]));
    unwrap(await move("E", todo.id, 0));
    check("last → first", sameOrder(await columnOrder(todo.id), ["E", "A", "B", "C", "D"]), await columnOrder(todo.id));
    unwrap(await move("E", todo.id, 4));
    check("first → last", sameOrder(await columnOrder(todo.id), ["A", "B", "C", "D", "E"]), await columnOrder(todo.id));
    unwrap(await move("A", todo.id, 2));
    check("first → middle", sameOrder(await columnOrder(todo.id), ["B", "C", "A", "D", "E"]), await columnOrder(todo.id));
    unwrap(await move("D", todo.id, 1));
    check("middle → index 1", sameOrder(await columnOrder(todo.id), ["B", "D", "C", "A", "E"]), await columnOrder(todo.id));
    unwrap(await move("B", todo.id, 0));
    check("same-position move is a no-op", sameOrder(await columnOrder(todo.id), ["B", "D", "C", "A", "E"]));
    unwrap(await move("B", todo.id, 999));
    check("out-of-range index clamps to end", sameOrder(await columnOrder(todo.id), ["D", "C", "A", "E", "B"]), await columnOrder(todo.id));

    console.log("\nCross-column moves:");
    unwrap(await move("C", doing.id, 0));
    check("into empty column", sameOrder(await columnOrder(doing.id), ["C"]));
    check("source column closes the gap", sameOrder(await columnOrder(todo.id), ["D", "A", "E", "B"]));
    unwrap(await move("A", doing.id, 1));
    unwrap(await move("E", doing.id, 1));
    check("insert between existing cards", sameOrder(await columnOrder(doing.id), ["C", "E", "A"]), await columnOrder(doing.id));
    unwrap(await move("D", doing.id, 0));
    unwrap(await move("B", doing.id, 4));
    check("source column emptied", (await columnOrder(todo.id)).length === 0);
    check("target column order", sameOrder(await columnOrder(doing.id), ["D", "C", "E", "A", "B"]), await columnOrder(doing.id));

    console.log("\nConcurrent moves on one column:");
    const titles = ["A", "B", "C", "D", "E"];
    await Promise.all(
      Array.from({ length: 20 }, (_, i) => move(titles[i % 5], doing.id, (i * 7) % 5)),
    );
    const afterRace = await db
      .select({ id: stories.id, position: stories.position })
      .from(stories)
      .where(inArray(stories.id, titles.map((t) => titleIds.get(t)!)));
    const positions = afterRace.map((r) => r.position).sort((a, b) => a - b);
    check("positions stay a gap-free permutation 0..n-1", sameOrder(positions.map(String), ["0", "1", "2", "3", "4"]), positions);

    console.log("\nBacklog:");
    const f = await create("F", null);
    const g = await create("G", null);
    unwrap(await move("A", null, 0));
    const story = unwrap(await boardService.getStory(titleIds.get("A")!));
    check("moving an active-sprint story to the backlog leaves the sprint", story.sprintId === null && story.columnId === null);
    const backlog = (await boardService.getBacklog(pid)).map((s) => s.id);
    check("backlog shows it at the drop index", backlog[0] === titleIds.get("A"), backlog.map((id) => titleOf(id)));
    unwrap(await boardService.moveStory(pid, { storyId: g, toColumnId: null, toIndex: 1 }));
    const backlog2 = (await boardService.getBacklog(pid)).map((s) => titleOf(s.id));
    check("backlog reorder lands at the visible index", backlog2[1] === "G", backlog2);
    check("hidden S2 stories stay in the backlog list", backlog2.includes("H1") && backlog2.includes("H2"));
    void f;

    console.log("\nPublic story projection:");
    const hiddenStoryId = titleIds.get("H1")!;
    unwrap(await boardService.addTask(pid, hiddenStoryId, "Public checklist entry"));
    await boardService.addComment(hiddenStoryId, owner.id, "Public discussion entry");
    const publicDetails = await boardService.getPublicDetails([hiddenStoryId]);
    const publicStory = toPublicStories([unwrap(await boardService.getStory(hiddenStoryId))], publicDetails)[0];
    check("public details include tasks and comments", publicStory.tasks.length === 1 &&
      publicStory.tasks[0].title === "Public checklist entry" &&
      publicStory.comments.length === 1 &&
      publicStory.comments[0].body === "Public discussion entry");
    check("public story projection excludes internal account/project IDs",
      !("authorId" in publicStory) && !("assigneeId" in publicStory) && !("projectId" in publicStory));
    check("public details handles an empty selection", Object.keys(await boardService.getPublicDetails([])).length === 0);

    console.log("\nAuthorization boundaries in the service layer:");
    const [foreignTodo] = await boardService.getColumns(foreign.id);
    const crossColumn = await boardService.moveStory(pid, { storyId: titleIds.get("B")!, toColumnId: foreignTodo.id, toIndex: 0 });
    check("cannot move into another project's column", !crossColumn.ok);
    const crossStory = await boardService.moveStory(foreign.id, { storyId: titleIds.get("B")!, toColumnId: null, toIndex: 0 });
    check("cannot move another project's story", !crossStory.ok);
    const crossTask = await boardService.addTask(foreign.id, titleIds.get("B")!, "x");
    check("cannot add a task to another project's story", !crossTask.ok);

    console.log("\nSearch:");
    const found = await boardService.search(owner.id, "a");
    check("finds by title, in own projects", found.some((hit) => hit.id === titleIds.get("A")));
    check("finds nothing in other people's projects", (await boardService.search(other.id, "a")).every((hit) => hit.projectId !== pid));
    const [first] = found.filter((hit) => hit.id === titleIds.get("A"));
    check("finds by key", (await boardService.search(owner.id, first.key.toLowerCase())).map((hit) => hit.id).join() === first.id, first.key);
    check("wildcards are taken literally", (await boardService.search(owner.id, "%_")).length === 0);

    console.log("\nPartial-update safety:");
    const before = unwrap(await boardService.getStory(titleIds.get("B")!));
    const badUpdate = await boardService.updateStoryFull(
      pid,
      before,
      { title: "B renamed", description: "" },
      { assigneeId: null, estimatedHours: null, sprintId: "does-not-exist", columnId: null, priority: "high", dueDate: null },
    );
    const after = unwrap(await boardService.getStory(titleIds.get("B")!));
    check("rejected update writes nothing", !badUpdate.ok && after.title === "B" && after.priority === before.priority);
    const goodUpdate = await boardService.updateStoryFull(
      pid,
      before,
      { title: "B renamed", description: "desc" },
      { assigneeId: owner.id, estimatedHours: 5, sprintId: s1.id, columnId: done.id, priority: "high", dueDate: "2026-02-01" },
    );
    const updated = unwrap(await boardService.getStory(titleIds.get("B")!));
    check(
      "valid update writes everything at once",
      goodUpdate.ok && updated.title === "B renamed" && updated.columnId === done.id && updated.estimatedHours === 5,
    );
    titleIds.set("B renamed", titleIds.get("B")!);
    const nonMember = await boardService.updateStoryFull(
      pid,
      updated,
      { title: "B renamed", description: "desc" },
      { assigneeId: other.id, estimatedHours: 5, sprintId: s1.id, columnId: done.id, priority: "high", dueDate: null },
    );
    check("non-member assignee is rejected", !nonMember.ok);

    console.log("\nColumns:");
    const extra = unwrap(await boardService.createColumn(pid, "EXTRA"));
    void extra;
    let cols = await boardService.getColumns(pid);
    const extraCol = cols.find((c) => c.name === "EXTRA")!;
    unwrap(await move("C", extraCol.id, 0));
    unwrap(await boardService.removeColumn(pid, extraCol.id));
    const orphan = unwrap(await boardService.getStory(titleIds.get("C")!));
    const backlog3 = (await boardService.getBacklog(pid)).map((s) => s.id);
    check("deleting a column returns its active-sprint stories to the backlog", orphan.columnId === null && backlog3.includes(orphan.id));
    unwrap(await boardService.removeColumn(pid, doing.id));
    unwrap(await boardService.createColumn(pid, "NEW"));
    cols = await boardService.getColumns(pid);
    const colPositions = cols.map((c) => c.position);
    check("new column position doesn't collide after a deletion", new Set(colPositions).size === colPositions.length, colPositions);
    unwrap(await boardService.setColumnDone(pid, todo.id, true));
    cols = await boardService.getColumns(pid);
    check("exactly one Done column", cols.filter((c) => c.isDone).length === 1 && cols.find((c) => c.isDone)?.id === todo.id);

    console.log("\nSprint state races:");
    const finishes = await Promise.all([
      sprintsService.finishSprint(pid, s1.id, s2.id),
      sprintsService.finishSprint(pid, s1.id, s2.id),
    ]);
    check("a sprint finishes exactly once under concurrency", finishes.filter((r) => r.ok).length === 1, finishes);
    await sprintsService.create(pid, { name: "S3", goal: "", startDate: "2026-02-01", endDate: "2026-02-14" });
    const s3 = (await sprintsService.listByProject(pid)).find((s) => s.name === "S3")!;
    const starts = await Promise.all([
      sprintsService.setStatus(pid, s2.id, "active"),
      sprintsService.setStatus(pid, s3.id, "active"),
    ]);
    const active = (await sprintsService.listByProject(pid)).filter((s) => s.status === "active");
    check("two concurrent starts leave exactly one active sprint", active.length === 1 && starts.filter((r) => r.ok).length === 1, starts);

    console.log("\nUndoing a mistaken sprint start:");
    const wrongSprint = active[0];
    const intendedSprint = wrongSprint.id === s2.id ? s3 : s2;
    const sprintStoriesBefore = (await sprintsService.getStoriesBySprints([wrongSprint.id]))[wrongSprint.id] ?? [];
    check("foreign project cannot undo sprint", !(await sprintsService.undoStart(foreign.id, wrongSprint.id)).ok);
    const undone = await sprintsService.undoStart(pid, wrongSprint.id);
    check("active sprint can return to Planned", undone.ok &&
      (await sprintsService.activeByProject(pid)) === null &&
      (await sprintsService.getSprint(wrongSprint.id)).ok);
    const restoredSprint = unwrap(await sprintsService.getSprint(wrongSprint.id));
    check("undo preserves sprint and stories", restoredSprint.status === "planned" &&
      ((await sprintsService.getStoriesBySprints([wrongSprint.id]))[wrongSprint.id]?.length ?? 0) === sprintStoriesBefore.length);
    check("undo twice is rejected", !(await sprintsService.undoStart(pid, wrongSprint.id)).ok);
    check("completed sprint cannot be undone", !(await sprintsService.undoStart(pid, s1.id)).ok);
    check("intended sprint starts after undo", (await sprintsService.setStatus(pid, intendedSprint.id, "active")).ok);

    console.log("\nKeys and completion dates:");
    check("project key comes from the name", project.key === "BI", project.key);
    const numbered = await db.select({ number: stories.number }).from(stories).where(eq(stories.projectId, pid));
    check("story numbers are unique", new Set(numbered.map((s) => s.number)).size === numbered.length);
    await Promise.all(Array.from({ length: 8 }, (_, i) => create(`N${i}`, null)));
    const after8 = await db.select({ number: stories.number }).from(stories).where(eq(stories.projectId, pid));
    check("concurrent creation never reuses a number", new Set(after8.map((s) => s.number)).size === after8.length);
    const doneNow = (await boardService.getColumns(pid)).find((c) => c.isDone)!;
    const sample = titleIds.get("N0")!;
    const activeId = (await sprintsService.activeByProject(pid))!.id;
    unwrap(await boardService.moveStory(pid, { storyId: sample, toColumnId: doneNow.id, toIndex: 0 }));
    const finished = unwrap(await boardService.getStory(sample));
    check("entering Done stamps completedAt", finished.completedAt !== null && finished.sprintId === activeId, finished);
    check("story key is project key and number", /^BI-\d+$/.test(finished.key), finished.key);
    unwrap(await boardService.moveStory(pid, { storyId: sample, toColumnId: null, toIndex: 0 }));
    check("leaving Done clears completedAt", unwrap(await boardService.getStory(sample)).completedAt === null);

    console.log("\nRoles:");
    check("a non-member sees nothing", (await projectsService.findForMember(pid, other.id)) === null);
    const adds = await Promise.all([
      projectsService.addMemberByEmail(pid, other.email, "viewer"),
      projectsService.addMemberByEmail(pid, other.email, "viewer"),
    ]);
    check("double add creates one membership", adds.filter((r) => r.ok).length === 1);
    check("added with the chosen role", (await projectsService.findForMember(pid, other.id))?.role === "viewer");
    check("the only administrator can't step down", !(await projectsService.setMemberRole(pid, owner.id, "member")).ok);
    check("the only administrator can't leave", !(await projectsService.removeMember(pid, owner.id)).ok);
    unwrap(await projectsService.setMemberRole(pid, other.id, "admin"));
    const demotions = await Promise.all([
      projectsService.setMemberRole(pid, owner.id, "member"),
      projectsService.setMemberRole(pid, other.id, "member"),
    ]);
    const admins = (await projectsService.members(pid)).filter((m) => m.role === "admin");
    check("concurrent demotions keep one administrator", admins.length === 1 && demotions.filter((r) => r.ok).length === 1, demotions);
    unwrap(await projectsService.setMemberRole(pid, admins[0].userId, "admin"));
    await db.update(projectMembers).set({ role: "admin" }).where(and(eq(projectMembers.projectId, pid), eq(projectMembers.userId, owner.id)));
    unwrap(await projectsService.removeMember(pid, other.id));

    console.log("\nInvitation links:");
    const token = await invitesService.create(pid, owner.id, "member");
    check("a valid link resolves to the project", (await invitesService.findUsable(token))?.projectId === pid);
    check("a wrong token does not", (await invitesService.findUsable(`${token.slice(0, -1)}_x`)) === null);
    check("accepting joins with the link's role", unwrap(await invitesService.accept(token, other.id)).joined &&
      (await projectsService.findForMember(pid, other.id))?.role === "member");
    check("accepting twice changes nothing", !unwrap(await invitesService.accept(token, other.id)).joined);
    await invitesService.revokeAll(pid);
    check("revoked links stop working", !(await invitesService.accept(token, other.id)).ok);

    console.log("\nMy work, activity, export and import:");
    const mine = unwrap(await boardService.getStory(titleIds.get("N1")!));
    unwrap(await boardService.updateStoryFull(pid, mine, { title: "N1", description: "" }, {
      assigneeId: other.id, estimatedHours: 4, sprintId: null, columnId: null, priority: "low", dueDate: "2026-03-01",
    }));
    check("assigned stories show up", (await boardService.myWork(other.id)).some((s) => s.id === mine.id));
    unwrap(await projectsService.removeMember(pid, other.id));
    check("leaving a project removes them from My work", (await boardService.myWork(other.id)).length === 0);
    await eventsService.log(pid, owner.id, "story_created", "N1", mine.id);
    const today = new Date().toLocaleDateString("sv-SE");
    check("activity is listed for today", (await eventsService.activityForDay(pid, today)).events.length === 1);
    check("activity days are counted", (await eventsService.activityDays(pid, today, today))[0]?.count === 1);
    check("retention keeps fresh events", (await eventsService.applyRetention()) === 0);

    const exported = await projectExportService.load((await projectsService.findForMember(pid, owner.id))!);
    const data = projectImportSchema.parse(JSON.parse(JSON.stringify(exported)));
    check("export passes import validation", projectImportRelationshipError(data) === null, projectImportRelationshipError(data));
    const imported = await projectImportService.import(data, { id: owner.id, email: owner.email }, false);
    check("import succeeds", imported.status === "imported");
    if (imported.status === "imported") {
      created.push(imported.projectId);
      const copy = await boardService.getBacklog(imported.projectId);
      check("story keys survive the round trip", copy.every((s) => s.key.startsWith("BI-")) && copy.length > 0);
      check("a second import asks first", (await projectImportService.import(data, { id: owner.id, email: owner.email }, false)).status === "confirmation-required");
      check("others don't learn about the import", (await projectImportService.findExistingImport(pid, other.id)) === null);
    }

    console.log("\nPublic link:");
    const publicToken = await projectsService.enablePublicLink(pid);
    check("token resolves", (await projectsService.findByPublicToken(publicToken))?.id === pid);
    await projectsService.disablePublicLink(pid);
    check("disabled token doesn't", (await projectsService.findByPublicToken(publicToken)) === null);

    console.log("\nSign-in:");
    const signIn = await auth.api.signInEmail({ body: { email: owner.email, password: owner.password } });
    check("correct password signs in", signIn.user.id === owner.id);
    const refused = await auth.api
      .signInEmail({ body: { email: owner.email, password: "wrong-password" } })
      .then(() => false, () => true);
    check("wrong password is refused", refused);

    console.log("\nCounts:");
    const counted = unwrap(await projectsService.create(owner.id, "Counting"));
    created.push(counted.id);
    await sprintsService.create(counted.id, { name: "C1", goal: "", startDate: "2026-02-01", endDate: "2026-02-14" });
    const [planned] = await sprintsService.listByProject(counted.id);
    for (const title of ["One", "Two"]) {
      unwrap(await boardService.createStory(counted.id, owner.id, { title, description: "", sprintId: planned.id }));
    }
    await db.update(stories).set({ estimatedHours: 3 }).where(eq(stories.projectId, counted.id));
    const [sprintCounts] = await sprintsService.listByProject(counted.id);
    check("a sprint counts its own stories and hours", sprintCounts.storyCount === 2 && sprintCounts.totalHours === 6, sprintCounts);
    const listed = (await projectsService.listForUser(owner.id)).find((item) => item.id === counted.id);
    check("a project counts its stories and members", listed?.storyCount === 2 && listed.memberCount === 1, listed);

    console.log("\nPeer testing:");
    const day = "2026-03-01";
    const past = await qaService.create(pid, { name: "Late", deadline: "2026-02-01" }, day);
    check("a session cannot end in the past", !past.ok);
    const { token: qaLink } = unwrap(await qaService.create(pid, { name: "Round 1", deadline: "2026-03-10" }, day));
    check("a project cannot test itself", !(await qaService.accept(qaLink, pid)).ok);
    unwrap(await qaService.accept(qaLink, foreign.id));
    check("the link works only once", !(await qaService.accept(qaLink, foreign.id)).ok);
    const [session] = await qaService.listForTested(pid);
    check("the session is active and names the tester", session.status === "active" && session.testerName === "Foreign project", session);
    const bug = { title: "Crash on save", description: "Open, save.", severity: "high" as const };
    check("only the accepted project can report", !(await qaService.report(pid, session.id, owner.id, bug, day)).ok);
    unwrap(await qaService.report(foreign.id, session.id, other.id, bug, day));
    const [assignment] = await qaService.listForTester(foreign.id);
    const [report] = assignment.reports;
    check("the tester sees its own report", assignment.testedName === "Board integration" && assignment.reports.length === 1 && report.status === "open", assignment);
    const reported = unwrap(await boardService.getStory(report.id));
    check("the report is a bug in the tested backlog", reported?.type === "bug" && reported.sprintId === null && reported.priority === "high", reported);
    check("a foreign project cannot judge the bug", !(await qaService.setBugStatus(foreign.id, report.id, "resolved")).ok);
    unwrap(await qaService.setBugStatus(pid, report.id, "confirmed"));
    check("the verdict reaches the tester", (await qaService.listForTester(foreign.id))[0].reports[0].status === "confirmed");
    check("reports stop after the deadline", !(await qaService.report(foreign.id, session.id, other.id, bug, "2026-03-11")).ok);
    unwrap(await qaService.setStatus(pid, session.id, "closed"));
    check("a closed session takes no reports", !(await qaService.report(foreign.id, session.id, other.id, bug, day)).ok);
    unwrap(await qaService.remove(pid, session.id));
    check("deleting the session keeps the bug", unwrap(await boardService.getStory(report.id)).type === "bug");

    console.log("\nLabels:");
    const red = unwrap(await labelsService.create(counted.id, { name: "Hitno", color: "red" }));
    check("a label name is unique within the project, whatever the case", !(await labelsService.create(counted.id, { name: "hitno", color: "blue" })).ok);
    const other1 = unwrap(await labelsService.create(foreign.id, { name: "Tuđa", color: "blue" }));
    const [marked] = await boardService.getBacklog(counted.id);
    check("a foreign label cannot be attached", !(await labelsService.setForStory(counted.id, marked.id, [other1.id])).ok);
    check("a foreign task cannot be labelled", !(await labelsService.setForStory(foreign.id, marked.id, [other1.id])).ok);
    unwrap(await labelsService.setForStory(counted.id, marked.id, [red.id, red.id]));
    const labelled = unwrap(await boardService.getStory(marked.id));
    check("the task carries its label once", labelled.labels.length === 1 && labelled.labels[0].name === "Hitno" && labelled.labels[0].color === "red", labelled.labels);

    console.log("\nAttachments:");
    const uploader = { id: owner.id, name: "Ana Test" };
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    unwrap(await attachmentsService.add(counted.id, marked.id, uploader, { name: "../../ekran.png", data: png }));
    unwrap(await attachmentsService.add(counted.id, marked.id, uploader, { name: "stranica.png", data: Buffer.from("<script>alert(1)</script>") }));
    const files = await attachmentsService.list(marked.id);
    const picture = files.find((file) => file.fileName === "ekran.png");
    check("the path is stripped from the file name", picture !== undefined, files);
    check("an image is recognised by its bytes, not its name", picture?.mimeType === "image/png" && files.find((file) => file.fileName === "stranica.png")?.mimeType === "application/octet-stream", files);
    check("the stored bytes are the uploaded ones", (await attachmentsService.content(picture!.id))?.equals(png) === true);
    check("the task counts its files", unwrap(await boardService.getStory(marked.id)).attachmentCount === 2);
    check("a foreign project cannot add a file", !(await attachmentsService.add(foreign.id, marked.id, uploader, { name: "a.txt", data: png })).ok);
    check("a file over the limit is refused", !(await attachmentsService.add(counted.id, marked.id, uploader, { name: "big", data: Buffer.alloc(10 * 1024 * 1024 + 1) })).ok);
    check("a foreign project cannot delete a file", !(await attachmentsService.remove(foreign.id, picture!.id, other.id, true)).ok);
    check("a member cannot delete someone else's file", !(await attachmentsService.remove(counted.id, picture!.id, other.id, false)).ok);
    unwrap(await attachmentsService.remove(counted.id, picture!.id, owner.id, false));
    for (let index = files.length - 1; index < 20; index += 1) {
      unwrap(await attachmentsService.add(counted.id, marked.id, uploader, { name: `${index}.txt`, data: png }));
    }
    check("a task holds at most 20 files", !(await attachmentsService.add(counted.id, marked.id, uploader, { name: "x.txt", data: png })).ok);

    console.log("\nNotifications:");
    const actorA = { id: owner.id, name: "Ana Test" };
    const actorB = { id: other.id, name: "Boris Test" };
    await notificationsService.assigned(marked, actorA, other.id);
    check("someone outside the project sees nothing", (await notificationsService.list(other.id)).length === 0 && (await notificationsService.unread(other.id)) === 0);
    await db.insert(projectMembers).values({ projectId: counted.id, userId: other.id, role: "member" });
    const [assignment1] = await notificationsService.list(other.id);
    check("an assignment names the person and the task", assignment1?.type === "assigned" && assignment1.actorName === "Ana Test" && assignment1.storyTitle === marked.title && !assignment1.read, assignment1);
    await notificationsService.assigned(marked, actorA, owner.id);
    await notificationsService.commented(marked, actorB, "Pogledao sam,\n radi.");
    const [toOwner] = await notificationsService.list(owner.id);
    check("the author hears about a comment, not about their own actions", toOwner?.type === "comment" && toOwner.excerpt === "Pogledao sam, radi." && (await notificationsService.unread(owner.id)) === 1, toOwner);
    await notificationsService.markRead(other.id, toOwner.id);
    check("nobody else can mark a notification read", (await notificationsService.unread(owner.id)) === 1);
    await notificationsService.markAllRead(owner.id);
    check("marking all as read clears the counter", (await notificationsService.unread(owner.id)) === 0);

    console.log("\nExport of labels:");
    const withLabels = await projectExportService.load(counted);
    check("labels and their links are exported", withLabels.labels.length === 1 && withLabels.storyLabels.length === 1, withLabels.storyLabels);
    const reread = projectImportSchema.safeParse(JSON.parse(JSON.stringify(withLabels)));
    check("the export is a valid import", reread.success && projectImportRelationshipError(reread.data) === null, reread.error?.issues[0]);
    const copy = await projectImportService.import(reread.data!, { id: owner.id, email: owner.email }, true);
    if (copy.status === "imported") {
      created.push(copy.projectId);
      const copied = (await boardService.getBacklog(copy.projectId)).flatMap((story) => story.labels.map((label) => label.name));
      check("an import brings the labels back", copied.length === 1 && copied[0] === "Hitno", copied);
    } else check("the export imports", false, copy);

    console.log("\nPassword reset:");
    const smtp = await startFakeSmtp();
    Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.port), SMTP_FROM: "boards@example.com" });
    await auth.api.requestPasswordReset({ body: { email: "nobody@example.com" } });
    await auth.api.requestPasswordReset({ body: { email: owner.email } });
    const mail = await nextMessage(smtp, 1);
    const resetToken = /\/reset\?token=([A-Za-z0-9_-]+)/.exec(mail)?.[1];
    check("only the known address receives a link", smtp.messages.length === 1 && mail.includes(owner.email) && resetToken !== undefined, mail.slice(0, 200));
    const stored = await db.select().from(verifications);
    check("the database does not hold the link's token", stored.length > 0 && stored.every((row) => !row.identifier.includes(resetToken!)), stored);
    await auth.api.requestPasswordReset({ body: { email: owner.email } });
    const second = /\/reset\?token=([A-Za-z0-9_-]+)/.exec(await nextMessage(smtp, 2))![1];
    await auth.api.signInEmail({ body: { email: owner.email, password: owner.password } });
    await auth.api.resetPassword({ body: { token: resetToken!, newPassword: "a-brand-new-password" } });
    const rejects = (run: () => Promise<unknown>) => run().then(() => false, () => true);
    check("the old password stops working", await rejects(() => auth.api.signInEmail({ body: { email: owner.email, password: owner.password } })));
    check("earlier sessions are signed out", (await db.select().from(sessions).where(eq(sessions.userId, owner.id))).length === 0);
    check("the new password works", !(await rejects(() => auth.api.signInEmail({ body: { email: owner.email, password: "a-brand-new-password" } }))));
    check("a link works once", await rejects(() => auth.api.resetPassword({ body: { token: resetToken!, newPassword: "another-password" } })));
    check("an older link stops working too", await rejects(() => auth.api.resetPassword({ body: { token: second, newPassword: "another-password" } })));
    await smtp.close();

    console.log("\nTrash:");
    check("restore of an active project is rejected", !(await projectsService.restore(pid)).ok);
    check("permanent delete requires Trash", !(await projectsService.permanentDelete(pid)).ok);
    await projectsService.softDelete(pid);
    check("trashed project is hidden", (await projectsService.findForMember(pid, owner.id)) === null &&
      (await projectsService.listTrashForUser(owner.id)).some((p) => p.id === pid));
    const purged = await projectsService.permanentDelete(pid);
    const leftover = await db.select({ id: stories.id }).from(stories).where(eq(stories.projectId, pid));
    check("permanent delete of a populated project succeeds and cascades", purged.ok && leftover.length === 0, purged);
  } finally {
    await db.delete(stories).where(inArray(stories.projectId, created));
    await db.delete(projects).where(inArray(projects.id, created));
    await db.delete(users).where(inArray(users.id, [owner.id, other.id]));
  }
  console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("Board integrity test crashed:", err);
  process.exit(1);
});
