# School ERP App

Mobile app for **students and parents** of schools that use School ERP. Built with React Native and Expo
(SDK 58, Expo Router). It has no backend or database of its own: it talks to the same Laravel API that runs the
School ERP website, so anything done on the website shows in the app at once, and the other way round.

School staff (owner, principal, teachers, office) use the website; a staff login on the app is told to do so.

## Features

**Sign-in**
- School code checked live while typing (school name, logo, green tick and address when it is right)
- Login ID / mobile and password, temporary-password change, clear messages for blocked or locked accounts
- English / Hindi everywhere (अ/A button), remembered on the phone

**Student**
- Dashboard: homework due, attendance %, latest result, today's schedule, "Closed" chip on Sundays and holidays
- Homework: tick done, teacher's remark, upload / change / remove the PDF a teacher asks for (up to 1 MB)
- Results: list of published exams → report card → download, share or print as PDF
- Timetable: day tabs, the current period highlighted, closed days
- Profile: details with edit, change password, log out

**Parent**
- One login for all children; choose a child after sign-in and switch any time
- Dashboard: today's attendance, fees due with Pay now, homework, latest notice, latest result
- Attendance: month calendar and sending a reason for an absence to the class teacher
- Fees: instalments with status, pay by UPI (one or all children), receipts as PDF
- Results and homework of the child; profile with edit, child's name, add the other parent

**Both**
- Announcements (personal and class/school, unread counts, attachments)
- Ask the school: questions to the office with replies, by topic and child

## Getting started

Requirements: Node.js 20+, the School ERP API running (see the `api/` folder of the main School ERP project),
and the **Expo Go** app on a phone (or an Android emulator).

```bash
npm install
cp .env.example .env      # then set EXPO_PUBLIC_API_URL
npx expo start --lan --go # for Expo Go
npx expo start --lan      # for the development build (see Push notifications)
```

Scan the QR code with Expo Go (or the development build). The phone and the computer must be on the same Wi-Fi.
Everything except push notifications works in Expo Go.

### Pointing the app at the API

`EXPO_PUBLIC_API_URL` in `.env` is the only setting:

| Where the app runs | Value |
|---|---|
| Phone on the same Wi-Fi | `http://<your PC's Wi-Fi IP>:8002/api/v1` (find it with `ipconfig`) |
| Android emulator | `http://10.0.2.2:8002/api/v1` |
| Release build | `https://<your domain>/api/v1` (https is required) |

Run the API so the phone can reach it: `php artisan serve --host=0.0.0.0 --port=8002`.
Check from the phone's browser: `http://<IP>:8002/api/v1/health` should show `{"ok":true}`.
If the computer's Wi-Fi IP changes, update `.env` and restart Expo with `npx expo start --lan -c`.

## Push notifications

The server sends a notification when the school sends a notice or homework, when a personal notice is posted
(fee received, results), when the school replies to a question, and when a child is marked absent (to the parents).
Personal ones only say that something new is waiting; the details are read in the app. Tapping a notification opens
its page (and, for a parent, switches to that child).

How it works: after sign-in the app asks for permission, gets the phone's Expo push token and registers it with the
API (`POST /me/devices`); at log out it removes it (`DELETE /me/devices`). The API sends through Expo's push service,
which passes the notification to Google (FCM) or Apple (APNs). Code: `src/push.ts`, `src/hooks/usePushSetup.ts`.

Push does not work in Expo Go on Android. One-time setup for a development build:

1. Create an Expo account and run `npm i -g eas-cli`, `eas login`, then `eas init` in this folder (adds the project id).
2. Firebase console: create a project, add an Android app with package `com.schoolerp.app`, download
   `google-services.json` into this folder (it is git-ignored and picked up by `app.config.js`).
3. Firebase → Project settings → Service accounts → generate a private key, then `eas credentials` → Android →
   Google Service Account → upload it for FCM V1. Keep that key file private.
4. `eas build --profile development --platform android`, install the APK on the phone, then `npx expo start --lan`.
5. On the API server set `PUSH_DRIVER=expo` (the default `log` only writes notifications to the log) and keep the
   queue running (the scheduler's `queue:work`).

iPhone needs an Apple Developer account; `eas credentials` then sets up the push key.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Start the Expo dev server |
| `npm run android` | Open on an Android emulator / device |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

## Project structure

```
src/
  app/                 screens (Expo Router: file = route)
    (student)/         student tabs: dashboard, homework, results, timetable, profile
    (parent)/          parent tabs: dashboard, attendance, fees, results, homework, profile
    signin.tsx         school code + login
    notices.tsx        announcements (student and parent)
    queries.tsx …      ask the school
    result/[id].tsx    report card
    pay/[id].tsx       online fee payment
    receipt/[id].tsx   fee receipt
  api/                 API client, file upload/download, response types
  auth/                sign-in state and which portal to open
  parent/              the parent's current child
  components/          shared UI (top bar, cards, buttons, popups, language menu)
  hooks/               data loading (React Query)
  pdf.ts, reportCardPdf.ts, receiptPdf.ts   PDF making, saving, sharing, printing
  i18n.tsx             English / Hindi
```

## Security

- **Encrypted channel** (`src/api/secure.ts`, server: `AppChannel` + `EncryptedChannel` middleware). It runs on top
  of HTTPS and also protects plain-http local testing:
  - Before the first request, the app and the API agree a key (P-256 ECDH + HKDF-SHA256). The API signs its half
    with its signing key, and the app checks it with `EXPO_PUBLIC_API_SIGNING_KEY`, so a fake server cannot step in.
    The AES key itself never travels.
  - Every request seals the login token, the time, a one-time nonce, the method and the path with AES-256-GCM
    (`X-Enc-Auth`). JSON bodies are sealed too, and JSON answers come back sealed. The token is never in a plain header.
  - The API refuses a request that was changed, sent twice, sent to another URL or is more than 5 minutes old.
  - The secure session ends at log out. The app makes a new one by itself when the server asks.
  - Files (PDF upload and download) carry the sealed login; the file itself relies on HTTPS.
- Every request goes through `src/api/client.ts`, which adds the school code and seals the rest.
  All permission checks happen on the server; the app cannot skip them.
- The login token is kept in the phone's secure store (Android Keystore / iOS Keychain), never in plain storage,
  and is deleted on the server at log out.
- The app's data cache is cleared at sign-in and sign-out, so the next person on the same phone sees nothing old.
- Release builds refuse to start unless the API address is `https`. Plain `http` is only for local development.
- The app holds no secrets: `.env` contains only the API address and the API's public signing key. Do not put
  private keys or passwords in it,
  because everything in `EXPO_PUBLIC_*` is built into the app.
- Do not commit `.env`, signing keys or keystores (already in `.gitignore`).

## Notes

- Homework PDF upload and PDF saving are written to work inside Expo Go (they copy files into the app's own folder first).
