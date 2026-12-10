# PROJECT ASCEND — Complete Fresh-Build Master Prompt for Codex

> **Purpose:** Build PROJECT ASCEND from an empty project directory into a polished, working, mobile-first fitness RPG web application. This is a complete greenfield project specification. Do not assume an existing repository, codebase, database, design system, Supabase project, or implementation.
>
> **Product tagline:** *Turn Fitness Into a Game. Turn Effort Into Rewards.*
>
> **Core loop:** Accept a physical quest → align the camera using an automatic checklist → complete the exercise while the browser performs live pose detection → receive XP and coins → open a collectible-card chest → build a collection → unlock real-world rewards.

---

# 0. INSTRUCTIONS TO CODEX: START FROM ZERO

Act as a senior full-stack engineer, product designer, computer-vision engineer, security architect, database engineer, QA engineer, and technical writer.

Build the complete application described in this document from scratch.

## Mandatory greenfield instructions

1. Begin by checking the current working directory. Treat it as a fresh project unless it clearly contains files that the user explicitly wants to preserve.
2. Do not assume there is an existing repository, package file, frontend, backend, database, authentication setup, or design system.
3. Create the project structure, install dependencies, configure tooling, and create all required application files.
4. Do not stop after generating a plan, wireframe, static prototype, or architecture document. Implement the application.
5. Do not fabricate successful integrations. If Supabase credentials are not available, build the integration and provide a clearly labeled local development mode so the UI and non-production flows can be tested. Never represent mock authentication or mock rewards as production functionality.
6. Create `.env.example` with variable names and safe placeholders only. Never ask the user to paste secrets into source code or commit credentials.
7. Use pinned, compatible dependency versions. Avoid unpinned `latest` CDN assets for MediaPipe models or WASM files. Document where model assets are obtained and how they are versioned.
8. After each implementation phase, run the relevant checks, fix errors, and continue.
9. Keep the application runnable throughout development. Prefer small, testable implementation steps over one enormous unverified code generation.
10. When a requirement cannot be delivered safely or reliably in the available environment, explain the limitation and provide the safest working alternative. Do not label a placeholder as complete.

## First deliverables

Before coding, produce a short implementation plan and project tree. Then immediately scaffold and implement the application. The plan must not replace implementation.

At the end, provide:

- Complete source code.
- Database migrations and seed data.
- Supabase setup instructions.
- `.env.example`.
- Local development and production build instructions.
- Admin bootstrap instructions.
- Test results and known limitations.
- Deployment guide.
- A concise list of what is genuinely working versus what remains optional.

---

# 1. PRODUCT VISION AND IDENTITY

## 1.1 What PROJECT ASCEND is

PROJECT ASCEND is a real-world fitness RPG. Participants are represented as players or “Hunters”. They complete physical fitness quests, earn experience points, increase their level and rank, collect digital cards of different rarities, compete on leaderboards, and redeem eligible collection milestones for limited real-world prizes.

The experience is inspired by the progression, quest notifications, ranks, and reward excitement of fantasy RPGs. Create an original identity. Do not copy protected characters, names, logos, storylines, card artwork, music, or other copyrighted assets from Solo Leveling or another franchise.

The application should feel like entering a premium futuristic game system, not opening a conventional gym attendance tracker.

## 1.2 Product principles

- Physical effort is the primary way to progress.
- The game should motivate beginners as well as experienced participants.
- Rewards should be exciting, but not depend entirely on luck.
- Players must understand what a quest requires and what it rewards before starting.
- Live camera processing must happen locally in the browser.
- No camera recordings, screenshots, audio, raw camera frames, or pose histories may be uploaded or persisted.
- Essential account and gameplay information must be stored securely so accounts, progress, cards, rankings, and redemptions persist.
- The interface must work well on ordinary smartphones, not only high-end computers.
- Accessibility, physical safety, fairness, privacy, and reliability take priority over flashy animations.

## 1.3 Primary users

**Player:** Registers, manages their account, completes quests, receives rewards, collects cards, and views progress.

**Administrator / Game Master:** Manages the event, quests, participants, cards, reward rules, verification exceptions, redemptions, and event analytics.

**Future event organizer:** The architecture should support more than one event or season, even if the initial MVP is configured for one event.

---

# 2. SCOPE AND BUILD PRIORITIES

Build a complete end-to-end MVP first. Do not spread effort across unfinished advanced features.

## 2.1 Must work in the MVP

1. User registration, login, logout, and account recovery.
2. Player profile and persistent progression.
3. Player dashboard.
4. Quest catalogue and quest details.
5. Camera permission and privacy explanation.
6. Exercise-specific automatic camera alignment checklist.
7. Local MediaPipe pose detection.
8. Live repetition or hold-duration tracking for supported exercises.
9. Quest completion and failure handling.
10. Server-side validation of eligibility and one-time reward issuance.
11. XP, levels, ranks, and coins.
12. Server-generated collectible card draws.
13. Card collection and collection-point calculations.
14. Leaderboard.
15. Reward catalogue and controlled redemption.
16. Admin dashboard and quest moderation.
17. Database security, Row Level Security, audit records, and tests.
18. Responsive mobile and desktop interface.

## 2.2 Optional after the core loop works

- AI-generated quest descriptions or safe quest recommendations.
- Team or guild challenges.
- Boss battles and group goals.
- Advanced pose-based feedback.
- QR-based prize collection.
- PWA installation and offline shell.
- Sound effects and richer chest animation.
- Additional exercises.

Never make an external AI API a dependency for core gameplay or camera detection. MediaPipe pose detection is the computer-vision component; a language model is not needed to count repetitions.

---

# 3. TECHNICAL ARCHITECTURE

Use a simple, maintainable architecture appropriate for a one-night hackathon prototype that can later be expanded.

## 3.1 Recommended stack

### Frontend

- React
- TypeScript with strict mode
- Vite
- Tailwind CSS
- shadcn/ui where useful, without forcing every component into a library
- Lucide icons
- Framer Motion for selected transitions and reward animations
- React Router or an equivalent typed routing solution
- Zod for runtime validation of forms and API payloads

### Computer vision

- `@mediapipe/tasks-vision`
- MediaPipe Pose Landmarker
- Browser `navigator.mediaDevices.getUserMedia()` for camera access
- Canvas for overlays and temporary image processing
- `requestAnimationFrame` or a controlled frame loop for video inference

### Backend and data

- Supabase Auth
- Supabase PostgreSQL
- Supabase Row Level Security (RLS)
- Supabase Edge Functions for sensitive game operations
- Supabase Realtime for leaderboard or event updates where useful
- Supabase Storage only for approved static application assets such as card artwork. Never use it for camera media.

