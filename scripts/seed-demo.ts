/**
 * Demo accounts and projects, for trying the application out.
 *
 *   npm run seed:demo
 *
 * The password is random unless DEMO_PASSWORD is set. It refuses to run on a
 * database that already has accounts.
 */
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { boardService } from "../src/application/board.service";
import { labelsService } from "../src/application/labels.service";
import { notificationsService } from "../src/application/notifications.service";
import type { LabelColor } from "../src/domain/types";
import { projectsService } from "../src/application/projects.service";
import { qaService } from "../src/application/qa.service";
import { sprintsService } from "../src/application/sprints.service";
import { db } from "../src/infrastructure/db/client";
import { projectMembers, stories, users } from "../src/infrastructure/db/schema";
import { auth } from "../src/lib/auth";
import type { ActionResult } from "../src/lib/action-result";

function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

const day = (offset: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString("sv-SE");
};

async function main() {
  if ((await db.select({ id: users.id }).from(users).limit(1)).length > 0) {
    throw new Error("The database already has accounts; demo data is only for an empty one.");
  }
  const password = process.env.DEMO_PASSWORD || randomBytes(9).toString("base64url");
  const account = async (firstName: string, lastName: string, email: string) => {
    const { user } = await auth.api.signUpEmail({ body: { name: `${firstName} ${lastName}`, firstName, lastName, email, password } });
    return user.id;
  };
  const ana = await account("Ana", "Jovanović", "demo@example.com");
  const marko = await account("Marko", "Petrović", "marko@example.com");
  const jelena = await account("Jelena", "Ilić", "jelena@example.com");

  const { id: pid } = unwrap(await projectsService.create(ana, "Studentski servis"));
  await projectsService.addMemberByEmail(pid, "marko@example.com", "member");
  await projectsService.addMemberByEmail(pid, "jelena@example.com", "member");
  for (const id of [ana, marko, jelena]) await projectsService.setMemberCapacity(pid, id, 20);

  await sprintsService.create(pid, { name: "Sprint 1", goal: "Prijava ispita od početka do kraja.", startDate: day(-6), endDate: day(7) });
  const [sprint] = await sprintsService.listByProject(pid);
  unwrap(await sprintsService.setStatus(pid, sprint.id, "active"));
  const columns = await boardService.getColumns(pid);

  type Task = [title: string, column: number | null, hours: number, who: string | null, priority: "low" | "medium" | "high", finishedDaysAgo?: number];
  const tasks: Task[] = [
    ["Model podataka za ispitne rokove", 3, 6, ana, "medium", 4],
    ["Prijava korisnika", 3, 8, marko, "high", 3],
    ["Spisak predmeta za studenta", 3, 5, jelena, "medium", 1],
    ["Prijava ispita", 1, 10, ana, "high"],
    ["Potvrda prijave na email", 1, 4, marko, "medium"],
    ["Pregled prijavljenih ispita", 2, 6, jelena, "medium"],
    ["Odjava ispita pre roka", 0, 5, marko, "medium"],
    ["Izvoz spiska za nastavnika", 0, 4, null, "low"],
    ["Obaveštenja o promeni termina", null, 8, null, "medium"],
    ["Pretraga predmeta", null, 3, null, "low"],
  ];
  for (const [title, column, hours, who, priority, finishedDaysAgo] of tasks) {
    unwrap(await boardService.createStory(pid, ana, {
      title,
      description: "",
      columnId: column === null ? null : columns[column].id,
    }));
    const [row] = await db.select({ id: stories.id }).from(stories).where(eq(stories.title, title));
    await db
      .update(stories)
      .set({
        estimatedHours: hours,
        assigneeId: who,
        priority,
        ...(finishedDaysAgo !== undefined && { completedAt: new Date(Date.now() - finishedDaysAgo * 86_400_000) }),
      })
      .where(eq(stories.id, row.id));
    if (title === "Prijava ispita") {
      for (const step of ["Forma za izbor roka", "Provera uslova za prijavu", "Čuvanje prijave"]) {
        unwrap(await boardService.addTask(pid, row.id, step));
      }
      const [first] = (await boardService.getSteps([row.id]))[row.id];
      unwrap(await boardService.setTaskDone(pid, first.id, true));
      await boardService.addComment(row.id, marko, "Proveriti i studente sa prenetim ispitima.");
    }
  }

  const mark = async (name: string, color: LabelColor, ...titles: string[]) => {
    const label = unwrap(await labelsService.create(pid, { name, color }));
    for (const title of titles) {
      const [row] = await db.select({ id: stories.id }).from(stories).where(eq(stories.title, title));
      const current = unwrap(await boardService.getStory(row.id)).labels.map((item) => item.id);
      unwrap(await labelsService.setForStory(pid, row.id, [...current, label.id]));
    }
  };
  await mark("Ispiti", "violet", "Prijava ispita", "Pregled prijavljenih ispita", "Odjava ispita pre roka");
  await mark("Email", "teal", "Potvrda prijave na email", "Obaveštenja o promeni termina");
  await mark("Hitno", "red", "Prijava ispita");

  const [first] = await db.select({ id: stories.id }).from(stories).where(eq(stories.title, "Prijava ispita"));
  await notificationsService.commented({ id: first.id, projectId: pid }, { id: marko, name: "Marko Petrović" }, "Proveriti i studente sa prenetim ispitima.");

  // A second project that tests the first one.
  const { id: tester } = unwrap(await projectsService.create(marko, "Mobilna aplikacija"));
  await db.insert(projectMembers).values({ projectId: tester, userId: ana, role: "admin" });
  const { token } = unwrap(await qaService.create(pid, { name: "Prvi krug testiranja", deadline: day(10) }, day(0)));
  unwrap(await qaService.accept(token, tester));
  const [session] = await qaService.listForTested(pid);
  unwrap(await qaService.report(tester, session.id, marko, {
    title: "Prijava prolazi i posle isteka roka",
    description: "Izabrati rok koji je istekao i potvrditi prijavu.",
    severity: "high",
  }, day(0)));

  writeFileSync(".env.demo", `DEMO_EMAIL=demo@example.com\nDEMO_PASSWORD=${password}\n`, { mode: 0o600 });
  console.log("Demo data created. Sign in as demo@example.com; the password is in .env.demo.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
