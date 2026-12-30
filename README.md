
# shiftAM

shiftAM is an offline timesheet app for iOS and Android built with Expo SDK 58, React Native, and TypeScript. Log a shift, see your paid time after breaks, and track your weekly hours.

<img src="screenshots/Screen1.png" alt="shiftAM in light mode, showing the weekly summary and a shift selected on the 24-hour dial" width="320">

[Watch the one-minute app demo](https://github.com/user-attachments/assets/95cda556-2009-499f-bc1a-036e6826e800)

## Run on your phone

Use Node.js 24.3 or later in the Node 24 release line and an Expo Go build that supports SDK 58.

```sh
npm ci
npm start
```

Connect your computer and phone to the same Wi-Fi network and scan the terminal QR code. On a physical iPhone, sign in to Expo CLI and Expo Go with the same Expo account. [Expo device setup](https://docs.expo.dev/get-started/start-developing/)

## How it works

- Pick a local work date. Drag the **S** and **E** handles on the 24-hour dial to set start and end times, or use the native time pickers for exact entry. The dial follows your finger and snaps to five-minute increments when released.
- Enter an unpaid break in whole minutes and add an optional note. Use `0` for no break. A shift starts and ends on the same day, and the break must be shorter than the shift.
- The weekly total includes shifts dated Monday through Sunday in the device’s local calendar. History shows all submitted shifts, newest work date first.
- AsyncStorage keeps entries on the device, including entries from earlier versions. An entry appears after storage confirms the write. If a write fails, your inputs stay in the form.
- Light and dark themes follow your device’s appearance setting.

## Code map

| Path | Responsibility |
| --- | --- |
| [App.tsx](App.tsx) | Loads entries, commits writes, and assembles the screen. |
| [src/components](src/components) | Renders the form, shift dial, native pickers, weekly summary, and history rows. |
| [src/domain/timesheet.ts](src/domain/timesheet.ts) | Validates drafts, calculates paid minutes, and aggregates a local calendar week. |
| [src/domain/shiftDial.ts](src/domain/shiftDial.ts) | Maps circular gestures to valid same-day times. |
| [src/storage/entries.ts](src/storage/entries.ts) | Reads current and earlier histories, validates stored data, and writes the current versioned key. |
| [src/theme.tsx](src/theme.tsx) | Defines both palettes and applies the system appearance. |

## Tests

```sh
npm test
npm run lint
npx tsc --noEmit
```

The automated tests cover duration calculation, week boundaries, the dial’s snapping and time limits, and storage compatibility and recovery.

For a quick device check, switch between the system’s light and dark appearances. Drag both dial handles and confirm that the page stays in place while you drag and scrolls again when you release. Submit a shift for this week from `09:00` to `17:30` with a `30`-minute break. Confirm that the preview and saved row show `8h`, then reopen the app to check that the entry and weekly total persist.