### Testing and quality

- Vitest for unit tests
- React Testing Library for component tests
- Playwright for key browser flows where practical
- ESLint and Prettier
- TypeScript type checking

## 3.2 Architecture principles

- Keep UI components separate from game rules and pose-detection logic.
- Put exercise logic in independently testable modules.
- Put reward issuance, XP transactions, coin transactions, and redemption logic on the server/database side.
- Never trust the browser to set its own XP, card rarity, coin balance, role, or redemption status.
- Use database constraints and transactions to enforce one-time rewards and inventory correctness.
- Use RLS on every exposed application table.
- Never expose a Supabase service-role key in client code.
- Keep camera frames and landmark arrays in transient runtime memory only.
- Avoid third-party analytics and error logging that could capture camera frames, canvases, or pose data.

## 3.3 High-level flow

```text
Player Browser
  ├── React application and PWA shell
  ├── Supabase Auth session
  ├── Camera preview (temporary, local only)
  ├── MediaPipe Pose Landmarker (local inference)
  ├── Exercise-specific alignment checklist
  ├── Exercise repetition / hold state machine
  └── Quest result summary (no image or pose history)
          │
          ▼
Supabase Edge Functions / secure database functions
  ├── Authenticate user
  ├── Validate quest and session eligibility
  ├── Enforce attempt and reward idempotency
  ├── Grant XP and coins transactionally
  ├── Generate card rarity using secure server randomness
  ├── Add card to collection
  └── Process redemption and inventory atomically
          │
          ▼
Supabase PostgreSQL
  ├── Auth-linked profiles
  ├── Quests and quest attempts
  ├── XP and coin ledgers
  ├── Cards and card ownership
  ├── Reward draw records
  ├── Reward catalogue and redemptions
  ├── Leaderboard data
  └── Admin audit trail
```

---

# 4. IDENTITY, AUTHENTICATION, AND ACCOUNT MANAGEMENT

Account and game data are required and must persist. The privacy requirement in this project applies specifically to camera/video-related data: that data must never be retained. Do not interpret the requirement as deleting essential user accounts, game progress, cards, or redemption records.

## 4.1 Authentication requirements

Implement Supabase Auth with:

- Email and password registration.
- Email and password login.
- Logout.
- Password reset / recovery.
- Session persistence and refresh.
- Clear authentication errors.
- Optional email verification, configurable for the event.
- Optional username selection during onboarding.

Never store plaintext passwords in application tables. Password handling must be delegated to Supabase Auth.

Do not create a custom password table or roll your own password hashing/authentication.

## 4.2 Player profile

Create a profile associated with the authenticated Supabase user ID. Store only fields needed by the product, for example:

- `id` (same UUID as the authenticated user)
- `username` (unique public alias)
- `display_name` (user-chosen display name)
- `avatar_key` (select from predefined avatars; no photo upload required)
- `created_at`
- `updated_at`
- optional profile preferences such as sound, reduced motion, and leaderboard visibility

Email remains in the Supabase Auth system and must not be exposed in public leaderboard queries or other players' profile responses.

Do not request or store phone number, home address, precise location, date of birth, government ID, contacts, or social profiles unless a genuinely necessary event requirement is later approved. Do not use a camera image as a profile photo.

## 4.3 Identity and role separation

Roles:

- `player`
- `admin`

Public signup must always create a player. Users must never be able to make themselves administrators by changing profile JSON, request payloads, or database fields.

Admin roles must be granted using a secure server-side or Supabase dashboard/SQL bootstrap process. Keep an explicit README procedure for creating the first admin. Do not hardcode a production admin password.

Use server-side role checks for all privileged operations. UI route guards are only a usability layer and are not security controls.

## 4.4 Account recovery and deletion

- Provide a password reset flow.
- Provide an account settings screen.
- Provide an account deletion request flow or clearly documented administrator-assisted deletion process.
- When an account is deleted, define what happens to public leaderboard history and redemption records. Prefer deletion or irreversible anonymization, subject to event accounting requirements.
- Do not delete accounts merely to satisfy the camera privacy requirement.

---

# 5. DATA PRIVACY AND CAMERA-DATA ZERO-RETENTION POLICY

This is a mandatory, testable product requirement.

## 5.1 Data that must never be stored or transmitted

The application must never upload, persist, or log:

- Live camera video or video recordings.
- Camera screenshots or still images.
- Raw camera frames.
- Face images or face embeddings.
- Audio or microphone recordings.
- Full pose landmark coordinate arrays.
- Timestamped landmark histories or movement traces.
- Body images, skeleton screenshots, or annotated camera frames.
- Any camera-derived media in Supabase Storage, database rows, analytics, crash reports, or external APIs.

Do not add a video upload field to quest submissions. Do not add a hidden recording capability. Do not collect camera data “for future model training”.

## 5.2 Local processing only

- Acquire camera access only after the player selects a camera-based quest and grants permission.
- Use MediaPipe locally in the browser.
- Process each frame in memory.
- Do not send frames to Supabase, a server, a model API, or a third-party processor.
- Do not store frames in IndexedDB, localStorage, Cache Storage, or browser databases.
- Do not persist pose results or landmark arrays.
- Do not include frames, canvas contents, or landmark values in logs or telemetry.
- On success, failure, cancel, route change, browser page hide, or component unmount, stop the camera and release all resources.

Cleanup must include:

- Stop every `MediaStreamTrack`.
- Set `video.srcObject = null`.
- Stop the animation/frame-processing loop.
- Close or dispose the MediaPipe landmarker if supported by the version in use.
- Clear temporary canvas contents.
- Drop references to transient frame and landmark arrays.
- Reset camera and session state.

## 5.3 Data that should be preserved

Store the business data needed for product functionality:

- Authenticated user identity in Supabase Auth.
- Player profile and username.
- Quest definitions and event configuration.
- Quest attempt ID and quest ID.
- Start and completion timestamps.
- Success/failure/cancelled status.
- Target repetitions or duration.
- Final valid repetition count or hold duration.
- Total attempt duration.
- Verification method and detector version.
- XP and coin ledger entries.
- Card draw result and card ownership.
- Collection points.
- Leaderboard aggregates.
- Reward inventory and redemption status.
- Admin audit events.

Do not preserve raw landmark histories or body images. Store only the minimum final result metadata needed to support progress, reward integrity, and troubleshooting.

## 5.4 Privacy messaging

Before camera permission is requested, show a short explanation:

> “Your camera is used only to detect exercise movement on this device. We do not record or upload video, images, audio, or body-tracking histories. Your quest result and game rewards are saved to your account.”

The camera screen must show a visible camera-active indicator and a clear Cancel button.

