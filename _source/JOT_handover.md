# Jot: handover (short)

Current state and rules only. **Full version history is in `_source/HISTORY.md`.** Open it
only when you need the detail of an old change (grep for the version or function name).
It also has the "Things that caught us out" list: skim that before touching storage,
dates, the keyboard, the locked section or Face ID.

Current version: **v52** (`sw.js` line 1 and `JOT_VERSION` in index.html: bump both).

## What Jot is
My quick-capture notes app plus work hours and timesheets. Personal use only. One
`index.html` + `sw.js` + manifest + icons, no build step. Data in the phone's storage.
Live at https://baileywalsh-maker.github.io/jot/. Setup and how to ship: see `CLAUDE.md`.

## Rules
1. Never break what's already saved.
2. Run `node tests/run.mjs` before pushing; add tests for anything new.
3. Bump the version in both places every build.
4. Plain, short answers. Number lists. Dot-point summary at the end.
5. Show big or visual changes first (on the "Jot designs" page), demo after.
6. Data/field/feature changes go in `_source/SYNC.md` in the same commit.
7. Update this file only when the current state changes; add full change notes to the
   top of `HISTORY.md`.

## How Jot works now
- **Two layouts, one file:** phone, and computer (`body.pc`, 1000px and wider): sidebar, wide home, board,
  note editor in a side panel that saves itself, Ctrl+K, shortcuts (`?` lists them).
- **Planner** (calendar, late/today/next two weeks) and **Log book** (your lines + what you ticked + shifts):
  icons at the top of home, or the sidebar.
- **Home:** greeting, "What's on your mind?" box, five big category buttons (Shopping,
  To-do, Remember, Idea, Question), Up next. Pull down to refresh/update. Morning page
  and Sunday review. Light/dark, accent colours.
- **Lists:** tabs, subcategories (required if a category has them), one-line add bar with a
  round send button, press-and-hold quick actions, drag to reorder, Due today page,
  shopping aisles and amounts, swipe right to tick, short left swipe to snooze, long to delete.
- **Ideas** are marked Applied; **Questions** get answers into a Library. "Send to Claude"
  copies unapplied ideas for one subcategory.
- **Locked section:** 4-digit code, scrambled, Face ID passkey (per web address).
- **Hours:** full screen (Week, To send, Sent, Jobs). Clock in/out, shift checklists and notes,
  work days per job, month card, choose shifts, fill usual shifts, Paid/Waiting, Your year + spreadsheet. Employed jobs → timesheet (no rate); self-employed → invoice.
- **Sync:** live, both ways, between phone, computer and Muse through the private repo `jot-sync`: `jot-sync.json`
  (notes) and `jot-work.json` (jobs, shifts, sheets, log book). Settings › Sync › "Copy key for another device" links
  another one. Locked section, bank details and the key stay on each device. Format: `_source/SYNC.md`.
- **Reminders:** notifications via a Cloudflare worker (`_source/push-worker/`), deployed by the
  "Reminder helper" workflow; on screen it's "the reminder service". Each note also has Add to Calendar.
  The old Reminders-app Shortcut route was removed in v50. The jot repo also deploys COACH's trainer worker ("COACH trainer helper").

## Open
- Nothing outstanding.
