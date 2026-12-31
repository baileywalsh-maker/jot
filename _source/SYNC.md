# Jot sync with Muse — kept current to v52 (26 Dec 2026)

> **Rule:** every Jot change that touches data, fields or features is written up here in the
> same commit, so Muse can always work the app fully. See "What changed (for Muse)" at the end.

## The shape of it

Jot now runs on the phone **and** the computer. Devices and Muse never talk to each other
directly. They all share the same private repo:

- **Private repo:** `baileywalsh-maker/jot-sync`
- **Two live, two-way files in it:**
  - `jot-sync.json` — notes, subcategories, tags, buy-again, custom categories
  - `jot-work.json` (**new in v51**) — jobs, shifts, timesheets, log book, clock-in
- **One read-only file:** `jot-copy.json` (a backup copy, see below)
- **Each device:** reads/writes those files with the key Bailey pastes into
  Settings → Sync (the same key on each device)
- **Muse side:** Muse reads/writes that same file through the GitHub
  connector (`get_file_contents` / `create_or_update_file` on
  `baileywalsh-maker/jot-sync`). A file over 1 MB comes back empty from the contents call:
  read it as a git blob by its `sha`, never treat it as an empty file

The **public** `jot` repo holds the app code only. It never holds notes,
backups, tokens or any personal data. The sync file format and the token
rules are the whole privacy story — read them before touching sync.

## The notes file: `jot-sync.json`

```json
{
  "__jotSync": 1,
  "version": 12,
  "updatedAt": "2026-11-19T15:50:00.000Z",
  "updatedBy": "phone",
  "devices": { "d1a2": { "name": "phone", "at": "2026-12-26T09:00:00.000Z" } },
  "notes": [ { "id": "...", "text": "...", "type": "todo", "done": false,
               "ts": 1730000000000, "upd": 1730000001000, "kinds": ["Errand"],
               "due": null, "dueTime": null, "repeat": null, "remind": null,
               "notes": "", "pinned": false, "answer": "", "answeredAt": null,
               "doneAt": null, "applied": null,
               "steps": [ { "t": "Photos", "done": true } ] } ],
  "kinds": { "todo": ["Errand", "Home"], "idea": ["COACH", "Ledger"] },
  "tags": ["COACH", "Ledger"],
  "again": { "oat milk": { "n": 3, "t": 1730000000000, "label": "Oat milk" } },
  "custom": { "customTypes": [], "typeName": {}, "typeColour": {}, "kindColour": {} }
}
```

What syncs (two-way): notes, subcategories (`kinds`), tags, "buy again" (`again`),
and custom-category definitions (`custom`). What NEVER goes in `jot-sync.json`:
the locked section (`jot:vault` — scrambled on the phone and never leaves it),
bank details, the key. Hours, jobs, shifts and sheets go in `jot-work.json`, not here.
`devices` lists what's linked: leave it as it is.