Do not claim that no data is stored at all. Explain accurately that account and gameplay data are retained while camera media and detailed pose data are not.

---

# 6. GAME WORLD, PROFILE, LEVELS, AND RANKS

## 6.1 Player dashboard identity

Present the player as a Hunter with:

- Username and avatar.
- Current rank.
- Current level.
- Current XP and XP needed for next level.
- Coin balance.
- Completed quest count.
- Current streak (if enabled).
- Card count.
- Total collection points.
- Progress toward next milestone.

## 6.2 Rank system

Use these initial ranks, configurable by admin:

| Rank | Level range |
|---|---:|
| E Rank | 1–4 |
| D Rank | 5–9 |
| C Rank | 10–14 |
| B Rank | 15–19 |
| A Rank | 20–24 |
| S Rank | 25+ |

Do not make ranks depend on a person's body type or absolute strength. Rank should reflect earned game progression.

## 6.3 XP progression

Initial configurable formula:

`XP required for next level = 100 + (current_level × 50)`

Implement level calculation in a shared domain module and validate the same rule server-side. Store an auditable XP transaction ledger. A cached profile total may be used for performance, but the ledger is the source of truth.

## 6.4 Coins

Award coins from approved quests according to server-controlled quest configuration. Coins may be used for non-essential cosmetics or event features if implemented. Do not sell randomized paid draws. Do not make coins necessary for physical safety or basic participation.

---

# 7. QUEST SYSTEM AND PHYSICAL SAFETY

## 7.1 Quest categories

- Strength
- Endurance
- Cardio
- Flexibility / Mobility
- Consistency
- Special Challenge
- Team Challenge (future)

## 7.2 Quest types

- Daily quest.
- Timed quest.
- Repetition target quest.
- Hold-duration quest.
- Special milestone quest.

Each quest must contain:

- ID and optional event ID.
- Title and clear description.
- Exercise type.
- Difficulty.
- Instructions and demo guidance.
- Target repetitions or hold time.
- Time limit, where applicable.
- XP and coin rewards.
- Card draw eligibility.
- Required camera profile and exercise detector configuration.
- Active dates and attempt limits.
- Beginner-friendly alternative where appropriate.
- Safety note and completion criteria.

## 7.3 Example quests

Use safe, configurable examples such as:

| Quest | Goal | Example time limit |
|---|---:|---:|
| First Steps | 10 squats | 60 seconds |
| Iron Arms | 10 push-ups or approved adapted alternative | 90 seconds |
| Core Trial | Hold a plank for 20 seconds | 45 seconds |
| Warrior Trial | 15 squats | 60 seconds |
| Endurance Trial | Hold a plank for 30 seconds | 60 seconds |

These are sample defaults, not medical prescriptions. Admins must be able to change targets and limits.

## 7.4 Safety requirements

- Give clear instructions before starting.
- Encourage warming up and stopping if pain, dizziness, or unusual discomfort occurs.
- Do not pressure users to continue through pain.
- Provide accessible alternatives and beginner quests.
- Do not rank users solely by speed or extreme repetition counts.
- Allow reasonable rest periods and cooldowns.
- Do not use AI-generated exercise advice as medical advice.
- Avoid requiring a participant to perform unsafe maximum-effort repetitions for a prize.

## 7.5 Quest lifecycle

Use a server-recognized state lifecycle:

`AVAILABLE → STARTED → COMPLETED_PENDING_VALIDATION → APPROVED / REJECTED / EXPIRED / CANCELLED`

For automated camera-assisted quests, the browser submits the final result summary to a server function. The server validates eligibility, session token, attempt window, target configuration, duration bounds, and idempotency. It cannot independently prove that a physical movement occurred if raw video is deliberately never transmitted. State this limitation honestly.

---

# 8. LIVE CAMERA QUEST MODE

This is the signature feature of PROJECT ASCEND.

The participant should not upload a video or wait for a human to review an ordinary quest. The browser guides the participant into position, performs live pose detection, counts eligible movements, and displays the result immediately.

## 8.1 Camera onboarding and permission

Before opening the camera:

1. Explain why the camera is needed.
2. Explain local-only processing and the zero-video-retention policy.
3. Ask for permission only when required.
4. Explain how to enable camera access if permission is denied.
5. Allow the user to cancel without penalty.

Use `getUserMedia()` with camera constraints suitable for mobile. Prefer the rear camera only when the user chooses it; default to a camera option that makes self-positioning easy. Allow front/rear camera switching where available.

The browser must run in a secure context (HTTPS, or localhost for development). Detect unsupported browsers and explain the requirement.

## 8.2 Pre-quest alignment screen

Do not merely tell the user to “check their position”. Build a real-time AI-guided camera alignment screen with an automatically updating checklist.

The alignment UI must include:

- Live camera preview.
- Exercise-specific body silhouette/target region.
- Pose skeleton overlay when landmarks are detected.
- Automatic checklist, not user-ticked boxes.
- A count of passed requirements (for example, 6/8 checks passed).
- Clear corrective instructions tied to the failed check.
- A “Start Quest” button disabled until required checks have passed consistently.
- A visible privacy indicator and Cancel button.

Checklist states:

- `WAITING`: not yet detected.
- `PASSED`: condition is sufficiently satisfied.
- `ACTION_REQUIRED`: user needs to reposition, improve lighting, or reveal a body part.

Use neutral grey, green, and amber/orange indicators, with text labels so that color is not the only signal.

Require stable successful alignment for a short configurable interval (for example, 1.5–2.5 seconds) before enabling Start. Avoid flickering by using smoothing, hysteresis, and a rolling confidence window.

## 8.3 General alignment checks

Implement checks that can be meaningfully inferred from the camera:

- Camera stream is active and video frames are available.
- A person is detected.
- Required landmarks are visible with adequate confidence.
- Required body parts are inside the camera frame with safety margins.
- Body bounding box fits within the exercise guide region.
- Lighting/brightness estimate is adequate, calculated transiently from the current frame and immediately discarded.
- The pose is sufficiently stable for calibration.
- Exercise-specific landmarks and starting posture are detected.

Do not pretend the system can perfectly infer all physical room conditions. If a condition cannot be reliably determined by the model, present it as a user instruction rather than a falsely automated AI check.

## 8.4 Exercise-specific alignment

### A. Push-ups

Recommended setup instructions:

- Place the phone on a stable surface, not in the user's hand.
- Use a side view of the participant.
- Position the camera around a useful low-to-hip height.
- Move far enough away that the full body remains inside the frame.
- Ensure adequate lighting and a background that does not obscure the body.
- Keep head, shoulder, elbow, wrist, hip, knee, and ankle regions visible as required by the chosen detector.

