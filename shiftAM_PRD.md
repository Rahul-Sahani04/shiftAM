# shiftAM — Product Requirements Document & Coding Agent Brief

## 1. Product overview
shiftAM is a mobile-first, offline timesheet app for a single staff member. Its purpose is to make recording work hours quick, understandable and reliable. This is a two-hour assessment, not a production payroll system. Stop at 120 minutes, including review and submission preparation; report the actual time and unfinished work honestly.

## 2. Technical choices
- React Native, Expo, TypeScript, blank TypeScript template; use the Expo SDK compatible with installed Expo Go.
- React Native StyleSheet, safe areas, Pressable, TextInput and native date/time pickers.
- AsyncStorage for local persistence. No backend, accounts, network, analytics or secrets.
- React useState/useEffect or a small custom hook. No global state library.
- Pure TypeScript business logic; Jest/jest-expo if setup is quick. Do not sacrifice device verification for test infrastructure.
- Optional Lucide icons only if installation is straightforward.
- One scrolling screen with a weekly summary, entry form and submitted entries, ordered newest shift date first. No router required.

## 3. User stories and scope (P0)
- As a staff member, I can pick a work date, start time, end time, enter unpaid break minutes and an optional note.
- I see the calculated paid duration immediately when inputs are valid.
- I see specific errors beside invalid inputs and cannot submit invalid entries.
- On submission, my entry is durably saved and shown with date, worked duration and status “Submitted”.
- I see the total worked duration for the current local Monday–Sunday week.
- I see all previously submitted entries after closing and reopening the app.

### P1 only after P0 is tested
- Previous/next week view (preferred optional feature).
- Delete with confirmation; editing is lowest priority. If added, recalculate, persist and verify after reopen.
- No other stretch features.

