import { createHash, randomBytes } from "node:crypto";
import type { BugStatus, QaStatus } from "@/domain/types";
import type { BugReportInput, QaSessionInput } from "@/domain/validation/qa.schema";
import { qaRepo } from "@/infrastructure/repositories/qa.repo";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { boardService } from "./board.service";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(24).toString("base64url");

/**
 * Peer testing between two projects. The tested project opens a session and hands
 * out its link; another project accepts it and its members report bugs, which
 * become tasks in the tested project's backlog.
 */
export const qaService = {
  listForTested: (projectId: string) => qaRepo.listForTested(projectId),
  listForTester: (projectId: string) => qaRepo.listForTester(projectId),

  /** Returns the link token once; the database keeps only its hash. */
  async create(projectId: string, input: QaSessionInput, today: string): Promise<ActionResult<{ token: string }>> {
    if (input.deadline < today) return fail("Rok ne može biti u prošlosti");
    const token = newToken();
    await qaRepo.create({ projectId, ...input, tokenHash: hash(token) });
    return ok({ token });
  },

  /** A new link for a session nobody has accepted yet; the old one stops working. */
  async renewLink(projectId: string, sessionId: string): Promise<ActionResult<{ token: string }>> {
    const session = await qaRepo.findById(sessionId);
    if (!session || session.projectId !== projectId) return fail("Sesija testiranja ne postoji");
    if (session.status !== "pending") return fail("Sesija je već prihvaćena");
    const token = newToken();
    await qaRepo.setTokenHash(sessionId, hash(token));
    return ok({ token });
  },

  findPending: async (token: string) => {
    if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return null;
    const session = await qaRepo.findByTokenHash(hash(token));
    return session?.status === "pending" ? session : null;
  },

  async accept(token: string, testerProjectId: string): Promise<ActionResult<{ testedProjectId: string }>> {
    const session = await this.findPending(token);
    if (!session) return fail("Link za testiranje nije važeći ili je već iskorišćen");
    if (session.projectId === testerProjectId) return fail("Projekat ne može testirati sam sebe");
    if (!(await qaRepo.accept(session.id, testerProjectId))) return fail("Link za testiranje nije važeći ili je već iskorišćen");
    return ok({ testedProjectId: session.projectId });
  },

  async setStatus(projectId: string, sessionId: string, status: Exclude<QaStatus, "pending">): Promise<ActionResult<{ testerProjectId: string | null }>> {
    const session = await qaRepo.findById(sessionId);
    if (!session || session.projectId !== projectId) return fail("Sesija testiranja ne postoji");
    if (!session.testerProjectId) return fail("Sesiju još nijedan projekat nije prihvatio");
    await qaRepo.setStatus(sessionId, status);
    return ok({ testerProjectId: session.testerProjectId });
  },

  async remove(projectId: string, sessionId: string): Promise<ActionResult<{ testerProjectId: string | null }>> {
    const session = await qaRepo.findById(sessionId);
    if (!session || session.projectId !== projectId) return fail("Sesija testiranja ne postoji");
    await qaRepo.remove(sessionId);
    return ok({ testerProjectId: session.testerProjectId });
  },

  async report(
    testerProjectId: string,
    sessionId: string,
    authorId: string,
    input: BugReportInput,
    today: string,
  ): Promise<ActionResult<{ testedProjectId: string }>> {
    const session = await qaRepo.findById(sessionId);
    if (!session || session.testerProjectId !== testerProjectId) return fail("Sesija testiranja ne postoji");
    if (session.status !== "active") return fail("Sesija testiranja nije aktivna");
    if (today > session.deadline) return fail("Rok za prijavu grešaka je istekao");
    const result = await boardService.createStory(session.projectId, authorId, {
      title: input.title,
      description: input.description,
      bug: { severity: input.severity, qaSessionId: session.id },
    });
    if (!result.ok) return result;
    return ok({ testedProjectId: session.projectId });
  },

  async setBugStatus(projectId: string, storyId: string, status: BugStatus): Promise<ActionResult<{ testerProjectId: string | null }>> {
    const updated = await qaRepo.setBugStatus(projectId, storyId, status);
    if (!updated) return fail("Zadatak ne postoji");
    const session = updated.qaSessionId ? await qaRepo.findById(updated.qaSessionId) : null;
    return ok({ testerProjectId: session?.testerProjectId ?? null });
  },
};