Automatic checklist examples:

- Person detected.
- Side-on or suitable side-profile pose heuristic satisfied.
- Shoulder landmark visible.
- Elbow landmark visible.
- Wrist landmark visible.
- Hip landmark visible.
- Ankle landmark visible.
- Body fits inside target frame with margins.
- Starting plank/top position detected.
- Landmark confidence stable.

Provide corrective prompts such as:

- “Move your phone farther back.”
- “Lower the camera closer to floor level.”
- “Turn sideways to the camera.”
- “Your feet are outside the frame.”
- “Your wrist is not clearly visible.”
- “Keep the camera on a stable surface.”

Use heuristics for view orientation, not claims of perfect 3D camera calibration.

### B. Squats

Recommended setup:

- Prefer side or a validated three-quarter angle.
- Keep hip, knee, ankle, and feet visible.
- Keep head and upper body within the frame when possible.
- Use a stable camera and sufficient room for the full movement.

Automatic checklist examples:

- Person detected.
- Hip landmarks visible.
- Knee landmarks visible.
- Ankle landmarks visible.
- Feet remain inside the frame.
- Sufficient lower-body visibility.
- Suitable side/three-quarter view heuristic.
- Stable starting standing position.

### C. Plank

Recommended setup:

- Use a side view.
- Keep shoulder, hip, and ankle visible.
- Keep the full body inside frame.
- Place the phone on a stable surface.

Automatic checklist examples:

- Person detected.
- Side profile sufficiently visible.
- Shoulder landmark visible.
- Hip landmark visible.
- Ankle landmark visible.
- Full body within frame.
- Starting plank alignment detected.
- Stable pose confidence for calibration.

## 8.5 Lighting and environment feedback

Use a lightweight, transient brightness estimate to give hints such as “The image looks too dark; move to a brighter area.” Do not store brightness samples or frames.

Do not fail a participant merely because the background is not visually attractive. Focus on the visibility and confidence of required landmarks.

## 8.6 Countdown and challenge start

When all mandatory alignment checks are green and stable:

1. Show “POSITION VERIFIED”.
2. Enable Start Quest.
3. On click, display 3 → 2 → 1 → START.
4. Begin the authoritative client display timer using a monotonic clock.
5. Start counting only after the exercise's starting position is detected.

The server must issue a one-time session identifier/token before the challenge starts. Bind the attempt to the authenticated user, quest, configuration version, start time, and expiry.

## 8.7 Live challenge interface

Display:

- Camera preview with pose skeleton overlay.
- Large repetition counter or hold timer.
- Quest target.
- Countdown/remaining time.
- Progress bar.
- Current tracking state.
- Short feedback prompts.
- Camera-active indicator.
- Cancel button.

Feedback examples:

- “Movement detected.”
- “Rep completed.”
- “Keep your full body in frame.”
- “Tracking lost. Adjust your position.”
- “Return to the starting position.”
- “Quest almost complete.”

Do not show misleading “perfect form” claims. Use phrases such as “movement pattern detected” or “position within configured range” where appropriate.

## 8.8 Tracking lost during a quest

- Do not count reps during low-confidence or missing-landmark periods.
- Use a short grace interval for transient occlusion.
- If tracking remains unavailable beyond a configured period, pause or invalidate the attempt with a clear explanation.
- Do not silently extend the allowed time to create an unfair advantage.
- For planks, only accumulate valid hold time while the required alignment conditions remain satisfied.
- Allow a safe cancellation path.

---

# 9. COMPUTER-VISION ENGINE AND EXERCISE DETECTION

## 9.1 MediaPipe setup

Use the official MediaPipe Tasks Vision JavaScript package and Pose Landmarker in video mode. Pin package and model asset versions. Prefer self-hosted static WASM/model assets under the application's public assets or another controlled static location to avoid runtime dependency on a floating CDN `latest` URL.

Official references:

- MediaPipe web setup: https://developers.google.com/edge/mediapipe/solutions/setup_web
- Pose Landmarker: https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker

## 9.2 Detector module architecture

Create a modular interface, for example:

```ts
interface ExerciseDetector {
  prepare(landmarks: PoseLandmark[]): AlignmentResult;
  update(landmarks: PoseLandmark[], timestampMs: number): ExerciseUpdate;
  reset(): void;
  dispose(): void;
}
```

Create separate detectors for:

- Push-ups.
- Squats.
- Planks.

Keep pose model integration separate from exercise-specific state machines so more exercises can be added without rewriting the camera system.

## 9.3 Push-up repetition state machine

Track suitable landmarks such as shoulder, elbow, wrist, hip, and ankle. Use normalized angles and movement-state transitions.

Example phases:

`READY_TOP → DESCENDING → BOTTOM_REACHED → ASCENDING → REP_COMPLETE`

Rules:

- Count only a complete downward-and-upward cycle.
- Require adequate landmark visibility and confidence.
- Use configurable thresholds, smoothing, and hysteresis.
- Add a minimum time between counted reps to prevent accidental duplicate counting.
- Reject incomplete movement cycles.
- Reset safely after tracking loss.
- Calibrate for variation in body proportions and camera placement.

## 9.4 Squat detector

Track hip, knee, and ankle landmarks. Use joint-angle estimates and hip movement to detect standing, descent, bottom range, and return to standing.

Example phases:

`STANDING → DESCENDING → BOTTOM_REACHED → ASCENDING → REP_COMPLETE`

Do not count a squat until a full movement cycle has occurred within the configured angle range. Keep thresholds configurable and test them on varied participants.

## 9.5 Plank detector

Track shoulder, hip, and ankle alignment. Accumulate hold time only while landmarks are sufficiently visible and the body alignment falls within configured tolerances.

Use a rolling window and short tolerance for natural movement. Do not penalize every small fluctuation, but do not count extended periods outside the configured posture window.

## 9.6 Accuracy and fairness

Pose estimation is approximate. Test with:

- Different body proportions.
- Different clothing colors and shapes.
- Different skin tones and lighting conditions.
- Different phones and webcams.
- Front, rear, and side camera variations.
- Different room sizes and backgrounds.
- Different camera heights and distances.

Do not claim the model is medically accurate or foolproof. Provide a clear fallback if a device cannot track the required exercise reliably.

---

# 10. DEVICE, BROWSER, AND ENVIRONMENT EFFICIENCY

The application must be designed for real event conditions: participants may use different phones, laptop webcams, browsers, lighting, networks, and room layouts.

## 10.1 Device support

Prioritize:

- Android phones using current Chrome.
- iPhones using current Safari.
- Desktop/laptop using current Chrome, Edge, Safari, or Firefox where MediaPipe and camera APIs are supported.

