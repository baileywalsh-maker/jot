# Jot: full history (read only when needed)

Current state and rules live in `JOT_handover.md`.

## v53 (31 Dec 2026): iPhone widgets
- Links `#todo` `#shop` `#idea` open that list ready to type.
- After a sync the app writes `jot-widget.json` in jot-sync (read-only summary for the widgets).

## Newest first
- v52 (26 Dec): **logo on the computer.** The phone logo redrawn as a vector (`icon.svg`): browser tab (`favicon.ico` for older
  browsers), sidebar and link screen (`.logo`), and rounded `icon-round-192/512.png` for the installed app. The square icons are
  now "maskable" in the manifest; the iPhone icon (`icon-180.png`) is unchanged.
- v51 (26 Dec): **computer layout, linked devices, planner, log book.**
  - Sync engine rewritten: `SYNC_FILES` (`jot-sync.json`, new `jot-work.json`), `syncFile` keeps what came in before
    sending, `linkPoll` checks the folder's ETag every 5s, `navigator.locks` between tabs, >1 MB via blobs. "Copy key for
    another device" (`#sync-copy`), `linkWelcome` on a new empty device (`prefs.linkSkip` = said no). Bank details, locked
    section and key stay put (`stripMe`, `stripSheet`).
  - `body.pc` at 1000px and wider (`isPc`): sidebar, wide home, board, side-panel editor that saves itself (`editFlush`),
    Ctrl+K (`openPal`), N / 1–5 ? Esc, drag a note to a list, right-click menu, paste a picture.
  - Planner (`openPlanner`), Log book (`openLog`, `jot:logs`), steps (`n.steps`), weekday/quarter repeats, more date words.
  - Hours: choose shifts (`pickOpen`), fill usual shifts (`missedShifts`), `sheet.paid`, Your year (tax year, `hoursCSV`),
    weekly subtotals, sheet numbers never reused.
  - `--on` = text colour on top of `--cream`: use it for any new button, it fixes light mode.
  - Caught us out: `#pc-main` and `#list` can hold the same rows, so `paintPcHome` empties itself while in Lists.
- v50 (20 Dec): **wording sweep.** Removed the old "Reminders app / Jot Reminder shortcut" toggle, its test button and
  guide box (`prefs.shortcut` left in data, ignored; `remindOnPhone` always uses Calendar). Reminders guide rewritten for
  notifications. Edit button "Remind me on my phone" → "Add to Calendar". No "helper" on screen ("reminder service");
  "Could not / did not / cannot" → contractions; "That is not it" → "Wrong code"; Backup and token text tightened;
  "Send notes somewhere" → "Export". `basics` test checks Settings/guide have no Shortcut, helper or Muse wording.

Paste this at the start of a new chat, and upload the latest `jot_vNN.zip` with it.

---

## What Jot is

A quick-capture notes app I built with Claude. The app is `index.html` plus
`sw.js`, `manifest.json` and icons. No framework, no build step. Everything
saves to the phone's own storage on my iPhone, and it runs from my home screen.
It's for me only, not for selling.

**Hosted on GitHub Pages since v34** (moved off Netlify to save the subscription).
The app files sit at the top of the repo. To update: unzip, then on github.com
Add file → Upload files → drag everything in → Commit (see `UPDATING.md`).
No commands, no build. Data lives on the phone, so updating never touches it.
Moving to a new address = back up on the old one, restore on the new one.

**Current version: v49.** The version lives on line 1 of `sw.js` as
`const CACHE = 'jot-vNN'`.

I also have other apps built the same way (COACH, Ledger). Same rules apply.

---

## Rules I want followed

1. **Never break what's already saved.** Any update has to work with the data
   already on my phone. No wiping, no resets.
