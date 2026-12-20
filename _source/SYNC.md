# Jot sync with Muse — kept current to v42 (24 Nov 2026)

> **Rule:** every Jot change that touches data, fields or features is written up here in the
> same commit, so Muse can always work the app fully. See "What changed (for Muse)" at the end.

## The shape of it

The phone and Muse never talk to each other directly. They share one file:

- **Private repo:** `baileywalsh-maker/jot-sync` (private — Bailey creates it;
  Muse's GitHub App cannot create repos, it can only write to repos it is
  installed on, so Bailey also installs the Muse GitHub App on it)
- **File in it:** `jot-sync.json`
- **Phone side:** Jot reads/writes that file with a token Bailey pastes into
  Settings → Sync with Muse (see below)
- **Muse side:** Muse reads/writes that same file through the GitHub
  connector (`get_file_contents` / `create_or_update_file` on
  `baileywalsh-maker/jot-sync`)

The **public** `jot` repo holds the app code only. It never holds notes,
backups, tokens or any personal data. The sync file format and the token
rules are the whole privacy story — read them before touching sync.

## The file

```json
{
  "__jotSync": 1,
  "version": 12,
  "updatedAt": "2026-11-19T15:50:00.000Z",
  "updatedBy": "phone",
  "notes": [ { "id": "...", "text": "...", "type": "todo", "done": false,
               "ts": 1730000000000, "upd": 1730000001000, "kinds": ["Errand"],
               "due": null, "dueTime": null, "repeat": null, "remind": null,
               "notes": "", "pinned": false, "answer": "", "answeredAt": null,
               "doneAt": null, "applied": null } ],
  "kinds": { "todo": ["Errand", "Home"], "idea": ["COACH", "Ledger"] },
  "tags": ["COACH", "Ledger"],
  "again": { "oat milk": { "n": 3, "t": 1730000000000, "label": "Oat milk" } },
  "custom": { "customTypes": [], "typeName": {}, "typeColour": {}, "kindColour": {} }
}
```

What syncs (two-way): notes, subcategories (`kinds`), tags, "buy again" (`again`),
and custom-category definitions (`custom`). What NEVER goes in `jot-sync.json`:
the locked section (`jot:vault` — scrambled on the phone and never leaves it),
hours, jobs, shifts, sheets/invoices. Muse must never add them to this file.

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
| `repeat` | `day` `week` `fortnight` `month` `year` or null |
| `remind` | minutes before the due time to buzz the phone (`0` = at the time); null = no buzz. Needs `due`. Since v39 these buzzes really arrive (Cloudflare helper) |
| `pinned`, `notes` | pin to top; extra notes text |
| `applied` | ideas: ms when applied, else null |
| `answer`, `answeredAt` | questions |

**Read-only daily copy (v39): `jot-copy.json`** in the same private repo. With sync on, the
phone writes it once a day: same shape as `jot-backup.json` (`__jot: 5`, notes, kinds, prefs,
`jobs`, `shifts`, `sheets`, …) but never the locked section, bank/payment details or the token.
Muse may **read** it to answer questions about hours, jobs, shifts and sent timesheets.
Muse must **never write** it — the phone overwrites it daily and never reads it back.

## The token (phone side)

- Bailey makes a **fine-grained personal access token** in GitHub:
  Settings → Developer settings → Personal access tokens → Fine-grained
  tokens. Repository access: **only `baileywalsh-maker/jot-sync`**.
  Permissions: **Contents — Read and write** only. Nothing else.
  No expiry is convenient; 90 days is safer — if it expires, sync just
  stops and Settings says the token was not accepted.
- He pastes it into Jot → Settings → Sync with Muse → token field.
- It is stored in `localStorage` under `jot:sync-token` only. It is never
  written into the app code, never included in a backup (`backupText()`
  does not read that key — a test checks this), and only ever sent to
  `https://api.github.com`. Revoking it in GitHub stops syncing instantly.
- Muse **never sees the token** and must never ask for it. If Bailey says
  sync stopped working, the first thing to check is whether the token
  expired or was revoked — Settings will say "GitHub did not accept the
  token".

## How the phone syncs

- Off by default (`prefs.syncEnabled`). Switching it on shows the token
  box and a Sync now button. Status line says Off / no token yet /
  Last synced … / Last sync failed: …
- **Auto:** on opening the app (2s after load), ~8 seconds after any note
  change, and when the app is hidden/closed (best effort).
- **Manual:** Settings → Sync now.
- **Merge (three-way, by note id):** the phone keeps a snapshot of the
  notes as they were at the last good sync (`jot:sync` in localStorage).
  A note changed on one side only is taken from that side. A note added
  on either side is kept. A note deleted on one side and unchanged on the
  other is deleted. A note changed on **both** sides keeps the copy with
  the later `upd` (stamped on every note write, in `lsSet`), and the
  conflict is listed in Settings ("kept the newer copy"). Nothing is
  ever deleted silently outside that rule.
- **Conflicts with GitHub itself:** if the file changed under the phone
  (HTTP 409 on PUT), the phone re-fetches, re-merges and retries once.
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
7. Tell Bailey the note is synced and that it will appear in Jot the next
   time he opens it. If Jot is already open, tell him to **pull down on
   the home screen** (v42) — that syncs straight away. (The phone also
   auto-syncs on open and ~8s after its own edits; it doesn't poll.)

## Limits (say these plainly, don't paper over them)

- Two-way sync is **notes only**. Hours, jobs, shifts and timesheets are
  readable (once a day, up to a day old) in `jot-copy.json`, but Muse can't
  change them — logging a shift has to be done on the phone. Locked notes
  never leave the phone.
- The phone does **not** poll while open. A note Muse adds shows up when
  Jot is next opened, or after a manual Sync now — not live while Bailey
  stares at the app.
- If Bailey edits a note on the phone and Muse edits the same note before
  the phone syncs, the newer copy wins and the older edit is lost. The
  phone reports this in Settings; Muse cannot see it happened.
- If two phones ever shared one token, last-write-wins per note still
  applies, but the snapshot logic assumes one phone. Jot is one phone.
- The token is a bearer credential on the phone: anyone with the phone
  unlocked and the token could read/write the private repo. That is the
  same trust level as the phone itself. Revoke the token if the phone is
  lost.

## Tests

`node tests/run.mjs sync` — 27 checks against a pretend GitHub
(fake `api.github.com` route): off by default, Muse note pulled on open,
phone note pushed, delete propagates, merge rules, both-ways conflict
keeps newer + is reported, bad token fails cleanly, token never in backup.
Full suite: `node tests/run.mjs` — 206 passed, 0 failed (v35).

## What changed (for Muse) — newest first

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