Feature-detect APIs before starting. Do not assume all browsers support identical camera constraints or GPU delegates.

## 10.2 Performance targets

Set practical targets and measure them on real devices:

- Target a stable 10–15 pose inferences per second on ordinary mid-range phones when possible.
- Keep the UI responsive while inference runs.
- Avoid processing the same video frame repeatedly.
- Avoid rendering React state updates for every camera frame.
- Use refs or a dedicated inference loop for high-frequency data.
- Run inference in a Web Worker only if the chosen MediaPipe setup supports it reliably; otherwise use a controlled main-thread loop and yield appropriately.
- Use an appropriate camera resolution; avoid unnecessarily high-resolution inference.
- Keep the skeleton overlay lightweight.
- Provide an adaptive performance mode that reduces inference resolution or frame frequency on slower devices.

These are engineering targets, not guarantees. Measure performance and display a helpful warning if tracking is too slow.

## 10.3 Camera placement guide

Offer short visual instructions before alignment:

- Place the phone on a stable surface.
- Do not hold the phone while exercising.
- Keep the camera lens unobstructed.
- Ensure the whole exercise-relevant body region fits in frame.
- Use bright, even lighting.
- Avoid a strong bright light directly behind the participant.
- Use a background that contrasts reasonably with clothing.
- Keep a safe distance for the full range of movement.

## 10.4 Network resilience

- Camera inference must not need continuous network access once the app and model assets are loaded.
- The quest session must still require a server-issued session and final backend result submission.
- Cache only application shell and approved static model assets, never camera frames.
- If the network fails during a session, clearly show the connection state.
- Never grant a reward based only on an unsubmitted local result.
- Preserve a temporary result summary in memory long enough to retry submission when safe, but do not persist camera data or detailed pose history.
- If a session expires before submission, show a clear outcome and route to admin support if the event requires it.

## 10.5 PWA

Make the app installable where supported. Provide an offline-capable shell for navigation and cached static assets. Do not imply that authentication, leaderboard, quest issuance, or reward redemption works offline unless it genuinely does.

---

# 11. XP, COINS, AND SERVER-SIDE GAME ECONOMY

## 11.1 Reward grant rules

A successful approved quest may grant:

- XP.
- Coins.
- One card draw, if the quest configuration allows it.

Rewards must be issued by a secure backend function or transaction. The frontend may display the result but cannot decide or write the reward.

## 11.2 Idempotency

- Each quest attempt has a unique ID.
- Each successful attempt may produce at most one XP grant, one coin grant, and one card draw according to configuration.
- Repeated requests, refreshes, retries, double clicks, or network replays must not duplicate rewards.
- Use unique constraints and transactional logic.
- Persist the reward result before showing the chest animation.

## 11.3 XP ledger

Create immutable XP transaction records with:

- User ID.
- Amount.
- Source type.
- Source quest/attempt ID.
- Created timestamp.
- Optional admin adjustment reference.

If corrections are necessary, create compensating transactions rather than silently editing history.

## 11.4 Coin ledger

Use an auditable coin transaction model. Prevent negative balances and duplicate credit/debit operations. Do not rely on a client-supplied balance.

---

# 12. COLLECTIBLE CARD AND LOOT CHEST SYSTEM

The card system is a core differentiator and must work end-to-end.

## 12.1 Rarities and default probabilities

Use these illustrative initial odds, configurable by administrators:

| Rarity | Probability | Collection points |
|---|---:|---:|
| Common | 55% | 1 |
| Rare | 25% | 3 |
| Epic | 13% | 7 |
| Legendary | 6% | 15 |
| Mythic | 1% | 30 |
| **Total** | **100%** | — |

The system must validate that active rarity probabilities total exactly 100% (or 10,000 basis points) before enabling draws.

Display the current odds before a player earns or opens a chest. These are earned rewards for completed quests, not paid gambling mechanics.

## 12.2 Card definition

Each card should have:

- Card ID.
- Name.
- Description/lore.
- Rarity.
- Artwork asset URL/key.
- Collection or set.
- Card number.
- Collection points.
- Active status.
- Optional seasonal/event availability.

Use original or properly licensed artwork. Do not copy anime character art.

## 12.3 Card ownership and duplicates

- Cards belong permanently to the account that earned them.
- Do not allow player-to-player trading in the MVP.
- Duplicate cards must be recorded, not silently discarded.
- Show duplicate counts and total copies.
- Collection points must be awarded according to the documented rules.
- Do not allow card transfer or collection-point transfer.

## 12.4 Server-side card draw

- Generate rarity using secure server-side randomness.
- Select an eligible active card from that rarity.
- Store a unique draw record.
- Store card ownership.
- Make the draw operation idempotent per attempt.
- Never generate card rarity in the browser.
- Never let an animation or refresh create a new draw.

## 12.5 Loot chest animation

Sequence:

1. Show an earned closed chest.
2. Show “Open Chest”.
3. Play a short energy/charging animation.
4. Open the chest.
5. Reveal the already-persisted card result.
6. Show rarity, card name, description, and points.
7. Show XP and coins earned.
8. Add the card to the collection view.

The reveal must be performant on mid-range phones and respect reduced-motion settings. Do not delay access to the actual result with a long mandatory animation.

---

# 13. COLLECTION MILESTONES AND REAL-WORLD REDEMPTION

## 13.1 Collection points

Players earn collection points from cards according to their rarity. Display:

- Total collection points.
- Cards owned.
- Duplicate counts.
- Cards missing from each set.
- Progress toward milestones.

## 13.2 Example milestones

| Milestone | Points required | Example reward tier |
|---|---:|---|
| Bronze | 20 | Small event merchandise |
| Silver | 50 | Fitness accessory |
| Gold | 100 | Premium event reward |
| Legendary | 200 | Limited special reward |

These are example settings. Administrators must configure thresholds and prize inventory.

## 13.3 Reward catalogue

Each reward should include:

- Reward ID.
- Title.
- Description.
- Image or icon.
- Required collection points or milestone.
- Available quantity.
- Reserved quantity (if applicable).
- Active status.
- Eligibility period.
- Redemption instructions.

Possible prizes include water bottles, fitness accessories, event merchandise, gym vouchers, or sponsor-provided items. The organizer must confirm actual availability and prize terms.

## 13.4 Redemption flow

1. Player opens the reward catalogue.
2. The UI shows eligibility and remaining availability.
3. Player requests redemption.
4. Server checks account, points, milestone, event eligibility, and inventory.
5. Server reserves inventory atomically.
6. Redemption receives a unique status and reference.
7. Admin marks it fulfilled after handing over the prize.
8. Player sees status and redemption history.

