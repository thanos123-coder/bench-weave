function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}
function single(data, name = "settings") {
  ok(Array.isArray(data) && data.length === 1, "Provide exactly one row in " + name);
  return data[0];
}
function bool(value, field) {
  ok(typeof value === "boolean", field + " must be true or false");
}

export const example = {
  settings: [{ hours: 2 }],
  skills: [
    { member: "Jo", role: "Newsletter", trained: true, hoursNeeded: 0 },
    { member: "Rae", role: "Newsletter", trained: false, hoursNeeded: 2 },
    { member: "Rae", role: "Hall bookings", trained: true, hoursNeeded: 0 },
    { member: "Kai", role: "Hall bookings", trained: false, hoursNeeded: 3 },
    { member: "Kai", role: "Membership", trained: true, hoursNeeded: 0 },
    { member: "Jo", role: "Membership", trained: true, hoursNeeded: 0 },
  ],
};
export function analyze({ settings, skills }) {
  let { hours } = single(settings);
  whole(hours, "hours");
  rows(skills, "skills", ["member", "role"], 200, 1);
  const members = new Set(),
    holders = new Map(),
    training = [],
    gaps = [];
  for (const s of skills) {
    bool(s.trained, "trained");
    whole(s.hoursNeeded, "hoursNeeded", s.trained ? 0 : 1, s.trained ? 0 : 1000000);
    members.add(s.member);
    if (!holders.has(s.role)) holders.set(s.role, new Set());
    if (s.trained) holders.get(s.role).add(s.member);
  }
  const missing = (member, roster = holders) =>
    [...roster]
      .filter(([, owners]) => !owners.size || (owners.size === 1 && owners.has(member)))
      .map(([role]) => role);
  const departures = [...members].map((member) => ({ member, before: missing(member).length, after: 0 }));
  // With no holder, the first trainee covers every departure except their own.
  while (hours > 0) {
    let best;
    for (const { member, role, hoursNeeded } of skills) {
      const owners = holders.get(role);
      if (owners.has(member) || hoursNeeded > hours) continue;
      const prevented = owners.size === 0 ? members.size - 1 : owners.size === 1 ? 1 : 0;
      if (
        prevented &&
        (!best ||
          prevented * best.hoursNeeded > best.prevented * hoursNeeded ||
          (prevented * best.hoursNeeded === best.prevented * hoursNeeded && prevented > best.prevented))
      )
        best = { member, role, hoursNeeded, prevented };
    }
    if (!best) break;
    hours -= best.hoursNeeded;
    holders.get(best.role).add(best.member);
    training.push({ step: training.length + 1, ...best, hoursLeft: hours });
  }
  for (const row of departures) {
    const lost = missing(row.member);
    row.after = lost.length;
    for (const role of lost) gaps.push({ departing: row.member, role });
  }
  const backupOptions = gaps.map(({ departing, role }) => {
    const candidate = skills
      .filter((s) => s.role === role && s.member !== departing && !holders.get(role).has(s.member))
      .sort((a, b) => a.hoursNeeded - b.hoursNeeded)[0];
    return {
      departing,
      role,
      learner: candidate?.member ?? "No willing learner",
      hoursNeeded: candidate?.hoursNeeded ?? "",
      hoursLeft: hours,
      extraHours: candidate ? Math.max(0, candidate.hoursNeeded - hours) : "",
    };
  });
  const before = departures.reduce((sum, d) => sum + d.before, 0);
  const budget = settings[0].hours;
  const greedy = new Set(
    skills.filter((s) => training.some((t) => t.role === s.role && t.member === s.member)),
  );
  // A role needs at most two new holders to survive any single departure.
  // Store minimum hours by number of gaps prevented, independent of the hour limit.
  const choices = [];
  let cost = new Float64Array(before + 1).fill(Infinity);
  cost[0] = 0;
  let ceiling = 0;
  for (const [role] of holders) {
    const entries = skills.filter((s) => s.role === role);
    const trained = entries.filter((s) => s.trained).length;
    const offers = entries
      .filter((s) => !s.trained)
      .sort((a, b) => a.hoursNeeded - b.hoursNeeded)
      .slice(0, Math.max(0, 2 - trained));
    if (!offers.length) continue;
    const first = trained ? 1 : members.size - 1;
    const gain = [0, first, first + 1];
    const next = cost.slice(),
      selected = new Uint8Array(before + 1);
    let price = 0;
    for (let n = 1; n <= offers.length; n++) {
      price += offers[n - 1].hoursNeeded;
      for (let v = 0; v <= ceiling; v++) {
        const c = cost[v] + price,
          at = v + gain[n];
        if (c <= budget && c < next[at]) {
          next[at] = c;
          selected[at] = n;
        }
      }
    }
    choices.push({ offers, gain, selected });
    ceiling += gain[offers.length];
    cost = next;
  }
  let best = ceiling;
  while (cost[best] > budget) best--;
  const optimum = new Set();
  let cursor = best;
  for (const { offers, gain, selected } of choices.reverse()) {
    const n = selected[cursor];
    for (const s of offers.slice(0, n)) optimum.add(s);
    cursor -= gain[n];
  }
  // Prefer no unnecessary changes when the quick plan is already optimal.
  const use = best === before - gaps.length && cost[best] === budget - hours ? greedy : optimum;
  const budgetPlans = [
    { plan: "Per hour", hoursUsed: budget - hours, prevented: before - gaps.length, remaining: gaps.length },
    { plan: "Maximum coverage", hoursUsed: cost[best], prevented: best, remaining: before - best },
  ];
  const courseChanges = skills
    .filter((s) => greedy.has(s) || use.has(s))
    .map((s) => ({
      role: s.role,
      member: s.member,
      hours: s.hoursNeeded,
      action: !use.has(s) ? "Remove" : greedy.has(s) ? "Keep" : "Add",
      inMaximumPlan: use.has(s),
    }));
  const trained = new Map([...holders.keys()].map((role) => [role, new Set()]));
  for (const s of skills) if (s.trained || use.has(s)) trained.get(s.role).add(s.member);
  const maximumDepartures = departures.map(({ member, after }) => {
    const uncovered = missing(member, trained);
    return {
      departing: member,
      perHourGaps: after,
      maximumPlanGaps: uncovered.length,
      gapChange: uncovered.length - after,
      uncoveredRoles: uncovered.join("|"),
    };
  });
  return { training, departures, gaps, backupOptions, budgetPlans, courseChanges, maximumDepartures };
}
