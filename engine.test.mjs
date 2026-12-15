import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("two hours removes the newsletter gap only", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.training.map((t) => t.member),
    ["Rae"],
  );
  assert.deepEqual(r.gaps, [{ departing: "Rae", role: "Hall bookings" }]);
  assert.equal(r.departures[0].after, 0);
});
test("raising the budget prevents both interruptions", () => {
  const r = analyze({ ...example, settings: [{ hours: 5 }] });
  assert.equal(r.gaps.length, 0);
  assert.equal(r.training.length, 2);
});
test("a vacant duty requires two independent backups", () => {
  const x = structuredClone(example);
  x.skills[0].trained = false;
  x.skills[0].hoursNeeded = 1;
  assert.equal(analyze(x).training[0].prevented, 2);
});
test("contradictory status cannot grant free training", () =>
  assert.throws(
    () => analyze({ ...example, skills: [{ ...example.skills[1], hoursNeeded: 0 }] }),
    /hoursNeeded/,
  ));

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});

test("Suggest the cheapest remaining learner excluding the departing member", () => {
  const x = structuredClone(example);
  x.skills[3].hoursNeeded = 1;
  const option = analyze(x).backupOptions[0];
  assert.deepEqual([option.learner, option.hoursNeeded, option.extraHours], ["Rae", 2, 1]);
  x.settings[0].hours = 0;
  x.skills = [{ member: "Jo", role: "Hall", trained: false, hoursNeeded: 1 }];
  assert.equal(analyze(x).backupOptions[0].learner, "No willing learner");
});

test("A four-hour course can prevent three departures missed by a cheaper first pick", () => {
  const skills = [
    ["A", "Admin", 0],
    ["B", "Admin", 1],
    ["C", "Bookings", 4],
    ["D", "Hall", 0],
  ].map(([member, role, hoursNeeded]) => ({ member, role, hoursNeeded, trained: !hoursNeeded }));
  const r = analyze({ settings: [{ hours: 4 }], skills });
  assert.deepEqual(
    r.budgetPlans.map((p) => [p.hoursUsed, p.prevented, p.remaining]),
    [
      [1, 1, 5],
      [4, 3, 3],
    ],
  );
  assert.deepEqual(
    r.courseChanges.map((c) => [c.member, c.action]),
    [
      ["B", "Remove"],
      ["C", "Add"],
    ],
  );
});
test("A lone learner cannot cover their own departure", () => {
  const r = analyze({ settings: [{ hours: 1000000 }], skills: [example.skills[1]] });
  assert.equal(r.budgetPlans[1].hoursUsed, 0);
  assert.equal(r.budgetPlans[1].remaining, 1);
  assert.deepEqual(r.courseChanges, []);
});
test("Exact training plan matches independent course subsets and secondary cost", () => {
  const skills = [
    ...example.skills,
    { member: "Kai", role: "Keys", trained: false, hoursNeeded: 4 },
    { member: "Jo", role: "Keys", trained: false, hoursNeeded: 1 },
  ];
  const offers = skills.filter((s) => !s.trained);
  for (let hours = 0; hours <= 10; hours++) {
    let best = [Infinity, Infinity];
    for (let mask = 0; mask < 2 ** offers.length; mask++) {
      const picked = offers.filter((_, k) => mask & (1 << k));
      const spent = picked.reduce((n, r) => n + r.hoursNeeded, 0);
      if (spent > hours) continue;
      let missing = 0;
      for (const absent of new Set(skills.map((s) => s.member)))
        for (const role of new Set(skills.map((s) => s.role))) {
          if (
            !skills.some((s) => s.member !== absent && s.role === role && (s.trained || picked.includes(s)))
          )
            missing++;
        }
      if (missing < best[0] || (missing === best[0] && spent < best[1])) best = [missing, spent];
    }
    const p = analyze({ settings: [{ hours }], skills }).budgetPlans[1];
    assert.deepEqual([p.remaining, p.hoursUsed], best);
  }
});

test("Maximum coverage can lose a specific backup while preventing more gaps overall", () => {
  const skills = [
    ["A", "Admin", 0],
    ["B", "Admin", 1],
    ["C", "Bookings", 4],
    ["D", "Hall", 0],
  ].map(([member, role, hoursNeeded]) => ({ member, role, hoursNeeded, trained: !hoursNeeded }));
  const r = analyze({ settings: [{ hours: 4 }], skills });
  assert.deepEqual(
    r.maximumDepartures.map((t) => [t.departing, t.uncoveredRoles]),
    [
      ["A", "Admin"],
      ["B", ""],
      ["C", "Bookings"],
      ["D", "Hall"],
    ],
  );
  assert.equal(
    r.maximumDepartures.reduce((n, t) => n + t.maximumPlanGaps, 0),
    r.budgetPlans[1].remaining,
  );
  assert.equal(
    analyze({ settings: [{ hours: 0 }], skills }).maximumDepartures[0].uncoveredRoles,
    "Admin|Bookings",
  );
});