Prevent over-redemption when multiple players attempt to claim the final item at the same time.

## 13.5 Physical prize collection

Prefer an event QR code or short one-time redemption code. Do not require unnecessary identity documents or contact information just to collect a low-value event prize. If an organizer legitimately needs extra information for a specific prize, collect only what is needed and explain why.

---

# 14. LEADERBOARD AND COMPETITION

Create a leaderboard with categories:

- Highest XP.
- Highest level.
- Most quests completed.
- Highest collection points.
- Longest active streak (if streaks are enabled).

Display only public profile fields such as username, avatar, rank, level, and score. Never expose email addresses or authentication metadata.

Features:

- Top three visual treatment.
- Current player's position.
- Search or pagination for larger groups.
- Live updates where useful.
- Event filter/season filter if multiple events are supported.
- Optional leaderboard visibility preference.

Do not make every category a pure speed or strength contest. Include consistency and participation metrics so beginners can remain motivated.

---

# 15. BOSS BATTLES AND SOCIAL GAMEPLAY (OPTIONAL)

After core MVP completion, implement an optional team/community feature:

- A virtual boss has a configurable health bar.
- Participants complete selected quests to contribute progress.
- Contributions are based on approved effort, not raw body strength alone.
- Each player receives a contribution summary.
- Group milestone rewards can be configured.

Do not let this feature delay the camera quest, card draw, or redemption loop.

---

# 16. AI QUEST GENERATOR (OPTIONAL)

An AI feature may recommend quest descriptions or suggest suitable quests using:

- Player level.
- Previously completed quest categories.
- Current event configuration.
- User-selected difficulty preference.

Requirements:

- AI recommendations must use predefined, admin-approved exercise templates.
- AI must not create unsafe or extreme exercise targets.
- AI must not modify XP, card odds, coin rewards, eligibility, or rank.
- AI must not receive video, images, raw landmarks, face data, or unnecessary user identity data.
- AI must be optional and work without an API key.
- Every generated suggestion must pass rule-based validation before appearing as a quest.

Do not use an LLM for pose detection or repetition counting.

---

# 17. ADMIN / GAME MASTER CONSOLE

Create a protected admin area with a functional dashboard.

## 17.1 Overview metrics

- Total registered players.
- Active players.
- Quests started/completed.
- Pending or exceptional attempts.
- Cards awarded.
- Rarity distribution.
- Collection-point totals.
- Rewards available/reserved/fulfilled.
- Recent admin actions.

## 17.2 Admin sections

1. Overview.
2. Participants.
3. Quest management.
4. Quest attempts and exception review.
5. Card definitions and artwork.
6. Rarity probability configuration.
7. Collection milestones.
8. Reward catalogue and stock.
9. Redemption management.
10. Leaderboard controls.
11. Event/season settings.
12. Audit logs.

## 17.3 Admin controls

- Create, edit, publish, archive, and disable quests.
- Configure target, time limit, detector type, XP, coins, and card eligibility.
- Review quest attempt summaries without accessing camera video because no video is retained.
- Handle exceptional or disputed attempts.
- Create and edit card definitions.
- Configure rarity odds with validation.
- Add and update prize inventory.
- Approve and fulfill redemption records.
- Suspend or restore accounts with a reason.
- View audit history.

All sensitive admin actions must be authorized server-side and logged. Never create an admin action that requires access to stored camera recordings; the application must not have such recordings.

---

# 18. DATABASE DESIGN

Create SQL migrations from scratch. Use UUID primary keys where appropriate, foreign keys, indexes, constraints, timestamps, and RLS.

Suggested tables (adjust names if a better normalized design is justified):

## Identity and event

- `profiles`
- `user_roles`
- `events`
- `event_participants`

## Quests and attempts

- `quests`
- `quest_attempts`
- `quest_attempt_results` (only if useful; avoid redundant tables)

## Economy and progression

- `xp_transactions`
- `coin_transactions`
- `level_definitions` or configurable progression settings

## Cards

- `card_definitions`
- `rarity_configurations`
- `reward_draws`
- `player_cards`
- `collection_milestones`

## Prizes

- `rewards`
- `redemptions`

## Administration

- `admin_audit_logs`
- optional `moderation_actions`

## 18.1 Data integrity rules

- Profile ID references `auth.users.id` with appropriate cascade behavior.
- Username is unique under a documented case-insensitive rule.
- Role changes are not player-editable.
- Quest attempts belong to an authenticated player and a valid quest.
- An attempt can receive rewards at most once.
- XP and coin ledgers are immutable to players.
- A reward draw references the attempt that earned it and is unique per eligible attempt.
- Player card ownership cannot be reassigned by a player.
- Collection points cannot be directly edited by a player.
- Redemption inventory cannot go below zero.
- Admin audit records include actor, action, target, timestamp, and safe metadata.
- No table or column may store camera media, frame binaries, face embeddings, audio, raw landmarks, or pose histories.

## 18.2 Indexes

Add indexes for:

- Auth user/profile relationship.
- Quest active status and event/date.
- Attempts by user, quest, status, and time.
- XP and coin ledger by user and timestamp.
- Card ownership by user and card definition.
- Redemption by user, reward, and status.
- Leaderboard ordering fields or materialized aggregates if required.

## 18.3 RLS requirements

Enable RLS on every exposed table. Implement least-privilege policies:

- Players can read and update only allowed fields on their own profile.
- Players can read their own private gameplay records.
- Public leaderboard views expose only approved public alias and aggregate fields.
- Players cannot insert arbitrary XP/coin transactions or rewards.
- Players cannot change their role.
- Players cannot edit quest definitions or rarity odds.
- Players cannot read another player's private email or private account data.
- Admin operations are restricted to server-verified administrators.
- Public/anonymous access is limited to explicitly public information.

Do not rely on hidden UI elements as access control.

---

# 19. SECURITY AND ANTI-CHEAT

## 19.1 Secrets

- Client bundle may contain only the Supabase publishable/anon key intended for browser use.
- Supabase service-role or secret keys must remain server-side / Edge Function secrets.
- Never commit `.env` files with real credentials.
- Provide `.env.example` with placeholder values.

## 19.2 Server validation

For each quest result, validate:

- Authenticated user identity.
- Quest is active and available to the user.
- Attempt belongs to that user.
- One-time session/attempt token matches and has not been used.
- Attempt is inside its allowed time window.
- Target and reward values are read from server-side quest configuration, not trusted from the browser.
- Submitted counts and durations are within plausible configured bounds.
- Attempt has not already been rewarded.
- User has not exceeded configured attempt or daily limits.

