# Bench Weave

Help a club decide which volunteers to cross-train first by simulating each key role holder’s departure under a fixed training budget.

As a club secretary preparing for committee turnover, use your role list and volunteer training offers to choose what to teach this month. If only Jo can produce a newsletter, teaching Rae in two hours removes that gap when Jo leaves.

## Compare two training plans

Added an exact training allocation under the hour budget and a list of changes from the per-hour plan. With two hours, both plans teach Rae the newsletter and prevent one gap. With four volunteers, a one-hour backup can lose to a four-hour course covering a vacant role in three departure scenarios.

Added a list of uncovered duties for every possible single departure under the maximum coverage plan.

![Bench Weave offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `budgetPlans` in Results. Compare gaps prevented by the per-hour ranking and the maximum coverage plan. Use courseChanges to see which courses to keep, remove or add for the second plan.

Use maximumDepartures to compare gap counts. Check uncoveredRoles even when gapChange is zero because the duties at risk can change.

The comparison counts each single departure equally and assumes one person can cover multiple duties. Roles separated by a vertical bar are uncovered in the same departure case. Simultaneous departures are outside this calculation.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Kai learns bookings faster** — Shorten Kai’s training to one hour. Hall bookings gains a backup first, leaving just one hour for the two-hour Newsletter training.

Choose **Compare examples** to load the second case and inspect `training`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Backup options show the cheapest willing learner for each departure separately. The same training may help several cases, so avoid adding those hours twice.

## Input reference

- **`settings`** · One row with hours, the whole training hours available across the club.
  
  Headers — `hours`
- **`skills`** · Use one row per member and role pair. Provide a member alias, a role label, a trained boolean and hoursNeeded. Enter zero for trained members and positive whole hours for willing learners. Omit unavailable pairings.
  
  Headers — `member`, `role`, `trained`, `hoursNeeded`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `training` · 1 sample rows
- `departures` · 3 sample rows
- `gaps` · 1 sample rows
- `backupOptions` · 1 sample rows
- `budgetPlans` · 2 sample rows
- `courseChanges` · 1 sample rows
- `maximumDepartures` · 3 sample rows

First row of `budgetPlans` from the included example

```json
{
  "plan": "Per hour",
  "hoursUsed": 2,
  "prevented": 1,
  "remaining": 1
}
```

Review training in the proposed order with each trainee. Compare before and after counts in departures and check gaps for outstanding role names. Increase hours to see which additional backups become possible.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv budgetPlans
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace settings=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `bench-weave --demo`. Remove it with `npm uninstall --global bench-weave`.

## Method and limits

Build the current set of role holders. For each possible single member departure, count roles left without a holder. Try each affordable training offer and count the gaps it closes across all departures. Select the greatest reduction per hour, breaking ties by total reduction, then input order. Recompute after each selection and stop when no affordable offer helps. Limit the exercise to 200 pairs.

The greedy sequence can miss a stronger combination. One member may cover multiple duties. Test simultaneous commitments separately.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
