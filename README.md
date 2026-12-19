# Shiftlog

Shiftlog is an offline timesheet app for iOS and Android built with Expo SDK 58, React Native, and TypeScript. Enter a shift to see its paid duration, then submit it to update your saved history and current-week total.

## Run on your phone

Use Node.js 24.3 or later in the Node 24 release line and an Expo Go build that supports SDK 58.

```sh
npm ci
npm start
```

Connect your computer and phone to the same Wi-Fi network and scan the terminal QR code. On a physical iPhone, sign in to Expo CLI and Expo Go with the same Expo account. [Expo device setup](https://docs.expo.dev/get-started/start-developing/)

## How it works

- Pick a local work date and start and end times, enter an unpaid break in whole minutes, and add a note if needed. Use `0` for no break. A shift must end after it starts on the same day, and the break must be shorter than the shift.
- The weekly total includes shifts dated Monday through Sunday in the device’s local calendar. History shows all submitted shifts, newest work date first.
- AsyncStorage keeps entries on the device. An entry appears in history only after storage confirms the write. If a write fails, the form keeps your inputs so you can retry.
- The MVP covers entry and history on one device. Accounts, sync, week navigation, editing, and deleting are outside its scope.

## Code map

| Path | Responsibility |
| --- | --- |
| [App.tsx](App.tsx) | Loads entries, commits writes, and assembles the screen. |
| [src/components](src/components) | Renders the form, native pickers, weekly summary, and history rows. |
| [src/domain/timesheet.ts](src/domain/timesheet.ts) | Validates drafts, calculates paid minutes, and aggregates a local calendar week. |
| [src/storage/entries.ts](src/storage/entries.ts) | Reads and writes the versioned AsyncStorage key and rejects malformed stored data. |

## Tests

```sh
npm test
npx tsc --noEmit
npm run lint
```

The 41 automated tests cover the calculation rules, week boundaries, and storage serialization and errors using an in-memory adapter. Metro bundle export has passed for iOS and Android. Native picker behavior, keyboard and screen-reader usability, rapid taps, and persistence across an app restart still need a device check.

For a quick device check, submit a shift for this week from `09:00` to `17:30` with a `30`-minute break. Confirm the preview and submitted row both show `8h`. Force-close and reopen the app to check that the entry and the weekly total persist. Then try a reversed time range and a blank break to check the field errors.