The server must calculate XP, coins, and card results from database configuration.

## 19.3 Honest anti-cheat limitation

A browser-only pose detector can be manipulated by a technically capable user. Since this product deliberately never transmits or stores camera video, the server cannot independently replay or verify the participant's physical movements.

Therefore:

- Describe the MVP as **camera-assisted live pose verification**, not foolproof anti-cheat or medical-grade exercise verification.
- Use short-lived one-time session tokens, rate limiting, timing checks, idempotency, and anomaly detection to reduce casual abuse.
- Do not imply that client-submitted counts are cryptographic proof of exercise.
- For high-value prizes, provide an optional event-supervised challenge or organizer witness mode. The organizer can observe a live participant at the venue; the system still does not store video.
- Keep the game rewarding and fair without claiming impossible guarantees.

## 19.4 Other security controls

- Validate and sanitize all user inputs.
- Apply request rate limits to auth-sensitive and reward-sensitive functions.
- Use secure session handling.
- Protect against IDOR by checking ownership on every operation.
- Use CSRF protections where applicable to the selected auth architecture.
- Add appropriate Content Security Policy and security headers.
- Avoid unsafe HTML rendering.
- Avoid leaking user existence through overly specific auth errors where practical.
- Keep dependencies updated and run an audit.
- Do not log access tokens, passwords, email verification tokens, camera frames, or landmarks.

---

# 20. USER EXPERIENCE AND VISUAL DESIGN

## 20.1 Visual direction

Create a polished futuristic fantasy-RPG visual identity:

- Dark charcoal and deep navy base.
- Electric blue primary highlights.
- Purple for Epic cards.
- Gold for Legendary cards and reward milestones.
- Distinct Mythic treatment.
- Glass effects used sparingly.
- Clear typography and readable hierarchy.
- Subtle glows and motion, not excessive visual noise.
- Original game-like icons and illustrations.

Do not let decorative effects reduce readability or performance.

## 20.2 Core screens

Implement:

1. Landing / welcome page.
2. Registration.
3. Login.
4. Password reset.
5. First-time profile setup.
6. Player dashboard.
7. Player profile and settings.
8. Quest catalogue.
9. Quest detail and safety instructions.
10. Camera privacy and permission introduction.
11. Exercise-specific camera alignment screen.
12. Live challenge screen.
13. Quest success screen.
14. Quest failure/cancelled screen.
15. Reward chest reveal.
16. Card collection.
17. Card details.
18. Leaderboard.
19. Reward catalogue.
20. Redemption history/status.
21. Admin overview.
22. Admin quest management.
23. Admin attempt review.
24. Admin card and rarity management.
25. Admin reward/redemption management.
26. Admin audit log.

## 20.3 Navigation

Mobile bottom navigation:

- Home.
- Quests.
- Collection.
- Leaderboard.
- Profile.

Place admin access in a separate protected navigation area.

Desktop may use a sidebar.

## 20.4 Usability

- Make the next action obvious.
- Use plain instructions for physical exercises.
- Do not hide important information in tooltips.
- Use clear empty, loading, success, error, and offline states.
- Avoid unnecessary registration fields.
- Preserve a player's progress across refreshes and sign-in sessions.
- Confirm irreversible actions such as account deletion or redemption cancellation.
- Provide clear camera troubleshooting steps.

## 20.5 Accessibility

- Maintain readable contrast.
- Use text labels in addition to colors.
- Support keyboard navigation.
- Use semantic controls and accessible labels.
- Respect reduced-motion preferences.
- Avoid flashing or strobing animation.
- Make buttons large enough for touch interaction.
- Provide clear visual alternatives for audio cues.

---

# 21. EVENT CONFIGURATION AND DEMO MODE

The platform should be able to run as a single hackathon event first, while leaving room for multiple events or seasons later.

Seed data should include:

- One sample event.
- 10–12 safe sample quests.
- At least 20 original sample card definitions.
- All five rarity categories.
- Five sample rewards.
- Example collection milestones.
- A few demo profiles and leaderboard records in a clearly labeled development environment.

Do not insert fake real users into production.

Create a development/demo mode that is explicitly labeled. It may simulate camera detection or rewards for UI testing only if the user can clearly see that it is simulated. Do not let demo mode run in production or bypass real authorization.

---

# 22. DEVELOPMENT PHASES

Implement in this order. Finish and test each phase before advancing.

## Phase 1 — Greenfield foundation

- Scaffold Vite + React + TypeScript.
- Configure Tailwind and UI primitives.
- Set up routes and shared layout.
- Create design tokens and responsive navigation.
- Add linting, formatting, and tests.
- Add `.env.example` and setup documentation.

Acceptance: project installs, runs, type-checks, and builds.

## Phase 2 — Supabase and identity

- Create Supabase client.
- Create SQL migrations.
- Implement Auth flows.
- Implement profiles and protected routes.
- Implement roles and admin bootstrap.
- Add RLS policies and tests.

Acceptance: a player can register, log in, view/update permitted profile fields, log out, and reset their password. A normal player cannot access admin data or actions.

## Phase 3 — Game foundation

- Implement dashboard.
- Implement ranks and XP calculations.
- Implement quest catalogue and detail pages.
- Implement quest lifecycle and attempt creation.
- Add admin quest management.

Acceptance: a player can discover a quest and start a valid attempt.

## Phase 4 — Camera and alignment engine

- Integrate MediaPipe Pose Landmarker.
- Implement camera permission and privacy explanation.
- Implement video preview and skeleton overlay.
- Implement automatic general alignment checklist.
- Implement exercise-specific checklist for push-ups, squats, and planks.
- Implement lighting hint and tracking-quality feedback.
- Implement stable alignment gating.
- Implement robust camera cleanup.

Acceptance: checklist updates from live pose detection and Start Quest is disabled until required conditions are stable.

## Phase 5 — Exercise detectors

- Implement push-up state machine.
- Implement squat state machine.
- Implement plank hold detector.
- Add unit tests with synthetic landmark sequences.
- Test with real camera sessions on multiple devices.
- Tune thresholds and document known limitations.

Acceptance: complete movements count once, incomplete movements do not count, tracking loss is handled, and the timer behaves consistently.

## Phase 6 — Secure reward loop

- Implement server-issued attempt/session token.
- Implement result submission.
- Validate eligibility and idempotency.
- Implement XP and coin transactions.
- Implement server-side card draws.
- Implement chest reveal.

Acceptance: one successful quest grants at most one configured reward set, including after retries or page refreshes.

## Phase 7 — Cards, leaderboard, and redemption

