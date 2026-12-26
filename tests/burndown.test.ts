import assert from "node:assert/strict";
import test from "node:test";
import { sprintBurndown } from "../src/domain/services/burndown";

const sprint = { startDate: "2026-12-30", endDate: "2027-01-02" };

test("burndown subtracts finished hours from the day they were finished", () => {
  const result = sprintBurndown(
    [
      { estimatedHours: 5, completedAt: "2026-12-31T09:00:00Z" },
      { estimatedHours: 3, completedAt: null },
      { estimatedHours: null, completedAt: "2026-12-30T09:00:00Z" },
    ],
    sprint,
    "2027-01-01",
  );
  assert.deepEqual(result.days, ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.equal(result.total, 8);
  assert.deepEqual(result.remaining, [8, 3, 3]);
});

test("burndown of a sprint that has not started has no points", () => {
  assert.deepEqual(sprintBurndown([], sprint, "2026-12-01").remaining, []);
});
