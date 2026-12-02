# Lab Equipment Borrowing — React Native (Expo) for Web + Phone

This is the Flutter app rebuilt in React Native. One code base runs in the browser AND on phones.

## What you need installed (one time)
1. Node.js LTS (https://nodejs.org)
2. VS Code (you already have it)
3. On your phone: the **Expo Go** app (to test on a real phone)

## Step 1 — Create the project shell
Open a terminal and run:

    npx create-expo-app@latest labapp --template blank
    cd labapp
    npx expo install react-native-web react-dom @expo/metro-runtime
    npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill

## Step 2 — Copy my files in
Copy these from the zip INTO the `labapp` folder (say yes to replace):
- `App.js`
- the whole `src` folder
- `schema.sql`, `seed_equipment.sql`, `.env.example`
(Do NOT replace package.json or app.json.)

## Step 3 — Add Supabase keys
1. Duplicate `.env.example` and rename the copy to `.env`
2. Supabase dashboard → Project Settings → API → copy **Project URL** and the **anon public** key
3. Paste them in `.env`. Never use the `service_role` key. Never put .env on GitHub (add `.env` to .gitignore).

## Step 4 — Make the database match (your friend's ERD)
The code now follows `SENTINA_ERD.png`. Tables it expects (all lowercase in Supabase):
`labs, users, equipment, borrow_records, waitlist_entries, audit_logs, notifications`
Ask your friend to confirm these 4 things:
1. **Table names** in Supabase → Table Editor are exactly those. (If not, change the `TABLES` list at the top of `src/lib/db.js`.)
2. **Passwords / PINs in the `users` table:** stored as plain text, or hashed? (The app compares plain text. If hashed, tell me.)
3. **Security (RLS) policies:** the app uses the anon key and logs in through the `users` table, so the anon role must be allowed to read/insert/update these tables.
4. The `labs` table has the 3 rows named exactly `Medical Lab`, `Computer Lab`, `Culinary Lab`.
For a safe practice copy: make a NEW Supabase project, run `schema.sql` in the SQL Editor, then `seed_equipment.sql`, and put THAT project's URL/key in `.env`.
(No need to turn "Confirm email" off anymore — we don't use Supabase Auth.)

## Step 5 — Run it
    npx expo start --web      # opens in the browser
    npx expo start            # then scan the QR code with Expo Go on your phone (same Wi-Fi)

## Equipment pictures
Copy the Flutter project's `assets/images` folder into this project's `assets/images`, then open
`src/lib/images.js` and remove the `// ` at the start of each line.

## Where things are
- `src/lib/db.js` — table names + how the tables are joined together
- `src/lib/actions.js` — borrow / return / approve logic (ported from Dart)
- `src/lib/rules.js` — limits (3 per item, 8 total), overdue logic, etc.
- `src/screens/*` and `src/components/*` — the screens (same names as the Flutter ones)

## Not ported yet (needs a 2nd round)
- The multi-step *payment waiver* flow (student → professor → lab tech). Simplified to "Payment received → close".
- Settings dialog, member directory, manual availability/condition override in the dashboard.
- Equipment pictures until you copy them.
- I could not run this code here (no internet). Expect to fix a few small errors on first run; paste the red error text to me.
