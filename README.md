# My Reminders

A dark, minimal reminder app for Android and iOS. You note something down with a date and time, and your phone notifies you at that time. If you don't mark it done, it keeps reminding you every day until you do.

## Features

- **Reminders**: add a title, an optional note, and a date and time. There are quick picks too: *In 1 hour*, *Tonight 9 PM*, *Tomorrow 9 AM*, *In a week*.
- **On-time notifications**: these are local notifications scheduled on the phone, so they work offline and need no server.
- **Daily nagging**: anything you haven't marked done repeats every day at the same time until you mark it done.
- **Notification buttons**: each notification has **✓ Mark done** and **Snooze 1 hr** buttons.
- **Birthdays**: enter a name and a date. If you add the birth year, the app shows their age. It reminds you every year on the day at a time you choose. If you don't mark it *wished*, it keeps reminding you daily. Once you mark it wished, it moves on to next year automatically.
- **History**: completed reminders and wished birthdays are kept as a record. You can restore or delete entries.
- **Undo**: after any done or delete action, a toast with an Undo button appears.
- **Look and feel**: near-black background, champagne-gold accents, serif headings and haptic feedback.

## Run it on your phone

You need [Node.js](https://nodejs.org) (LTS) on a computer.

```bash
git clone https://github.com/abhijeetkapse23/my_reminders
cd my_reminders
npm install
npx expo install --fix      # aligns package versions with your Expo SDK
```

### Option A: try it right away with Expo Go
1. Install **Expo Go** from the Play Store or App Store.
2. Run `npx expo start` and scan the QR code with your phone (on Android, scan it from inside Expo Go).

Local notifications work in Expo Go, which makes it a good way to try the app. For daily use, install the real app (Option B).

### Option B: install it as a real app (Android APK)
```bash
npm install -g eas-cli
eas login                    # free Expo account
eas build -p android --profile preview
```
When the build finishes you get a download link. Open it on your phone and install the APK.

(For iOS use `eas build -p ios`. This needs an Apple Developer account.)

## Make notifications reliable (Android)

Many Android phones stop background alarms to save battery, especially Xiaomi/Redmi, Realme, Oppo, Vivo, OnePlus and Samsung. After installing:

1. Allow notifications when the app asks.
2. Go to **Settings → Apps → My Reminders → Battery** and choose **Unrestricted** / **No restrictions**.
3. On Xiaomi/Realme/Oppo/Vivo, also turn on **Autostart** for the app.
4. If you see **Alarms & reminders**, allow it.

Tap the bell icon at the top-right of the app to send a test notification.

## How the reminders work

- When you save a reminder, the app schedules a notification at that time. It also schedules a few daily follow-ups ahead of time, so you still get nagged on days you don't open the app.
- Each time the app opens, it rebuilds the schedule. Anything overdue switches to a repeating **daily** notification at its original time, and it keeps repeating until you mark it done.
- Everything is stored on the device (AsyncStorage). Nothing leaves your phone.

## Project layout

```
App.js                      main screen, state, actions, notification-tap handling
src/notifications.js        channel, action buttons, scheduling logic
src/dates.js                date helpers (birthday math, labels, Feb-29 handling)
src/storage.js              on-device persistence
src/theme.js                colors & typography
src/components/             cards, editor sheet, small UI pieces
scripts/make-icons.mjs      regenerates the app icons
```
