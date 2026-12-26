import assert from "node:assert/strict";
import test from "node:test";
import {
  projectImportRelationshipError,
  projectImportSchema,
  projectImportValidationMessage,
  type ProjectImportData,
} from "../src/domain/validation/project-import.schema";

const projectId = "00000000-0000-4000-8000-000000000001";
const ownerId = "00000000-0000-4000-8000-000000000002";

function validExport(): ProjectImportData {
  return {
    formatVersion: 2,
    exportedAt: "2026-01-01T00:00:00.000Z",
    project: {
      id: projectId,
      name: "Import test",
      key: "IT",
      githubRepo: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
    members: [{
      userId: ownerId,
      firstName: "Test",
      lastName: "Owner",
      email: "owner@example.com",
      joinedAt: "2026-01-01T00:00:00.000Z",
      role: "admin",
    }],
    columns: [{
      id: "00000000-0000-4000-8000-000000000003",
      projectId,
      name: "To do",
      position: 0,
      wipLimit: null,
      isDone: false,
    }],
    sprints: [],
    stories: [],
    tasks: [],
    comments: [],
    retrospectives: [],
    activities: [],
    labels: [],
    storyLabels: [],
  };
}

test("import accepts projects with zero or one Done column", () => {
  const withoutDone = validExport();
  assert.equal(projectImportValidationMessage(withoutDone), null);

  const withOneDone = validExport();
  withOneDone.columns[0].isDone = true;
  assert.equal(projectImportValidationMessage(withOneDone), null);
});

test("import rejects projects with multiple Done columns", () => {
  const data = validExport();
  data.columns[0].isDone = true;
  data.columns.push({
    id: "00000000-0000-4000-8000-000000000004",
    projectId,
    name: "Also done",
    position: 1,
    wipLimit: null,
    isDone: true,
  });

  assert.match(
    projectImportValidationMessage(data) ?? "",
    /najviše jednu završnu \(Done\) kolonu/,
  );
});

test("import keeps capacity and estimates optional for older files", () => {
  const data = validExport();
  data.members[0].weeklyCapacityHours = 20;
  data.stories.push({
    id: "00000000-0000-4000-8000-000000000006",
    projectId,
    columnId: data.columns[0].id,
    columnName: "To do",
    number: 1,
    sprintId: null,
    sprintName: null,
    title: "Estimated story",
    description: null,
    position: 0,
    authorId: ownerId,
    authorName: "Test Owner",
    authorEmail: "owner@example.com",
    assigneeId: null,
    assigneeName: null,
    assigneeEmail: null,
    estimatedHours: 8,
    priority: "medium",
    type: "story",
    severity: null,
    bugStatus: null,
    dueDate: null,
    completedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  });
  assert.equal(projectImportValidationMessage(data), null);

  data.stories[0].estimatedHours = 1000;
  assert.match(projectImportValidationMessage(data) ?? "", /estimatedHours/);
});

test("import rejects sprint goals that exceed the stored text byte limit", () => {
  const data = validExport();
  data.sprints.push({
    id: "00000000-0000-4000-8000-000000000005",
    projectId,
    name: "Sprint",
    goal: "é".repeat(32_768),
    startDate: "2026-01-01",
    endDate: "2026-01-14",
    status: "planned",
    createdAt: "2026-01-01T00:00:00.000Z",
    storyCount: 0,
    totalHours: 0,
  });

  assert.match(
    projectImportValidationMessage(data) ?? "",
    /sprints\.0\.goal: Tekst prelazi maksimalnu veličinu za bazu podataka/,
  );
});

test("import upgrades a Tapiz Boards (format 1) export", () => {
  const current = validExport();
  const project: Partial<ProjectImportData["project"]> = { ...current.project };
  delete project.key;
  const legacy = {
    ...current,
    formatVersion: 1,
    project: { ...project, ownerId, ownerName: "Test Owner", ownerEmail: "owner@example.com" },
    members: current.members.map((member) => ({ ...member, role: undefined, isOwner: true })),
    stories: ["2026-03-01", "2026-02-01"].map((day, index) => ({
      id: `00000000-0000-4000-8000-00000000001${index}`,
      projectId,
      columnId: null,
      columnName: null,
      sprintId: null,
      sprintName: null,
      title: day,
      description: null,
      position: index,
      authorId: ownerId,
      authorName: "Test Owner",
      authorEmail: "owner@example.com",
      assigneeId: null,
      assigneeName: null,
      assigneeEmail: null,
      storyPoints: 3,
      priority: "low",
      type: "story",
      severity: null,
      bugStatus: null,
      dueDate: null,
      createdAt: `${day}T00:00:00.000Z`,
      updatedAt: `${day}T00:00:00.000Z`,
    })),
  };

  const parsed = projectImportSchema.parse(legacy);
  assert.equal(projectImportRelationshipError(parsed), null);
  assert.equal(parsed.project.key, "IT");
  assert.equal(parsed.members[0].role, "admin");
  assert.deepEqual(parsed.stories.map((story) => story.number), [2, 1]);
});
