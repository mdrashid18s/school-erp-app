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
npx expo start --lan
```

Scan the QR code with Expo Go. The phone and the computer must be on the same Wi-Fi.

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

- Every request goes through `src/api/client.ts`, which adds the school code and the login token.
  All permission checks happen on the server; the app cannot skip them.
- The login token is kept in the phone's secure store (Android Keystore / iOS Keychain), never in plain storage,
  and is deleted on the server at log out.
- The app's data cache is cleared at sign-in and sign-out, so the next person on the same phone sees nothing old.
- Release builds refuse to start unless the API address is `https`. Plain `http` is only for local development.
- The app holds no secrets: `.env` contains only the API address. Do not put keys or passwords in it,
  because everything in `EXPO_PUBLIC_*` is built into the app.
- Do not commit `.env`, signing keys or keystores (already in `.gitignore`).

## Notes

- Push notifications are not added yet; new announcements show when the app is opened.
- Homework PDF upload and PDF saving are written to work inside Expo Go (they copy files into the app's own folder first).