- Implement collection and duplicate handling.
- Implement collection points and milestones.
- Implement leaderboard.
- Implement reward catalogue and redemption.
- Implement atomic inventory reservation.
- Implement admin fulfillment workflow.

Acceptance: users see their earned cards and can redeem eligible rewards without inventory overselling.

## Phase 8 — Admin, hardening, and polish

- Finish admin dashboard.
- Add audit logs.
- Add event configuration.
- Add responsive and accessibility polish.
- Add PWA shell if appropriate.
- Run security and performance tests.
- Write deployment guide.

Acceptance: end-to-end MVP works on mobile and desktop with no critical authorization or data-retention failures.

---

# 23. TESTING AND ACCEPTANCE CRITERIA

## 23.1 Authentication and authorization tests

- Player can register and log in.
- Passwords are not stored in application tables.
- Player can only modify permitted fields on their own profile.
- Player cannot assign themselves admin role.
- Player cannot read another player's private data.
- Player cannot call admin functions.
- Logout and password reset work.

## 23.2 Camera privacy tests

- Camera permission is not requested before a camera quest needs it.
- No video or still image network request is made.
- No camera frame is written to database or storage.
- No pose landmark history is persisted.
- No camera content is present in logs or analytics.
- Camera shuts down on success, failure, cancel, route change, and unmount.
- MediaPipe buffers and canvas are cleared on cleanup.
- A failed network request never triggers hidden video upload or recording.

## 23.3 Alignment tests

- Checklist remains waiting when no person is detected.
- Required landmark missing shows a specific correction.
- Body outside frame prevents start.
- Poor tracking confidence prevents start.
- Exercise-specific requirements differ correctly for push-up, squat, and plank.
- Start is enabled only after stable alignment.
- Checklist does not rely on manual checkbox clicks.

## 23.4 Exercise detection tests

- Push-up full cycle counts exactly once.
- Partial push-up does not count.
- Repeated static pose does not count multiple reps.
- Squat full cycle counts exactly once.
- Incomplete squat does not count.
- Plank duration accumulates only while valid posture conditions hold.
- Low confidence or tracking loss does not create false repetitions.
- Camera loss and page backgrounding are handled.

## 23.5 Rewards and economy tests

- Quest failure does not issue XP, coins, or cards.
- A successful eligible quest grants the configured XP and coins.
- Repeated API calls do not duplicate a reward.
- Refreshing after a draw does not create another card.
- Rarity probabilities total 100% before draws are enabled.
- Card selection uses server-side randomness.
- Duplicate cards are recorded correctly.
- Collection points match card definitions.
- Players cannot manipulate balances.

## 23.6 Redemption tests

- Ineligible users cannot redeem.
- Eligible users can request a redemption.
- Inventory cannot become negative.
- Two simultaneous requests cannot claim the last item twice.
- Admin fulfillment changes status and creates an audit record.

## 23.7 Device and environment tests

Test at minimum:

- Android Chrome phone camera.
- iPhone Safari if available.
- Laptop webcam in a supported browser.
- Poor-light and good-light conditions.
- Camera at incorrect distance and height.
- Small and larger room backgrounds.
- Portrait and landscape orientation.
- Network interruption during an attempt.
- Low-performance device mode.

If a physical device is unavailable, state which tests were simulated and do not claim that real-device validation occurred.

---

# 24. DEMONSTRATION SCRIPT FOR THE HACKATHON

The demo should communicate the product in roughly 90 seconds.

1. Open the landing page and explain: “What if fitness felt like an RPG?”
2. Register or sign in as a player.
3. Show the Hunter dashboard, level, rank, XP, and collection.
4. Open the Quest Arena and choose a push-up quest.
5. Show the camera privacy notice.
6. Open the camera and demonstrate the automatic alignment checklist.
7. Deliberately move out of frame, then reposition so checklist items turn green.
8. Start the countdown.
9. Perform the challenge and show the live counter.
10. Complete the quest and show the result.
11. Show that the camera stops.
12. Grant the result through the secure backend flow.
13. Open the reward chest and reveal the card.
14. Show collection points and leaderboard update.
15. Show a prize milestone and redemption flow.
16. Finish by explaining that video is processed locally and never uploaded or retained.

Prepare a fallback demo mode in case event Wi-Fi or a camera device fails, but label it as simulated and do not confuse it with live AI verification.

---

# 25. FINAL DEFINITION OF DONE

PROJECT ASCEND is not complete merely because the pages exist.

The MVP is complete when all of the following work together:

- A user can create an account and log in.
- The profile and game progress persist across sessions.
- The player can browse and start a quest.
- The camera opens only after permission and privacy notice.
- The camera preview shows pose tracking locally.
- The exercise-specific alignment checklist updates automatically.
- The quest cannot start until required alignment checks pass.
- Push-up, squat, and plank detectors work to the documented MVP standard.
- The challenge displays live progress and handles tracking loss.
- The camera, frames, and transient pose data are cleared after the session.
- No camera media or landmark history is uploaded or stored.
- The backend validates attempt eligibility and prevents duplicate rewards.
- XP, coins, levels, ranks, card draws, and collection points update correctly.
- The card reveal animation displays a previously persisted server-side result.
- The leaderboard displays only intended public profile data.
- Reward redemption checks eligibility and inventory atomically.
- Admin functions are protected and audited.
- RLS and authorization tests pass.
- The app is usable on mobile and desktop.
- Setup, deployment, and limitations are documented.

## Final instruction

Build PROJECT ASCEND as a coherent, working product from an empty directory. Prioritize ease of use, reliable camera alignment, local-only computer vision, efficient performance across different devices and environments, secure identity and account management, server-controlled game rewards, and a complete player journey.

Do not sacrifice the working quest-to-reward loop for unnecessary advanced features. Do not invent test results. Do not claim perfect exercise verification. Do not collect or retain camera media. Preserve the account and gameplay information needed for the application to function.

**The goal is a polished, privacy-conscious, technically credible fitness RPG that participants can actually use and judges can experience live.**

---

# 26. OFFICIAL TECHNICAL REFERENCES

Use these official references when implementing and verify current APIs and recommendations:

- MediaPipe web setup: https://developers.google.com/edge/mediapipe/solutions/setup_web
- MediaPipe Pose Landmarker: https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker
- Supabase React quickstart: https://supabase.com/docs/guides/getting-started/quickstarts/reactjs
- Supabase Auth: https://supabase.com/docs/guides/auth
- Supabase user data management: https://supabase.com/docs/guides/auth/managing-user-data
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Edge Functions: https://supabase.com/docs/guides/functions
- Supabase securing Edge Functions: https://supabase.com/docs/guides/functions/auth

Use the current official documentation when APIs have changed. Do not copy old examples blindly.
