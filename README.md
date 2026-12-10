# PROJECT ASCEND

PROJECT ASCEND is a React/Vite fitness RPG web app with a shared TypeScript game core.

## Repository layout

- `apps/web` — React/Vite web app, including camera-based quests.
- `packages/core` — quest and card data, XP/level rules, and pose/hand detectors with integration tests.
- `supabase/migrations` — database schema and policies.

## Local development

Requirements: Node.js 20+ and npm. From the repository root:

```powershell
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build:web
```

Without `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, the app runs in a clearly labeled local demo mode. Camera processing runs in the browser; camera frames and landmarks are not uploaded.

## Verification status

Detector integration tests cover alignment with complete squat and push-up sequences, plus rejection of an upright person for the plank check. Supabase migrations have not been applied to a live project. The account deletion Edge Function is implemented but not deployed. Profile synchronization and event prize redemption UI remain unfinished.

Client rep counts are unverified and enter pending review; an administrator must approve them before server rewards are granted. Keep service-role credentials on trusted server infrastructure only.

## Deploy the web app to Vercel

The root `vercel.json` builds the Vite app and publishes `apps/web/dist`. Import the repository in Vercel and set **Root Directory** to `.` (the repository root). The configured install, build, and output commands are read from `vercel.json`; its SPA rewrite supports direct page loads.

For demo mode, deploy without environment variables. To enable Supabase Auth, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project's Environment Variables, then redeploy. Use only the public anon/publishable key; never add a service-role key. Add the Vercel deployment URL to Supabase Auth's allowed redirect URLs. Camera permission requires the deployed HTTPS site.