## 4. UX and visual direction
A calm, clean productivity app, not a payroll dashboard. Use a warm off-white background (#F6F7F4), white surfaces (#FFFFFF), deep evergreen primary (#176B50), dark text (#172B24), muted text (#687770), light borders (#E4E8E4), red field-level errors and accessible contrast. Use system font, 16–20 px horizontal padding, moderate radii (12–16), clear hierarchy, 44pt minimum touch targets and appropriate accessibility labels.

Screen structure:
1. Title “Timesheet”.
2. Weekly summary card: “This week”, local date range, total such as “15h 30m” and entry count.
3. “New entry”: date, start/end, break (minutes), optional note.
4. Paid total preview and primary “Submit timesheet” button. On valid submission, show confirmation, reset form and keep date reasonable (today); do not clear data on write failure.
5. “Submitted entries”: rows with date, time range, worked duration, Submitted badge. Show an empty state if necessary. Notes can be visible if present.
Use KeyboardAvoidingView where necessary, keyboard dismissal behavior, a scrollable layout, safe-area insets and accessible inputs. Prefer native controls rather than fake web-looking inputs. Avoid decorative illustrations, gradients, animation, and unnecessary icons.

Example screen:
```
Timesheet
┌────────────────────────────────┐
│ This week      Dec 14 – Dec 20 │
│ 15h 30m              2 entries │
└────────────────────────────────┘
New entry
Date        [ Sat, 19 Dec      ▾ ]
Start time  [ 09:00 ]  End [17:30]
Unpaid break (min) [30         ]
Note (optional)    [           ]
Worked time                   8h
[        Submit timesheet       ]

Submitted entries
Dec 19     09:00–17:30        8h
Submitted
Dec 18     09:00–17:00     7h 30m
Submitted
```

## 5. Data model
```ts
type TimesheetDraft = {
  date: string;       // local date YYYY-MM-DD
  startTime: string;  // 24-hour HH:mm
  endTime: string;    // 24-hour HH:mm
  breakMinutes: string; // form text, validated before conversion
  note: string;
};

type TimesheetEntry = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  note?: string;
  workedMinutes: number;
  status: 'Submitted';
  createdAt: string;  // UTC ISO timestamp only for creation metadata
};
```
Use a versioned storage key such as `shiftam:entries:v1`. Treat persisted entries as source of truth. Save the complete next array with setItem; only update the displayed committed entries after successful persistence. Show loading until initial read is complete; disable submission while loading/saving to avoid overlapping writes. If reading fails, surface a retryable error rather than replacing data with an empty array. Explicitly handle malformed JSON. Do not silently wipe existing data.

## 6. Business rules & acceptance criteria
- Date is a valid local calendar date; start and end are required and valid 24-hour times. Today's date and break 0 can be defaults; start/end must be selected or visibly defaulted, never assumed behind the scenes.
- Strictly end > start. Overnight and zero-length shifts unsupported by design.
- Break is required as a nonnegative whole number; zero allowed; don't treat a blank field as 0 or parse partial strings such as 12abc.
- Break must be less than elapsed shift length; paid duration must be positive (explicit assumption).
- Note optional; trim whitespace.
- Convert each HH:mm to minutes since local midnight. Paid minutes = end - start - break. Keep integers internally; format for display as hours/minutes (e.g. 7h 30m).
- Current week is Monday to Sunday, based on the chosen shift date and device's local calendar, not submission timestamp. Construct dates from local year/month/day components. Do not use toISOString().slice(0,10) or parse a YYYY-MM-DD with new Date(string) for local date grouping. Use calendar day arithmetic (setDate), not fixed millisecond weeks, to tolerate DST.
- Weekly total is computed by filtering to inclusive local week boundaries and summing workedMinutes; previous weeks' entries must not affect it. Entry list displays stored history; summary clearly labels current week. P1 week navigation may filter matching entries when selected.
- Save succeeds once per submit; prevent duplicate tap during pending write. Repeated intentional entries on the same date allowed.
- User can relaunch Expo Go/the app and find the entries. Persistence is device-local only.
- On errors, show meaningful field messages and preserve inputs. On storage failure, do not claim Submitted, do not clear form, and allow retry.

## 7. Suggested file structure
```
App.tsx
src/
  components/
    TimesheetForm.tsx
    EntryList.tsx
    WeekSummary.tsx
  domain/
    timesheet.ts
    timesheet.test.ts
  storage/
    entries.ts
  hooks/
    useTimesheets.ts
  types.ts
  theme.ts
README.md
AI_NOTE.md
```
Keep the structure smaller if helpful. Responsibilities: App orchestrates; form handles inputs; domain is pure validation/calculation/date helpers; storage serializes; hook coordinates async state; list and summary render. Avoid duplicated totals in React state, unnecessary memoization, giant components, generics and custom frameworks.

## 8. Test matrix
| Case | Input | Expected |
|---|---|---|
| Normal | 09:00–17:30, break 30 | 8h |
| Partial hour | 09:00–17:00, break 30 | 7h 30m |
| No break | 09:00–10:15, break 0 | 1h 15m |
| Reverse | 17:00–09:00 | End time error |
| Equal | 09:00–09:00 | End time error |
| Missing | No start/end or empty break | Required error |
| Negative/fraction/text | -1, 1.5, 12abc | Break error |
| Excess | 09:00–10:00, break 60 or 61 | Break error |
| Invalid date/time | Invalid date, 24:00, 09:60 | Validation rejects |
| Same week sum | 480 + 450 minutes | 15h 30m |
| Boundary | Sunday then Monday | Different weeks |
| Old shift | Previous-week date submitted today | Excluded from current week |
| Persistence | Submit; terminate/reopen | Entry and total retained |
| Repeated taps | Tap Submit rapidly while pending | Only one write |
| Failed storage | Simulated rejection | Error; no phantom entry or form reset |
| UI | Small phone and open keyboard | Form and submit reachable |
Manual device cases are essential; automated pure-function tests are useful for the first eleven. Do not claim any test passed unless actually run.

## 9. Timebox
| Time | Work | Exit gate |
|---|---|---|
| 00–10 | Start timer, scaffold, skills, Expo Go smoke test | App launches |
| 10–30 | Domain logic and tests; storage | Calculation/validation verified |
| 30–65 | Form, week card, list, hydration & submission | End-to-end path works |
| 65–85 | Device manual test matrix, restart, fixes | All P0 verified |
| 85–95 | UI polish and one small optional enhancement only if safe | No regressions |
| 95–110 | README, AI note, git push, collaborator invite | Repository ready |
| 110–120 | Screen record and final checks, stop | Submission ready |
Track actual time; if behind schedule, cut P1 and polish. Do NOT invent an AI mistake, test result, completion claim or duration.

## 10. Skills
Install selectively from skills.sh (review installed skill content; do not blindly expand scope):
```bash
npx skills add https://github.com/expo/skills --skill building-native-ui
npx skills add https://github.com/vercel-labs/agent-skills --skill vercel-react-native-skills
npx skills add https://github.com/obra/superpowers --skill verification-before-completion
# Optional: use only for the pure business logic before implementing it
npx skills add https://github.com/obra/superpowers --skill test-driven-development
```
- https://skills.sh/expo/skills/building-native-ui — Expo UI layout and platform conventions.
- https://skills.sh/vercel-labs/agent-skills/vercel-react-native-skills — React Native patterns.
- https://skills.sh/obra/superpowers/verification-before-completion — verify before claiming success.
- https://skills.sh/obra/superpowers/test-driven-development — optional test-first domain logic.
- https://docs.expo.dev/versions/latest/sdk/async-storage/
- https://docs.expo.dev/versions/latest/sdk/date-time-picker/

## 11. Coding agent prompts (use in stages)
### Prompt 1 — MVP
Read shiftAM_PRD.md and relevant installed skills. Build only the P0 assessment in React Native Expo TypeScript with simple native controls and AsyncStorage. Firstly inspect the project and propose a brief implementation plan. Then implement and test pure duration, validation and local week logic, followed by the smallest working form/list/weekly-summary screen. Keep the code readable enough to explain live. No backend, router, state library, design system or extra features. Use compatible Expo packages and preserve storage data on read/write failure. Run available type checks and tests, report actual results, app launch steps, any issues and files changed. Do not claim device testing you have not performed. Stop after P0 so I can test on my phone.

### Prompt 2 — review
Act as a picky reviewer, not a feature builder. Inspect the implementation against this PRD. Specifically check invalid/equal/reversed times, blank break vs zero, integer break validation, break >= elapsed, local calendar week boundaries and timezone, async hydration, repeated taps, write failure, and restart persistence. List concrete bugs with file/line references and minimal fixes, then apply only confirmed fixes. Run fresh type checks and unit tests. Give me a short manual phone checklist. Avoid refactoring unrelated code.

### Prompt 3 — finish
I have checked the app on my phone. Use only my actual test findings and the repository state to update README.md with installation, running, features, architecture/assumptions, tests and omissions. Do not invent test results or AI mistakes. Do not add optional features unless explicitly requested. Provide a short script for a <=2-minute recording and a template for the AI note. Run final checks and report what remains unverified. Stop within my remaining time.

## 12. Submission checklist
- Public or accessible GitHub repository, clean commits and no secrets.
- README: install/run, what works, what was deliberately omitted, assumptions, testing instructions, tested platform if known.
- Invite JeetDas5 in repository Settings > Collaborators/Manage access; verify invite was sent. Do not claim accepted unless observed.
- Screen recording <=2 min, on real phone or simulator (not just web).
- AI note <=200 words: actual tools, 2–3 prompts actually used, one actual AI mistake and how you identified and fixed it. Write after reviewing, not before.
- Record actual elapsed work time (include planning/setup if part of assessment).
- Send repository link, recording link/file, AI note and real time spent. Stop at two hours.

## 13. Recording outline (~85–105 seconds)
0:00–0:10 Open shiftAM, show initial week and list.
0:10–0:30 Submit a shift 09:00–17:30, break 30; show 8h and status.
0:30–0:48 Add another 09:00–17:00 with break 30; show 15h 30m if same week.
0:48–1:03 Demonstrate reversed times and invalid break validation.
1:03–1:22 Terminate and reopen the app; show saved entries and total.
1:22–1:35 Briefly show optional week view only if implemented, or state that MVP focuses on reliable offline submission.
Use same-week dates. Avoid exposing personal info, editor credentials, or notifications.

## 14. Interview prep
Be able to explain: why integer minutes instead of decimal hours; why local calendar dates are separate from UTC creation timestamp; how week filtering works; why derived values are not stored in UI state; how AsyncStorage hydration and saving operate; how duplicate taps and storage errors are handled; how a small change (Sunday week start, note limit, edit/delete) would affect the code and tests.