**Note fields, in full** (Muse keeps any field it doesn't recognise exactly as it is):

| Field | Meaning |
|---|---|
| `id` | unique, never reused |
| `text` | the note. Shopping amounts are written in the text: `eggs x2`, `3x chicken` (Jot shows ×2 as a small badge; the text itself is never changed) |
| `type` | `shopping` `todo` `remember` `idea` `question`, or a custom category id from `custom.customTypes` |
| `done` | ticked (Shopping, To-do, Remember, custom). Ideas use `applied`, questions use `answer` |
| `doneAt` | ms timestamp when ticked (v40, used by the Sunday review). Set it when ticking, delete/null it when unticking |
| `ts` / `upd` | created / last changed (ms). Always set `upd` to now on any change |
| `kinds` | subcategories, e.g. `["Errand"]`. Required if the category has subcategories |
| `ord` | optional number — Bailey's manual order inside a list (v46). Leave it as it is |
| `due` | `YYYY-MM-DD` (local date, never from `toISOString`) or null |
| `dueTime` | `HH:MM` or null |
| `repeat` | `day` `weekday` (Mon–Fri) `week` `fortnight` `month` `quarter` (every 3 months) `year` or null. When Jot ticks a repeating note it moves `due` on and leaves it open |
| `remind` | minutes before the due time to buzz the phone (`0` = at the time); null = no buzz. Needs `due`. Since v39 these buzzes really arrive (Cloudflare) |
| `steps` | optional list `[{"t":"Photos","done":false}]` (v51): small steps inside one note. No steps = leave the field out. They reset when a repeating note rolls on |
| `pinned`, `notes` | pin to top; extra notes text |
| `applied` | ideas: ms when applied, else null |
| `answer`, `answeredAt` | questions |

## The work file: `jot-work.json` (v51, two-way)

```json
{
  "__jotWork": 1, "version": 8, "updatedAt": "ISO", "updatedBy": "computer", "devices": {},
  "jobs":   [ { "id": "j1", "name": "Harbour Hotel", "c": "#7fb4e0", "kind": "employed", "rate": 12.6,
                "start": "07:00", "end": "11:00", "brk": 0, "to": "Harbour Hotel",
                "days": [1,2,3,4,5], "checks": ["Hoover rooms"], "upd": 1766700000000 } ],
  "shifts": [ { "id": "s1", "job": "j1", "date": "2026-12-22", "start": "07:00", "end": "11:00", "brk": 0,
                "sent": null, "note": "", "showNote": false, "checks": [ { "t": "Hoover rooms", "done": true } ],
                "showChecks": false, "upd": 1766700000000 } ],
  "sheets": [ { "id": "t1", "no": "TS-0003", "made": "2026-12-12", "paid": "2026-12-18", "upd": 1766700000000 } ],
  "logs":   [ { "id": "l1", "at": 1766700000000, "text": "Boiler engineer came", "upd": 1766700000000 } ],
  "me": { "name": "..." }, "clock": null, "nos": {}, "at": {}
}
```

| Part | Meaning |
|---|---|
| `jobs` | `kind` `employed` (makes timesheets) or `self` (invoices). `rate` £/hour, `brk` unpaid break in minutes, `days` usual work days (0 = Sunday), `c` colour |
| `shifts` | `job` = job id, `date` `YYYY-MM-DD`, times `HH:MM` (an end before the start = finished after midnight). `sent` = id of the sheet it went on, or null |
| `sheets` | made timesheets and invoices. `paid` = date it was paid, or missing = waiting |
| `logs` | the log book: Bailey's own lines. `at` = when it happened (ms). Ticked notes and shifts show in the log book by themselves, never copy them in here |
| `me`, `clock`, `nos`, `at` | name for sheets (**never** bank details), clocked-in shift, sheet numbering, change times. Leave these alone |

**Muse can now:** log a shift, fix or delete an **unsent** shift, add a log book line, mark a
sheet paid. How: same steps as a note (read, change one thing, write back with the `sha`),
with a new unique `id`, and `upd` = now (ms) on whatever changed.

**Muse must not:** change or delete a shift whose `sent` is set, make or edit a sheet
(only `paid`), change a sheet number, invent a job (ask Bailey), or add bank details.
If the file is a 404, don't create it: Bailey opens Jot v51 once and it appears.

## Read-only copy: `jot-copy.json`

Same shape as a backup (`__jot: 5`, everything above in one file, plus `logs`), without the
locked section, bank details or key. Refreshed within seconds of a change. Muse may read it
and must **never write** it. For hours, prefer `jot-work.json`: that's the live one.

## The key (a GitHub token, on each device)

- Bailey makes a **fine-grained personal access token** in GitHub:
  Settings → Developer settings → Personal access tokens → Fine-grained
  tokens. Repository access: **only `baileywalsh-maker/jot-sync`**.
  Permissions: **Contents — Read and write** only. Nothing else.
  No expiry is convenient; 90 days is safer — if it expires, sync just
  stops stops and Settings says the key was not accepted.
- He pastes it into Jot → Settings → Sync. To link another device: **Settings → Sync → Copy key
  for another device** on the first one, open Jot on the other, paste, Link. A new empty device
  takes everything already in the files; it never overwrites them.
- It is stored in `localStorage` under `jot:sync-token` only. It is never
  written into the app code, never included in a backup (`backupText()`
  does not read that key — a test checks this), and only ever sent to
  `https://api.github.com`. Revoking it in GitHub stops syncing instantly.
- Muse **never sees the token** and must never ask for it. If Bailey says
  sync stopped working, the first thing to check is whether the token
  expired or was revoked — Settings will say "GitHub did not accept the key".

## How each device syncs

- Off by default (`prefs.syncEnabled`). Status shows in Settings → Sync and, on the computer,
  at the bottom of the sidebar.
- **Sends** about 2 seconds after any change, and straight away when the app is hidden.
- **Receives live:** while Jot is open and on screen it checks for changes about every 5 seconds
  (every 30 when left idle), and on opening, coming back to it, or pulling down on home.
- **Merge (three-way, by note id):** the phone keeps a snapshot of the
  notes as they were at the last good sync (`jot:sync`, and `jot:sync-work` for the work file).
  Jobs, shifts, sheets and log lines merge the same way, each by its own `id`.
  A note changed on one side only is taken from that side. A note added
  on either side is kept. A note deleted on one side and unchanged on the
  other is deleted. A note changed on **both** sides keeps the copy with
  the later `upd` (stamped on every note write, in `lsSet`), and the
  conflict is listed in Settings ("kept the newer copy"). Nothing is
  ever deleted silently outside that rule.
- **Conflicts with GitHub itself:** if the file changed under the phone
  (HTTP 409 on PUT), the phone re-fetches, re-merges and retries (up to 4 goes).
- **Failures are quiet and safe:** no token, bad token (401/403), offline,
  or a bad file all leave the phone's notes exactly as they are and say
  so in Settings. A failed sync never wipes local notes.

## How Muse adds / deletes a note (Muse's instructions)

1. Read the current file from the private repo:
   `get_file_contents` on `baileywalsh-maker/jot-sync`, path `jot-sync.json`.
   If it is a 404, there is nothing synced yet — tell Bailey to open Jot
   and tap Sync now once, then try again. Do **not** invent a file.
2. Decode the base64 content. Keep every note and every field exactly as
   it is, except the change Bailey asked for.
3. To **add** a note: append `{ "id": "<uid>", "text": "<Bailey's words>",
   "type": "<shopping|todo|remember|idea|question>", "done": false,
   "pinned": false, "ts": <now ms>, "upd": <now ms>, "kinds": null,
   "due": null, "dueTime": null, "repeat": null, "remind": null,
   "notes": "" }`. For an idea add `"applied": null`; for a question add
   `"answer": "", "answeredAt": null`. Use `uid()` style ids:
   `Date.now().toString(36) + random 5 chars` — never reuse an id.
   If the category has subcategories, the note needs one in `kinds`
   (e.g. To-do → `["Errand"]`); ask Bailey which one if unclear.
   Sort order does not matter — the phone sorts by `ts`.
4. To **delete** a note: remove that one object from `notes` and nothing
   else. To tick/untick: flip `done` and set `upd` to now. To edit text:
   change `text` and set `upd` to now.
5. Bump `version` by 1, set `updatedAt` to now (ISO), `updatedBy` to
   `"muse"`. Leave `kinds`, `tags`, `again`, `custom` untouched unless
   Bailey asked to change them.
6. Write it back with `create_or_update_file` on the same repo/path,
   passing the `sha` from step 1 and a message like
   `Jot sync: add "Buy oat milk"`. If the write fails with a sha conflict,
   re-read the file and redo the change on the fresh copy — never
   overwrite blindly.
7. Tell Bailey it's done. If Jot is open on the phone or computer it appears within seconds;
   if not, it's there when he next opens it.

## Limits (say these plainly, don't paper over them)

- The locked section, bank details and the key never leave the device they were typed on. The
  locked section on the computer is separate from the phone's.
- If the same note, shift or log line is changed in two places before they sync, the copy with
  the newer `upd` wins and the older edit is lost. That's why `upd` must always be set.
- A device that is closed or offline catches up when it next opens.
- The key is a bearer credential on each device: anyone with the device
  unlocked and the token could read/write the private repo. That is the
  same trust level as the phone itself. Revoke the token if the phone is
  lost.

## Tests

`node tests/run.mjs sync link` covers the files, merging, two devices, the key and bank details
staying put, photos over 1 MB and damaged files. Full suite: `node tests/run.mjs`.

## What changed (for Muse) — newest first

- **v52 (26 Dec):** the Jot logo now shows on the computer (browser tab, sidebar, link screen, installed app). No data or sync change.
- **v51 (26 Dec):** the big one.
  1. Jot has a **computer layout** and links phone + computer with the same key, live both ways.
  2. New two-way file **`jot-work.json`**: jobs, shifts, sheets, log book. Muse can log shifts now (rules above).
  3. New note field **`steps`**; new repeats **`weekday`** and **`quarter`**.
  4. New **log book** (`logs`) and **`paid`** date on sheets.
  5. `devices` and `updatedBy` say which device wrote last. Keep `devices`; set `updatedBy` to `"muse"`.
  6. Display only: Planner calendar, board, your year, choose shifts for a sheet, fill in usual shifts, spreadsheet export.

- **v50 (20 Dec):** wording tidy only. The old Reminders-app Shortcut route is gone (`prefs.shortcut` is left as is and ignored). No data or sync change.

- **v49 (12 Dec):** the app now calls it just **Sync** (general syncing; Muse is one user of it). Nothing in
  `jot-sync.json` changed. `jot-copy.json` is now refreshed within ~10s of any change to notes, hours, jobs or
  timesheets (was once a day), so it's always current. New prefs: `lastCopyAt` (ISO time), `copyHash` (internal).

- **v48 (11 Dec):** typing fixes only — round Add button always in view in the list add bar, and the keyboard stays up while picking categories/subcategories. No data or sync change.

- **v47 (11 Dec):** new **Due today** page (tap the red banner in Lists, or the due/late counts on home): late, today and done-today notes across every list. Display only — no data or sync change.

- **v46 (3 Dec):** new optional note field **`ord`** (number): Bailey's own order inside a list (drag to reorder).
  Lower = higher up; notes without `ord` sit above ordered ones. Muse: leave `ord` alone, and don't set it on new
  notes. Shifts (phone + `jot-copy.json` only, never in `jot-sync.json`) gained `checks` ([{t, done}]),
  `showChecks`, `note`, `showNote` (both "show" switches start off), and jobs gained `checks` (usual tasks, text only).
  `prefs.clock` = {job, at} while a shift is clocked in; `prefs.accent` = colour name. Nothing else changed in the file.

- **v45 (29 Nov):** Hours → tap a day on the Week chart to see that day's shifts and edit or delete any unsent one (Undo on delete). No data or sync change — shifts keep the same fields.
- **v43 (28 Nov):** adding a note from inside a list works again (it used to fail in To-do and with
  talk-to-text). If a list has subcategories, Jot now asks which one and saves on one tap. No change
  to the file format or note fields.
- **v42 (24 Nov):** pull down on Jot's home screen = refresh. It syncs with this file straight
  away (so a note Muse just added appears without closing Jot), and if a new version of Jot is
  on GitHub it shows "Updating Jot…" and loads it. So after Muse writes the file, Bailey can just
  pull down on home instead of closing and reopening. No change to the file format.

- **v41 (24 Nov):** smoother page animation. No data change.
- **v40 (23 Nov):** notes get `doneAt` when ticked (set it when Muse ticks, remove when unticking).
  New phone-only screens: Morning page (first open each day), Sunday review (weekly), light mode
  (`prefs.theme`), Shop done card. Prefs like these stay on the phone, not in the sync file.
- **v39 (23 Nov):** reminders work again: a note with `due` + `remind` buzzes the phone at
  `due`/`dueTime` minus `remind` minutes, once the phone has synced it. Shopping amounts are
  written as `eggs x2` / `3x eggs` in `text`; the Shopping list groups by aisle automatically.
  Swipe-to-snooze on the phone just moves `due` (Muse can do the same: change `due`, set `upd`).
  Jobs can have work days (`job.days`, phone/backup only). Daily read-only `jot-copy.json` added.
- **v37–v38 (21 Nov):** work moved off home into Hours (a full screen). No sync change.
- **v36 (20 Nov):** Hours page tabs. No sync change.


- **v53:** new read-only file `jot-widget.json` (summary for the iPhone widgets), rewritten by the app after a sync. Muse should not edit it. No note or field changes.

- **Widgets:** `widgets/widgets.js` (+ `loader.js`) are the iPhone widgets for all three apps, run in Scriptable. They only read each app's summary file. Not part of the Jot app.
- **Widget taps (31 Dec 2026):** a tap reopens the script, which shows the real app full screen inside Scriptable and links it with that app's own key. It counts as one more device in sync.
