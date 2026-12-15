# Bench Weave

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Help a club decide which volunteers to cross-train first by simulating each key role holder’s departure under a fixed training budget.**

## Who would open it

As a club secretary preparing for committee turnover, use your role list and volunteer training offers to choose what to teach this month. If only Jo can produce a newsletter, teaching Rae in two hours removes that gap when Jo leaves.

## Compare two training plans

A club has four volunteers and four training hours. Adding a backup for a single holder takes one hour. Teaching someone a vacant role takes four. Bench Weave picks the first option for its better return per hour, then cannot use the remaining three hours. It prevents one gap across the four possible departures when it could prevent three.

Added an exact training allocation under the hour budget and a list of changes from the per-hour plan.

Select `budgetPlans` in **Results**. Compare gaps prevented by the per-hour ranking and the maximum coverage plan. Use courseChanges to see which courses to keep, remove or add for the second plan.

**Worked example** — With two hours, both plans teach Rae the newsletter and prevent one gap. With four volunteers, a one-hour backup can lose to a four-hour course covering a vacant role in three departure scenarios.

## Research and comparison

* [Australian Sports Commission · Succession planning](https://www.ausport.gov.au/volunteering/sport-volunteer-resource-hub/setting-up-for-sucess/succession-planning) — The club guide asks organizers to document the skills each key role needs and support prospective successors with training. The decision should identify actual willing trainees.

* [Fabio Furini · Multiple-choice knapsack exercises](https://fabiofurini.github.io/dynamic-programming/exercises/dp-multiple-choice-knapsack/) — A dynamic program compares choices by class and stores the selections to recover an optimal allocation. Each role can supply one class of training packages.

The current ranking is convenient when a training session must be picked immediately. A multiple-choice knapsack calculation evaluates complete plans, so a coordinator can decide whether to discard the first recommendation before committing hours.

## Design and verification for version 0.2

Add a full-budget comparison and an alternative training roster. Show the hours used, departure gaps prevented and remaining, and which courses to keep, replace or add.

For a vacant role the first trainee covers every single departure except their own. The second covers that last gap. For a role with one holder a single backup suffices. Compare doing nothing with the cheapest relevant one- and two-person packages. Process roles in order and retain the minimum hours for each attainable number of prevented gaps. Recover a maximum-coverage plan within budget, preferring fewer hours on ties. The score is bounded by the number of members times the number of roles.

**Check this case** — In the four-person example the alternative spends all four hours and prevents three gaps. If a lone volunteer offers to learn a vacant duty, training them prevents zero gaps on their own departure and should consume no hours.

All departures and roles count equally. Multiple duties may fall to the same person. The calculation does not test simultaneous work or the quality of training.

**Implementation limits** — The comparison counts each single departure equally and assumes one person can cover multiple duties.

## Follow-up review

Added a list of uncovered duties for every possible single departure under the maximum coverage plan.

Use maximumDepartures to compare gap counts. Check uncoveredRoles even when gapChange is zero because the duties at risk can change.

**Regression case** — In a four-member team, training C in Bookings leaves Admin uncovered when A departs. Across the four departures the maximum plan leaves three gaps.

Roles separated by a vertical bar are uncovered in the same departure case. Simultaneous departures are outside this calculation.

## Alternate example · Kai learns bookings faster

Shorten Kai’s training to one hour. Hall bookings gains a backup first, leaving just one hour for the two-hour Newsletter training.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `training` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Backup options show the cheapest willing learner for each departure separately. The same training may help several cases, so avoid adding those hours twice.

## Why build a separate tool

Use a role-by-member skills matrix, willing trainees and training hours to rank backup pairs by the uncovered duties they prevent across departure scenarios.

Try that task with [engelsystem/engelsystem](https://github.com/engelsystem/engelsystem) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`volunteer succession stars:>=1000`](https://github.com/search?type=repositories&q=volunteer+succession+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`volunteer succession in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=volunteer+succession+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 0 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`settings`** — One row with hours, the whole training hours available across the club.

* **`skills`** — Use one row per member and role pair. Provide a member alias, a role label, a trained boolean and hoursNeeded. Enter zero for trained members and positive whole hours for willing learners. Omit unavailable pairings.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Build the current set of role holders. For each possible single member departure, count roles left without a holder. Try each affordable training offer and count the gaps it closes across all departures. Select the greatest reduction per hour, breaking ties by total reduction, then input order. Recompute after each selection and stop when no affordable offer helps. Limit the exercise to 200 pairs.

## What to do with the result

Review training in the proposed order with each trainee. Compare before and after counts in departures and check gaps for outstanding role names. Increase hours to see which additional backups become possible.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`settings`** — `hours` (number)

* **`skills`** — `member` (string), `role` (string), `trained` (boolean), `hoursNeeded` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`training`** · 1 → 1 rows. `step`, `member`, `role`, `hoursNeeded`, `prevented`, `hoursLeft`.

* **`departures`** · 3 → 3 rows. `member`, `before`, `after`.

* **`gaps`** · 1 → 1 rows. `departing`, `role`.

* **`backupOptions`** · 1 → 1 rows. `departing`, `role`, `learner`, `hoursNeeded`, `hoursLeft`, `extraHours`.

* **`budgetPlans`** · 2 → 2 rows. `plan`, `hoursUsed`, `prevented`, `remaining`.

* **`courseChanges`** · 1 → 1 rows. `role`, `member`, `hours`, `action`, `inMaximumPlan`.

* **`maximumDepartures`** · 3 → 3 rows. `departing`, `perHourGaps`, `maximumPlanGaps`, `gapChange`, `uncoveredRoles`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

The greedy sequence can miss a stronger combination. One member may cover multiple duties. Test simultaneous commitments separately.

## Acceptance cases

A second trained holder eliminates the sole-holder gap. A three-hour offer under a two-hour budget stays unselected and leaves the gap visible.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Two hours removes the newsletter gap only
* Raising the budget prevents both interruptions
* A vacant duty requires two independent backups
* Contradictory status cannot grant free training
* Replaying an exported workspace preserves the original rows and result
* Suggest the cheapest remaining learner excluding the departing member
* A four-hour course can prevent three departures missed by a cheaper first pick
* A lone learner cannot cover their own departure
* Exact training plan matches independent course subsets and secondary cost
* Maximum coverage can lose a specific backup while preventing more gaps overall

## Pilot before broader release

Replay the previous committee change and compare uncovered duties and training hours with the handover you used.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
