# PROJECT ASCEND

Mobile-first fitness RPG interface for the First Light event. The repository includes a working local demo and a Supabase foundation. The local demo is intentionally labeled: simulated quest counts and locally drawn cards are not verified exercise or production rewards.

## Implementation plan

1. Create the Vite, React, and TypeScript foundation with responsive styling.
2. Implement the player journey and local demo data.
3. Add Supabase Auth and database security foundations.
4. Run production build and type checks; document what still needs real services and devices.

## Project tree

```text
src/
  domain.ts                 Quest, progression, rarity, card, and reward data
  lib/                       Supabase client and local demo persistence
  ui/App.tsx                 Player, quest, collection, rewards, and admin preview
  ui/AuthGate.tsx            Supabase email/password, signup, and recovery screens
  ui/styles.css              Responsive visual system
supabase/migrations/         Initial schema, RLS, RPC, and development seeds
```

## What works now

- Responsive player overview, quest catalogue, collection archive, leaderboard, reward catalogue, profile, and admin preview.
- Local demo progress persisted in the browser; reset is available on the profile page.
- Level progression and ranks follow the configured XP curve. The first 20 original card records and stated rarity weights are included.
- Safe quest descriptions and accessible exercise alternatives are presented before starting.
- Browser camera permission is requested only after a camera quest is selected. If granted, video is shown in the quest overlay and its tracks are stopped when the overlay closes. Video is not uploaded or persisted.
- MediaPipe Pose Landmarker runs locally using a pinned package, locally served WASM files, and a versioned Lite model. A separate local Hand Landmarker detects open-palm and closed-fist positions for the hand mobility quest.
- Demo quest counts, card draws, rewards, and redemption previews are explicitly marked as simulated.
- Supabase email/password signup, login, logout, and password reset screen when credentials are configured.
- Initial Supabase schema, RLS policies, first-admin bootstrap instructions, and atomic inventory reservation RPC.

## Known limitations

- The simulated counter remains available as a clearly labeled fallback. Squat, push-up, plank, and bicep-curl counts plus open/closed hand-gesture counts use local heuristics and are camera-assisted; they have not been validated across physical devices or participants and are not server-verified exercise proof.
- When Supabase credentials are configured, Auth works but the game UI remains local preview data. Quest attempts, XP/coin grants, card draws, leaderboard, redemption UI, and admin operations have not been connected to production queries/functions. The UI displays this limitation.
- No Edge Function currently validates movement summaries or grants rewards. Browser pose results cannot be independently verified without sending camera data, so camera-assisted results must not be described as foolproof verification.
- The SQL migration seeds example event content. It does not seed real users. No physical device testing or camera detector validation has been performed.
- The demo alias is fixed to “Nova Hunter”; this preview is not a multi-account local database.

## Requirements

- Node.js 20 or newer and npm.
- Supabase project only for Auth/database setup. Without credentials, the local demo starts immediately.
- Camera quest inference requires a browser camera permission and a secure context. The committed pose model is ~5.8 MB and the hand model is ~7.8 MB; MediaPipe WASM is copied from the pinned npm package before dev/build.

## Local development

```powershell
npm install
npm run dev
```

Open the localhost URL printed by Vite. Camera APIs are allowed on localhost and secure HTTPS origins. Camera permission is optional in demo mode.

The bundled Pose Landmarker model is `public/models/pose_landmarker_lite.task`; the Hand Landmarker model is `public/models/hand_landmarker.task`. Both are version-pinned MediaPipe Lite/float16 model assets. The app serves them locally and copies the pinned `@mediapipe/tasks-vision` 1.3.0 WASM runtime into `public/vision/wasm` before development and production builds. Runtime model/WASM requests do not use a floating CDN URL. See [Pose Landmarker web documentation](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web) and [Hand Landmarker web documentation](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker).

Run project checks:

```powershell
npm test
npm run typecheck
npm run lint
npm run build
npm audit
```

`npm run build` produces `dist/`; `npm run preview` serves that build locally.

### Verification

- `npm test` — 6 tests passed across 2 files.
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run build` — passed.
- `npm audit` previously reported 0 vulnerabilities for this lockfile. The final rerun could not reach `registry.npmjs.org` because network access was unavailable.
- Physical-device browser and camera validation has not been performed. Detector tests use synthetic landmark sequences.

## Supabase setup

1. Create a Supabase project and copy its project URL and publishable/anon key into a local `.env` file using `.env.example` as a guide. Keep service-role keys out of the browser and repository.
2. Configure Auth email/password and the allowed redirect URLs in the Supabase dashboard. For password recovery, allow the local and deployed app origins.
3. Apply `supabase/migrations/202612100001_initial.sql` using the Supabase CLI or SQL editor. The migration creates tables, constraints, starter quest/card/reward content, RLS policies, the `claim_reward` inventory transaction, and an Auth profile trigger.
4. Restart Vite after changing environment variables. Signup and sign-in use Supabase Auth. The game interface will continue to identify itself as local preview until its data services are implemented.

### First administrator bootstrap

After creating the organizer's account, obtain the user's UUID from **Authentication → Users** in the Supabase dashboard. In the SQL editor, grant the role:

```sql
insert into public.user_roles(user_id, role)
values ('REPLACE-WITH-AUTH-USER-UUID', 'admin')
on conflict (user_id) do update set role = 'admin', granted_at = now();
```

Use the SQL editor or a trusted server-side process. Never grant roles from the browser or public signup metadata. The current admin console is only a local preview; production admin writes need authenticated server endpoints and audit logging.

## Data and privacy

- The local preview stores only its demo game state in `localStorage` under `ascend-demo-v1`.
- Camera access is user initiated, optional, and uses `audio: false`. MediaPipe processes frames locally in memory. The app does not record, upload, or persist camera frames or hand/body landmark histories. Landmarks and drawing buffers are cleared when the quest flow closes or ends.
- The migration stores profiles and game business records, but has no media, frame, audio, face, or landmark columns.
- Account deletion and retention workflows must be implemented before operating a public event.

## Deployment

1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting provider's build environment if enabling Supabase Auth.
2. Run `npm ci` then `npm run build` and publish the `dist/` directory from a static host with HTTPS and SPA fallback to `index.html`.
3. Set the hosted origin in Supabase Auth redirect configuration.
4. Do not advertise camera verification, persistent game services, prize reservations, or admin controls as production features until the missing services and device checks above are implemented.

## Security note

The migration restricts direct writes to the profile fields intended for users and uses an atomic `claim_reward` function for inventory reservation. The XP/coin ledgers and reward issue path still need trusted server functions, idempotency enforcement, rate limits, attempt expiry validation, and integration tests before production use. The browser cannot prove physical activity to the backend without storing/transmitting prohibited media; that anti-cheat limitation is fundamental to the privacy design.