2. **Test before giving me files.** Run `node tests/run.mjs` (it's in the zip) and
   add tests for anything new. Don't hand me a zip that hasn't passed.
3. **Bump the version** in `sw.js` every time, or my phone keeps the old one.
4. **Plain language.** Short answers, no jargon, dot-point summary at the end.
5. **Number any list** of options or fixes in one run, so I can reply "do 1, 3, 5".
6. **Show me before applying** big or visual changes (comparison picture), and a demo after.

---

## How Jot works now

**Home screen.** "What's on your mind?" box, then five big category buttons that
fill the screen (Shopping, To-do, Remember, Idea, Question), then **Up next**
(overdue first, then soonest due, topped up with newest to-dos).

- Type something and tap a button — it saves there. If that category has
  subcategories, it asks which one first.
- Box empty and tap a button — it opens that list.
- While typing, the buttons shrink so they stay above the keyboard.
- On small phones (iPhone SE) the buttons stay compact.

**Bottom bar.** Write (home), Lists (with a red count of overdue/due today),
Search. Hides while the keyboard is up.

**Lists screen.** Back button, big title with open count, category tabs,
subcategory filter, one-line add bar (category chips appear once you type).
Notes are grouped into one card per category, round tick circles in the
category's colour, coloured tags for subcategories and dates.

**Subcategories.** Up to six per category, set in Settings. **Required**: if a
category has subcategories, a new note must have one. Adding while filtered to a
subcategory (e.g. To-do > Errand) puts it there automatically.

**Categories in detail.**
- Shopping, To-do, Remember — tick boxes. Remember/To-do take dates.
- Ideas — no ticking; marked **Applied** instead, filed into a log.
- Questions — each has an Answer box; answering files it into a searchable **Library**.

**Dates in plain English.** "passport friday", "mot 12 dec", "bins every monday",
"call mum tomorrow 6pm".

**Every pop-up page has a Back button** (Settings, Edit, Guide, Locked, Export),
and Back from Guide/Export returns to Settings. Drag-down still works too.

**Settings.** Numbers row (open, due today, overdue, done), sounds and haptics
switches, reminders, categories as one row each (tap to open and edit), export,
backup.

**Backup.** "Back up to Files" opens the iPhone share sheet → Save to Files →
same folder → Replace. Always called `jot-backup.json`, so there's only ever one
copy. Only counts as backed up if I actually save it. Warning on home goes amber
after 7 days and red after 14 (or never). Sunday prompt still asks once a week.
Restore reads the same file.

**Sounds** (all made by the app itself, no audio files): add = sticky note,
tick = marimba, untick = small eraser rub, delete = eraser, open/close page =
page flip, idea applied / question answered = sparkle, error = soft "no",
taps = soft tick. Switchable in Settings.

**Send to Claude.** In Ideas, pick a subcategory (e.g. COACH) and tap
"Send N COACH ideas to Claude". It copies every not-yet-applied idea in that
subcategory only, as a numbered ready-to-paste message (with extra notes), then
marks just those as Applied, with Undo. If copying fails, nothing is marked and
the Export page opens instead. An idea tagged in two subcategories counts as
applied in both once sent.

**Your own categories.** Settings → "+ Add a category": name, icon, and either
"Tick off, can have dates" or "Simple tick list". Up to 5 of my own (10 total).
They get their own home button, list page, tab and subcategories, ride along in
backups, and deleting one moves its notes to To-do. Stored in `prefs.customTypes`.

**Locked section.** 4-digit code, everything scrambled (names and categories too),
locks when I leave Jot. Has its own settings (gear button): Face ID on/off,
change code, its own categories + subcategories (subcategory required if the
category has them), erase. Face ID uses a passkey saved on the phone (shows in
the Passwords app as "Jot") and needs iOS 18+; changing the code switches Face ID
off. "Forgot your code?" erases the locked section only, after saying exactly
how many items would go.
Secrets always show in full (no dots). It opens on the categories as folder
tiles with a count; tap one to see every entry. Inside a category it shows
either cards side by side or big codes one per row — switch in locked settings
("Inside a category, show"). Tap a card or code to copy it; pencil to edit.

**Notifications — not running since the move to GitHub.** GitHub Pages can't run
the helper, so Settings shows "Not available here" and points to Calendar. The code
is all still in the app; it switches back on by itself if a helper answers at
`api/push/` on the same address (e.g. a free Cloudflare Worker — not built yet;
the old Netlify helper is in the v33 zip). How it worked: Settings → Notifications (open Jot from the home-screen icon,
tap Allow). Every note with a date and "Remind me" set buzzes the phone at that
time, even with Jot closed; tapping it opens the note. The helper checks every
minute and only ever gets a note id + time, never the words — the phone keeps
the words in a small store (`jot-rem`) that `sw.js` reads when the buzz arrives.
The edit page shows "Jot will buzz you Mon 16 Nov, 18:00". "Send a test
notification" in Settings. Calendar hand-off is still there as "Also add to
Calendar".

**Hours (the "Tally" idea, built into Jot — there is no separate Tally app).** Bottom bar → Hours. Add jobs (name, Employed or
Self-employed, hourly rate, usual start/finish/break, what the work is called,
employer name, optional staff no. and send-to email). **Hours is a full screen (v38)** like Lists: Back button at the top, bottom menu
stays on top with Hours lit, no drag-down, no dimmed backdrop. Write/Lists/Search
in the menu leave Hours; Back returns to where you were. **Notes and work are
separate (v37):** home is notes only, with the big category buttons. The Hours
button in the bottom bar gets an amber dot while a job with usual hours has
nothing logged today. The Week tab opens with **Today**: a one-tap **Log it** for
each job's usual shift (Undo). Log hours page for
anything else (day, start, finish, break, live hours + pay; past-midnight shifts
count). Hours page (v36) has four tabs: **Week** (total hours +
pay, a bar chart of the week coloured by job — tap a day to log it — and one row
per job with a **Send** button), **To send** (each job's unsent shifts + Make
timesheet/invoice; the tab shows a count), **Sent** (history), **Jobs** (jobs,
Add a job, Your details). Opens on Week every time; Back from a job returns to Jobs.
- Employed → **Timesheet** (TS-0001…): date, start, finish, break, hours, total
  hours. Never the rate. Per-job switches: Show £ amounts (pay per day + total pay
  before tax), Show payment details (bank). Both off by default.
- Self-employed → full **Invoice** (INV-0001…): from/to addresses, rate, amounts,
  total due, due in 14 days, payment details.
- Sheets are snapshots; sent shifts are locked; deleting a sheet returns its
  shifts and reuses the number if it was the last one.
- Hours show as decimals only when every line is exact (quarter hours etc.),
  otherwise h:mm, so lines always add up to the totals.
- **Copy for email** puts a formatted version (inline styles, tables) and a plain
  version on the clipboard; **Email it** opens Mail with the plain version;
  **Save as PDF** uses the print sheet. Jobs/shifts/sheets ride in backups.

**Other bits.** Swipe right
to tick/apply, left to delete with undo. Photos, search, pin, export to text for
pasting into Claude.

---

## How we work

Claude edits the file with small Python scripts that check for exact matches, so
a failed edit is loud. Then it syntax-checks, runs `tests/run.mjs` (suites:
basics, look, sounds, fit, categories, locked, claude, sweep, notify, hours, moved, backup;
`notify` skips itself when the helper files aren't in the folder), bumps the version and zips
it (tests folder included, never `node_modules` or `.netlify`).

---

## Things that caught us out — don't reintroduce

- `toISOString()` shifts the day in British Summer Time. Use the local date helpers.
- Every write to storage goes through the guarded helper (`lsSet`).
- Don't list storage keys with `Object.keys()` — it made backups empty once.
- The app stays open for days, so anything worked out once at startup goes stale.
  There's a day-watcher for that.
- A new `if` once stole an `else` and made answered questions vanish.
- Hiding the confirmation bar by sliding it down failed above the keyboard — it fades.
- Pop-up pages must not reach up under the camera island.
- Pop-up messages (toasts) must sit above the bottom bar, not on it.
- iPhone expects every buzz to show a notification — `sw.js` always shows
  something, even "Jot reminder" for a note that's gone.
- Never send note text to the helper; ids and times only.
- Work on home once squeezed the category buttons and cluttered it. Since v37 work
  lives only in Hours (dot on the Hours button) — don't put it back on home.
- A week-strip number once read 7.3 for 7h 15m — show hours exactly (7.25).
- Face ID (the locked section's passkey) only works on the web address it was set
  up on. Jot now remembers the address and, after a move, switches Face ID off with
  a note saying to turn it on again. The `moved` test checks this from a sub-folder
  address like GitHub's `/jot/`.
- Keep every path relative (`sw.js`, `api/push/`) — GitHub serves Jot from a sub-folder.
- Settings must not crash if a file is missing (404) — the test server now returns 404s.
- "Open" means the same everywhere (isOpen): applied ideas and answered
  questions are not open. Settings once counted them and disagreed with the lists.
- Changing a note's category in the edit page must drop subcategories from the
  old category, and needs a subcategory if the new category has them.
- The tests run on `http://localhost` — the locked section's scrambling only works
  on a secure address, so a test on any other address silently skips it.
- Big home buttons once pushed Up next under the bottom bar on an iPhone mini —
  the `fit` tests now check SE, mini, 13/14 and Pro Max.

---

## Sync with Muse — v35 (19 Nov 2026)

Jot can now sync notes with Muse. **Off by default** — Bailey switches it on
in Settings → Sync with Muse. Full design + Muse's instructions:
`_source/SYNC.md`. Short version:
- Notes sync to ONE file, `jot-sync.json`, in a **private** repo
  `baileywalsh-maker/jot-sync` (Bailey creates it — Muse's GitHub App cannot
  create repos). The public jot repo never holds notes, backups or tokens.
- The phone uses a fine-grained token Bailey pastes in Settings. It lives
  only on the phone, never in a backup, never in code.
- Only notes, subcategories, tags and "buy again" sync. Locked notes, hours,
  jobs and invoices never sync.
- Merge is three-way by note id against the last good sync; a note changed
  on both sides keeps the newer copy and Settings says so.
- Muse adds/deletes notes by editing `jot-sync.json` in the private repo
  (see SYNC.md for the exact steps). The phone pulls it in on open and
  pushes changes ~8s after an edit, or on Sync now.
- Tests: `node tests/run.mjs sync` (27 checks, fake GitHub). Full suite:
  206 passed.

## Still open

**Jot** — Ledger and Coach sync next, only after Jot sync is proved on
Bailey's phone. Same pattern, separate private repos.

## v39 (23 Nov 2026) — sweep: useful + behind-the-scenes
- **Work days per job** (`job.days`, JS day numbers; missing/null = every day). The Hours dot
  only shows on work days; Hours > Today dims a job on its day off ("Not a work day").
- **Swipe to snooze**: on a dated, not-done note, a short left swipe (84–190px) moves it a day on
  (late/today → tomorrow; future → +1 day), with Undo. A long swipe still deletes.
- **Shopping amounts + aisles**: "eggs x2" / "3x chicken" show a small ×N (display only — the saved
  text never changes). The Shopping tab groups into aisles (`AISLES` keyword list) unless Shopping has
  its own subcategories.
- **Number on the Jot icon** (Settings → Phone reminders): late + due today via `setAppBadge`; asks
  for notification permission once.
- **Daily off-phone copy**: with Sync with Muse on, once a day `jot-copy.json` (same shape as
  jot-backup.json, minus the locked section and any `bank`/payment keys, never the token) goes to the
  private jot-sync repo. One way only. If nothing is locked, it counts as a backup for the warning.
- **Reminders helper → Cloudflare Worker** (`_source/push-worker/`). `.github/workflows/push-helper.yml`
  deploys it once the repo has a `CLOUDFLARE_API_TOKEN` secret: makes the KV store, deploys, makes
  VAPID keys once (as Worker secrets), then commits `push.json` (helper address) and
  `push-status.txt` (ok / waiting / failed: reason). Jot reads `push.json` (only *.workers.dev
  accepted); sw.js never caches it. Helper stores ids + times only. Tests: `helper` suite.

## v40 (23 Nov 2026) — the look sweep (all approved from mocks)
- **Morning page** (`#morning`, `maybeMorning`): first open each day from 4am, if anything is late,
  due today, or a job works today. Tap a note to open it, a job to open Hours. Settings → Look → Morning page.
- **Sunday review** (`#review`, `maybeReview`): first open on/after Sunday, once a week (`prefs.revSeen`).
  Replaces the old Sunday backup prompt. Stats: ticked off (uses new `note.doneAt`), ideas applied, hours.
  Tidy-ups: clear ticked shopping, move late notes, send unsent shifts, back up. Also "Open Sunday review now".
- **Tidier lists**: one line per note, date/tag on the right; "ago" and repeat words hidden (CSS under `.lists`).
- **Shop done** card when every shopping item is ticked; Clear list with Undo (`clearShop`).
- **Light mode**: Settings → Look → Dark / Light / Match phone (`prefs.theme`, `applyTheme`, `:root[data-theme=light]`).
- **Smooth moves**: category button grows into its list and back (View Transitions, `morph`; plain switch where unsupported).
- Tests set `morning:false, review:false` by default; the `look` suite turns them on.
- v41: fixed a shake after the grow animation — the Lists slide-in / home fade replayed when `body.vt` was removed at the end. `vt` now stays on until the next ordinary page change (`plainNav`).
- v42: **pull down on home to refresh** (`pullToRefresh`, `refreshNow`). Checks `sw.js?check=…` for a newer
  `CACHE`; newer → "Updating Jot…" screen, sync first, then reload (page is network-first, so reload = update).
  Same → sync with Muse + recheck reminders + toast. `JOT_VERSION` in index.html must match sw.js line 1
  (the `refresh` test fails otherwise) — **bump both** every build. Blocked while typing, in Lists, or with a page open.

- v43: **adding inside a list fixed.** Lists with subcategories (To-do) used to refuse silently unless a
  subcategory chip was already lit; now the add bar asks "Which one? Tap to add" and one tap saves there
  (`asking`). The Add button never greys out, and both boxes (`cap`, `hcap`) watch for text that
  talk-to-text drops in without an input event (`capCheck`/`hcapCheck`). Tests: `listadd` suite.
- v44: tidy-up — the "Adds to …" label hides while the add bar asks which subcategory.
- v45: **edit or delete logged hours on any day.** Tapping a day on the Week chart opens that day (`openDay`, `renderDay`, view `day`)
  listing every shift with its job and sent status. Tap one to change/delete it (Undo on delete); Save/Delete/Back return to the day
  (`logDone`, `logFromDay`). A day with nothing logged still goes straight to logging. Sent shifts stay locked. Tests in `hours`.

## v46 (3 Dec 2026) — the upgrade (Bailey: "add all of them", clean / professional / creative)
1. **Shift checklist** (`shift.checks` [{t,done}], `paintChecks`, `draftChecks`): add/tick/remove tasks; ticks save live on a saved shift.
   Jot remembers each job's tasks (`job.checks`, from the last saved list) and pre-fills new shifts, unticked.
2. **Clock in / out** (`prefs.clock` {job, at}, `clockIn`, `clockOut`, `clockHTML`): play button on each Today row, live hero card with
   a ticking timer, green pulsing dot on the Hours button. Clock out logs a real shift (break 0) with Edit in the toast. Cancel = nothing logged.
3. **Month card** (`monthHTML`): month so far (hours + £ before tax), vs last month at the same date, bar with a marker line.
   Hours totals count up when Hours opens (`countUp`, `hoursAnim`).
4. **Shift note** (`shift.note`). "On the timesheet" card has two switches, both off by default: Ticked tasks (`showChecks`) and
   Note (`showNote`). Sheet rows carry `tasks` / `note` → a small line under the shift (email + plain text).
5. **Press and hold a note** (`openQuick`, `#qa`): preview + Date chips (Today / Tomorrow / Next week / No date), Move to (asks the
   subcategory if needed), Pin, Edit, Reorder this list, Delete. Undo on date and move. Also right-click on desktop.
6. **Drag to reorder** (`note.ord`, `startReorder`, `attachGrip`, `gripEnd` on window): handles appear, bar above the dock with Done.
   `sortNotes`: pinned first, then `ord` (unplaced notes on top), then dates, then newest.
7. **Home greeting**: "Good evening, Bailey" (`paintGreet`, name from Hours › Your details), date line shows due/late counts,
   soft glow behind home that follows the time of day (`body[data-part]`). Box placeholder is now "What's on your mind?".
8. **Polish**: icon on empty lists (`emptyState` → `emptyText`), count-up numbers, wrapped chips.
9. **Accent colour** (`prefs.accent`, `ACCENTS`, `applyAccent`): Settings › Look. Sand (default) / Sage / Sky / Rose / Amber / Lilac;
   overrides `--cream`, with a deeper shade in light mode. The home-screen icon itself can't change (iPhone limit).
Tests: `upgrade` suite (28) + checklist/notes checks in `hours`. Full run: 335 passed.
- v47 (11 Dec): **Due today page.** The red banner in Lists used to just jump to "All lists" (felt like nothing happened). Now it opens
  `dueView` (`openDue`/`closeDue`, `dueNotes`, `dueHTML`, `body.dueview` hides tabs/add bar/banner/foot): progress card ("1 of 5 done"),
  Late, Today and Done today across every list; "All clear for today" when everything's ticked. Back returns to the list you came from;
  any tab or the Lists button leaves it. The due/late counts on home's date line open it too. Tests: `due` suite.
- v48 (11 Dec): **typing fixes.** The Add button used to sit at the end of the scrolling chip row and got pushed off-screen
  by subcategory chips — now a round ↑ button (`#add.send`) fixed at the right of the box, shown whenever there's text.
  Keyboard stays up: with text in `cap`/`hcap`, taps on `#types`, `#kindbar`, `#add`, `#typegrid` chips preventDefault on
  pointer/mousedown (`KEEP_KB`) and refocus the box in the same tap. So you can add several in a row. Tests: `keyboard` suite.
- v49 (12 Dec): **Sync, not "Sync with Muse".** Bailey uses Muse less than planned, so sync is presented as general syncing
  (Settings › Sync, cloud icon goes green when working). The card lists what's covered: Notes (live, both ways), Hours/jobs/
  timesheets (copy saved after every change — `copyHash`, `copySoon` from `saveHours`, `prefs.lastCopyAt`), and what stays on
  the phone (locked section, bank details, token). No "Muse" anywhere on screen. Same private repo and file format.
