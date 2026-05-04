# Implementation Plan: NUDGE — Gut Health Gamification PWA

## Overview

Phase 1 implementation of NUDGE as a Vite + React + TypeScript PWA. All data lives in IndexedDB via Dexie.js. The Service Worker handles scheduling, push notifications, and offline caching. TensorFlow.js powers the food scanner. lottie-web drives creature animations. A minimal Node.js/Express backend handles social accountability (buddy pairing, push relay). Tests use Vitest + fast-check.

---

## Tasks

- [x] 1. Project scaffolding and PWA foundation
  - [x] 1.1 Initialise Vite + React + TypeScript project at repo root (`/nudge`), configure `tsconfig.json`, `vite.config.ts` with `vite-plugin-pwa`, and `eslint` + `prettier`
    - Install core deps: `react`, `react-dom`, `typescript`, `vite`, `vite-plugin-pwa`
    - Install test deps: `vitest`, `@vitest/ui`, `fast-check`, `@testing-library/react`
    - _Requirements: 15.8_
  - [x] 1.2 Create `manifest.webmanifest` with app name, icons (192×192, 512×512), `display: standalone`, `start_url`, theme colour, and background colour
    - _Requirements: 15.8_
  - [x] 1.3 Implement the Service Worker entry point (`sw.ts`) using Workbox (via `vite-plugin-pwa`) with precache manifest for all static assets and the Food_Database JSON
    - Register background sync and push event listeners as stubs
    - _Requirements: 15.9, 15.10_
  - [ ]* 1.4 Write property test: SW precache list always contains `index.html` and `food-db.json`
    - **Property 1: Precache completeness**
    - **Validates: Requirements 15.9**

- [x] 2. Dexie.js IndexedDB schema and migrations
  - [x] 2.1 Define Dexie database class `NudgeDB` with versioned schema for all tables: `users`, `morningIntents`, `checkIns`, `waterLogs`, `movementLogs`, `nightReviews`, `symptoms`, `conversations`, `patternInsights`, `badges`, `accessories`, `weeklyReports`, `buddyConnections`, `foodSubmissions`
    - _Requirements: 15.1, 15.10_
  - [x] 2.2 Add compound indexes required for fast queries: `checkIns` by `[userId+date]`, `waterLogs` by `[userId+date]`, `patternInsights` by `[userId+foodId]`
    - _Requirements: 11.5_
  - [x] 2.3 Implement `migrateSchema()` utility that runs Dexie version upgrades without data loss; write a migration for adding the `encryptedPayload` column to sensitive tables
    - _Requirements: 15.10_
  - [ ]* 2.4 Write property test: any sequence of schema migrations applied to an empty DB always results in the latest version without throwing
    - **Property 2: Migration idempotency**
    - **Validates: Requirements 15.10**

- [x] 3. Web Crypto API encryption layer
  - [x] 3.1 Implement `crypto.ts` — `generateKey()`, `encryptRecord(data, key)`, `decryptRecord(ciphertext, key)` using `AES-GCM` via the Web Crypto API; store the derived key in `localStorage` (key derivation from user PIN via PBKDF2)
    - _Requirements: 15.3, 15.7_
  - [x] 3.2 Wrap Dexie `add`/`put`/`get` hooks in `encryptedTable.ts` so sensitive tables (`checkIns`, `conversations`, `patternInsights`) are transparently encrypted at rest
    - _Requirements: 15.7_
  - [ ]* 3.3 Write property test: `decrypt(encrypt(x, key), key) === x` for arbitrary JSON objects
    - **Property 3: Encryption round-trip**
    - **Validates: Requirements 15.3, 15.7**

- [x] 4. India-first Food Database seed data and search
  - [x] 4.1 Create `food-db.json` with 500+ Indian food items; each entry: `{ id, name, nameHindi, category, gutImpactScore, preparationVariants[] }`; categories: North Indian, South Indian, East Indian, West Indian, Street Food
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.6_
  - [x] 4.2 Implement `foodSearch.ts` — full-text search over `food-db.json` using a pre-built in-memory index (Fuse.js or manual trie); must return results in < 300 ms
    - _Requirements: 11.5_
  - [x] 4.3 Implement `foodSubmission.ts` — save user-submitted foods to `foodSubmissions` table in Dexie with `flaggedForInclusion: true`
    - _Requirements: 11.7_
  - [x] 4.4 Seed the Service Worker cache with `food-db.json` at install time via Workbox precache
    - _Requirements: 11.8, 11.9_
  - [ ]* 4.5 Write property test: for any query string of length ≥ 2, `foodSearch(query)` returns results in ≤ 300 ms and every result's `name` or `nameHindi` contains the query substring (case-insensitive)
    - **Property 4: Search correctness and performance**
    - **Validates: Requirements 11.5_**

- [x] 5. Gamification engine (XP, streaks, badges, evolution)
  - [x] 5.1 Implement `xpEngine.ts` — `awardXP(action)` maps actions to XP values per Requirement 14.1, appends to `xpLedger` in Dexie, returns new cumulative total; XP total is never decremented
    - _Requirements: 14.1, 14.2_
  - [x] 5.2 Implement `evolutionEngine.ts` — `getEvolutionStage(cumulativeXP)` returns one of `Egg | Baby | Teen | Adult`; `checkEvolution(prevXP, newXP)` returns `{ evolved: boolean, newStage }` for triggering animation
    - _Requirements: 3.1, 3.2, 14.3_
  - [x] 5.3 Implement `streakEngine.ts` — `computeStreak(userId)` queries Dexie for consecutive days where `morningIntent + checkIn + nightReview` all exist; `breakStreak(userId, date)` marks the streak broken for that day
    - _Requirements: 14.8_
  - [x] 5.4 Implement `badgeEngine.ts` — define 20 badge definitions across consistency, nutrition, social, exploration categories; `evaluateBadges(userId)` checks unlock conditions and writes newly earned badges to Dexie
    - _Requirements: 14.4, 14.5, 14.7_
  - [x] 5.5 Implement `gutScoreEngine.ts` — `computeDailyGutScore(userId, date)` aggregates meals logged, water intake, movement, symptoms, and check-ins into a 0–100 score; score is never stored as negative
    - _Requirements: 2.8, 4.6, 8.2_
  - [ ]* 5.6 Write property test: `awardXP` called N times always results in cumulative XP ≥ initial XP (monotonically non-decreasing)
    - **Property 5: XP monotonicity**
    - **Validates: Requirements 14.2**
  - [ ]* 5.7 Write property test: `getEvolutionStage` is a pure total function — for any non-negative integer XP it returns exactly one of the four valid stages
    - **Property 6: Evolution stage totality**
    - **Validates: Requirements 3.1**
  - [ ]* 5.8 Write property test: `computeDailyGutScore` always returns a value in [0, 100] for any combination of valid inputs
    - **Property 7: Gut score bounds**
    - **Validates: Requirements 2.8**

- [x] 6. Checkpoint — core data layer complete
  - Ensure all Dexie tables, crypto layer, food search, and gamification engine tests pass. Run `vitest --run`.

- [x] 7. Morning Intent Engine
  - [x] 7.1 Implement `morningIntentService.ts` — `getTodayIntent(userId)`, `saveIntent(userId, meals[])`, `recordSkip(userId)`; enforce max 5 meals per intent
    - _Requirements: 1.3, 1.5_
  - [x] 7.2 Implement `intentSuggestions.ts` — `generateSuggestions(userId)` queries last 30 days of check-ins from Dexie and returns top 5 foods by positive gut impact for the current Gut_Score range
    - _Requirements: 1.2_
  - [x] 7.3 Build `MorningIntentScreen` React component — renders AI suggestions, food picker with Gut_Impact_Score display, submit and skip actions; shown as first screen when opened 06:00–10:00 with no intent for today
    - _Requirements: 1.1, 1.6_
  - [x] 7.4 Wire Service Worker to schedule default Takeover times (08:00, 13:00, 19:00) when intent is skipped; register push notification for 10:00 if intent not completed
    - _Requirements: 1.4, 1.7_
  - [ ]* 7.5 Write property test: `saveIntent` with N meals where N > 5 always throws a validation error
    - **Property 8: Intent meal count constraint**
    - **Validates: Requirements 1.5**

- [x] 8. Forced Screen Takeover System
  - [x] 8.1 Implement `TakeoverOverlay` React component — full-viewport `div` at `z-index: 9999`, not dismissible via Escape or outside click; displays Creature in expressive state; requires one of: log meal, snooze (with reason), or mark skipped
    - _Requirements: 2.1, 2.4, 2.5_
  - [x] 8.2 Implement `takeoverScheduler.ts` — `scheduleTakeovers(intentMeals[])` writes scheduled times to Dexie `takeoverSchedule` table; Service Worker reads this table and fires `postMessage` to active tab or push notification to inactive tab
    - _Requirements: 2.9, 2.10, 2.11_
  - [x] 8.3 Implement snooze logic in `TakeoverOverlay` — max 2 snoozes per takeover, re-trigger after exactly 15 minutes; after 2nd snooze auto-dismiss and record missed meal, deduct Gut_Score 2–5 pts
    - _Requirements: 2.6, 2.7, 2.8_
  - [x] 8.4 Change browser tab title to `"🍽️ NUDGE: Did you eat?"` on takeover mount; restore original title on dismiss
    - _Requirements: 2.2_
  - [x] 8.5 Award 10 XP and trigger Creature satisfied animation on successful takeover completion
    - _Requirements: 2.12_
  - [ ]* 8.6 Write property test: snooze count never exceeds 2 for any sequence of snooze actions on a single takeover instance
    - **Property 9: Snooze cap invariant**
    - **Validates: Requirements 2.7**

- [x] 9. Tamagotchi Creature System
  - [x] 9.1 Set up `lottie-web` integration — create `CreatureRenderer.tsx` component that loads Lottie JSON animations from `/public/animations/` and plays them via the `lottie-web` API; use WebGL renderer with canvas fallback
    - _Requirements: 3.9_
  - [x] 9.2 Define creature state machine in `creatureStateMachine.ts` — maps `(gutScore, recentActions)` to one of 12 states: `healthy | happy | hungry | bloated | tired | sad | anxious | sick | sleeping | celebrating | evolving | accessorized`
    - _Requirements: 3.3, 3.4, 3.5, 3.6_
  - [x] 9.3 Implement `accessorySystem.ts` — `equipAccessory(userId, accessoryId)`, `unequipAccessory`, `getEquipped(userId)` enforcing max 3 simultaneous accessories; persist to Dexie
    - _Requirements: 3.7, 3.8_
  - [x] 9.4 Persist creature state to Dexie on every state change; restore on app load via `useCreatureState` hook
    - _Requirements: 3.10_
  - [x] 9.5 Create placeholder Lottie JSON files for all 12 creature states and 4 evolution stages in `/public/animations/` (can be minimal valid JSON for now; replaced by designer assets later)
    - _Requirements: 3.2, 3.3_
  - [ ]* 9.6 Write property test: `creatureStateMachine(gutScore, actions)` always returns a valid state from the 12-state enum for any gutScore in [0,100]
    - **Property 10: Creature state totality**
    - **Validates: Requirements 3.3**

- [x] 10. Post-Meal Check-In and Mood Tracking
  - [x] 10.1 Build `CheckInScreen` React component — food entry (text search + scanner + free text), 10-option symptom selector, 5-option mood selector; completable in 3 taps for common meals
    - _Requirements: 4.2, 4.3, 4.4, 4.7_
  - [x] 10.2 Implement `checkInService.ts` — `submitCheckIn(data)` writes to Dexie, triggers Pattern_Engine update, awards 15 XP, schedules water reminder 20–30 min later and check-in reminder 30–35 min after meal time
    - _Requirements: 4.1, 4.5, 5.1_
  - [x] 10.3 Implement skip handling — `skipCheckIn(userId)` deducts 3 Gut_Score points and triggers Creature sad animation
    - _Requirements: 4.6_
  - [x] 10.4 Show gut impact warning overlay when logged food has `gutImpactScore < 4`
    - _Requirements: 4.8_
  - [x] 10.5 Implement `editCheckIn(checkInId, data)` — allow edits within 2 hours of submission timestamp; reject edits after 2-hour window
    - _Requirements: 4.9_
  - [ ]* 10.6 Write property test: `editCheckIn` always throws when called more than 2 hours after the original submission timestamp
    - **Property 11: Check-in edit window**
    - **Validates: Requirements 4.9**

- [x] 11. Water Intelligence System
  - [x] 11.1 Implement `hydrationService.ts` — `calculateDailyTarget(weightKg)` = `Math.round((weightKg * 33) / 50) * 50`; `logWater(userId, ml)` writes to Dexie, awards 5 XP per 250 ml up to daily target
    - _Requirements: 5.1, 5.5_
  - [x] 11.2 Build `WaterWidget` React component on home screen — one-tap buttons for 100 ml, 250 ml, 500 ml; progress bar showing daily intake vs target
    - _Requirements: 5.6_
  - [x] 11.3 Implement water reminder scheduling in Service Worker — post-meal reminder 20–30 min after meal log; immediate reminder after movement log; suppress between 22:00–07:00
    - _Requirements: 5.2, 5.3, 5.4_
  - [x] 11.4 Implement 14:00 hydration takeover — if no water logged by 14:00, trigger full-screen hydration overlay on next app interaction and push notification if tab inactive
    - _Requirements: 5.7_
  - [x] 11.5 Award 25 XP bonus and trigger Creature celebrating animation when daily target is met
    - _Requirements: 5.8_
  - [ ]* 11.6 Write property test: `calculateDailyTarget(w)` always returns a multiple of 50 for any positive weight
    - **Property 12: Hydration target rounding**
    - **Validates: Requirements 5.1**

- [x] 12. Checkpoint — interaction layer complete
  - Ensure Morning Intent, Takeover, Check-In, Water, and Creature tests all pass. Run `vitest --run`.

- [x] 13. AI Symptom Companion
  - [x] 13.1 Implement `symptomCompanion.ts` — `sendMessage(userId, text, lang)` builds context from last 7 days of check-ins, calls LLM API (OpenAI-compatible endpoint), appends disclaimer to every response; store conversation in Dexie
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.8_
  - [x] 13.2 Implement offline fallback in `offlineFallback.ts` — rule-based engine covering 20 common gut symptom patterns; activated when `navigator.onLine === false`
    - _Requirements: 6.5_
  - [x] 13.3 Implement `patternSurfacing.ts` — on conversation start, query Dexie for symptoms appearing ≥ 3 times in last 7 days and prepend pattern alert to first response
    - _Requirements: 6.7_
  - [x] 13.4 Implement food suggestion injection — when companion response involves dietary changes, append relevant `Food_Database` items with their `gutImpactScore`
    - _Requirements: 6.6_
  - [x] 13.5 Build `SymptomCompanionScreen` React component — chat UI with language selector (English, Hindi, Tamil, Telugu), message input, response display with disclaimer badge
    - _Requirements: 6.1_
  - [ ]* 13.6 Write property test: every response from `sendMessage` (online or offline) always contains the disclaimer string
    - **Property 13: Disclaimer invariant**
    - **Validates: Requirements 6.4**

- [x] 14. Movement and Exercise Suggestions
  - [x] 14.1 Create `movements.json` — 20+ Ayurvedic and modern post-meal movements, each with `{ id, name, durationMin, context: 'post-breakfast'|'post-lunch'|'post-dinner'|'desk' }`
    - _Requirements: 7.1, 7.2_
  - [x] 14.2 Implement `movementService.ts` — `suggestMovement(context)` picks a contextually appropriate movement; `completeMovement(userId, movementId)` awards 15 XP; `declineMovement(userId)` tracks consecutive declines and suppresses to once/day after 3
    - _Requirements: 7.1, 7.3, 7.4_
  - [x] 14.3 Build `MovementPrompt` React component — countdown timer, accept/decline actions, shown after Check_In completion
    - _Requirements: 7.3_
  - [x] 14.4 Implement weekly movement tracking — `getWeeklyMovementMinutes(userId)` aggregates movement logs for weekly report; award movement streak badge + 100 XP at 7 consecutive days
    - _Requirements: 7.5, 7.6_
  - [ ]* 14.5 Write property test: after 3 consecutive declines, `suggestMovement` frequency is at most once per day regardless of how many check-ins occur
    - **Property 14: Movement suppression**
    - **Validates: Requirements 7.4**

- [x] 15. Night Review and Sleep Preparation
  - [x] 15.1 Implement `nightReviewService.ts` — `generateNightReview(userId, date)` computes day's Gut_Score breakdown (meals, water, movement, symptoms, check-ins); `completeNightReview(userId)` awards 20 XP, updates streak, sets `completedToday: true`
    - _Requirements: 8.2, 8.6, 8.7_
  - [x] 15.2 Build `NightReviewScreen` React component — displays Gut_Score, factor breakdown, Creature end-of-day state, positive reinforcement (score ≥ 70) or improvement suggestion (score < 50), and next-day Morning Intent prompt
    - _Requirements: 8.2, 8.3, 8.4, 8.5_
  - [x] 15.3 Schedule Night Review trigger in Service Worker — fire between 21:00–22:30 based on user sleep time config (default 22:00); push notification if tab inactive, Takeover overlay on next interaction
    - _Requirements: 8.1_
  - [ ]* 15.4 Write property test: `generateNightReview` is idempotent — calling it twice for the same `(userId, date)` returns identical results
    - **Property 15: Night review idempotency**
    - **Validates: Requirements 8.7**

- [x] 16. Weekly Intelligence Report
  - [x] 16.1 Implement `weeklyReportEngine.ts` — `generateWeeklyReport(userId, weekStart)` queries Dexie for Mon–Sun data, computes top 3 positive/negative foods, avg Gut_Score, total XP, streak length, hydration compliance %; runs entirely on-device
    - _Requirements: 9.1, 9.2, 9.5_
  - [x] 16.2 Integrate Pattern_Engine insights into weekly report — surface food-symptom correlations with ≥ 70% confidence once user has ≥ 14 check-ins
    - _Requirements: 9.3_
  - [x] 16.3 Implement `reportCardRenderer.ts` — render weekly report as a 1080×1920 PNG using `html2canvas` or `OffscreenCanvas`; expose download and Web Share API actions
    - _Requirements: 9.4_
  - [x] 16.4 Schedule weekly report generation every Monday 08:00 via Service Worker; retain reports in Dexie for 12 weeks; award 10 XP on view
    - _Requirements: 9.1, 9.6, 9.7_
  - [ ]* 16.5 Write property test: `generateWeeklyReport` always includes exactly the fields specified in Requirement 9.2 for any valid week of data
    - **Property 16: Report schema completeness**
    - **Validates: Requirements 9.2**

- [x] 17. ML Pattern Recognition Engine
  - [x] 17.1 Implement `patternEngine.ts` — `analyseCorrelations(userId)` runs in-browser using check-in data from Dexie; computes same-day and next-day food-symptom pair frequencies; stores insights with confidence scores in `patternInsights` table
    - _Requirements: 13.1, 13.2, 13.5_
  - [x] 17.2 Implement confidence threshold gating — only surface insights with confidence ≥ 70%; re-evaluate after every 7 new check-ins
    - _Requirements: 13.3, 13.4_
  - [x] 17.3 Implement `purgeInsights(userId)` — deletes all `patternInsights` rows for user within 5 seconds; called from data deletion flow
    - _Requirements: 13.6_
  - [x] 17.4 Implement plain-language insight formatter `formatInsight(insight)` — converts statistical correlation into human-readable sentence without jargon
    - _Requirements: 13.7_
  - [ ]* 17.5 Write property test: `analyseCorrelations` with fewer than 14 check-ins always returns an empty insights array
    - **Property 17: Minimum data gate**
    - **Validates: Requirements 13.2**
  - [ ]* 17.6 Write property test: all confidence scores in returned insights are in [0, 1]
    - **Property 18: Confidence score bounds**
    - **Validates: Requirements 13.3**

- [x] 18. TensorFlow.js Food Scanner
  - [x] 18.1 Implement `foodScanner.ts` — load TFLite model via `@tensorflow/tfjs` with WebGL backend; `classifyImage(imageData)` returns top 3 `{ label, confidence }` results within 3 seconds; never stores image data after classification
    - _Requirements: 12.1, 12.4, 12.9_
  - [x] 18.2 Implement camera capture in `FoodScannerScreen` React component — access device camera via `navigator.mediaDevices.getUserMedia`; capture frame on button press; pass to `classifyImage`
    - _Requirements: 12.2_
  - [x] 18.3 Implement confidence-based result handling — if top match ≥ 60% pre-fill Check_In food field; if < 60% show all 3 candidates for user confirmation
    - _Requirements: 12.5, 12.6_
  - [x] 18.4 Bundle TFLite model in Service Worker cache for offline inference; implement model update mechanism via SW cache update
    - _Requirements: 12.7, 12.8_
  - [x] 18.5 Create stub TFLite model (`food_classifier_stub.tflite`) returning deterministic mock results for 100 food categories — used in tests and until real model is trained
    - _Requirements: 12.3_
  - [ ]* 18.6 Write property test: `classifyImage` always returns exactly 3 results and all confidence scores sum to ≤ 1.0
    - **Property 19: Scanner output invariant**
    - **Validates: Requirements 12.4**

- [ ] 19. Social Accountability Backend
  - [x] 19.1 Scaffold minimal Node.js + Express backend in `/backend-social/` — `POST /invite` generates 6-digit code, `POST /connect` links two users, `GET /buddy/:userId` returns buddy's streak + weekly avg Gut_Score only
    - _Requirements: 10.1, 10.2, 10.7_
  - [x] 19.2 Implement Web Push relay in backend — `POST /notify/:userId` sends push notification via `web-push` npm package; triggered when buddy completes a check-in; deliver within 60 seconds
    - _Requirements: 10.3_
  - [x] 19.3 Implement encouragement message endpoint — `POST /encourage/:buddyId` sends one of 10 pre-defined messages; enforce one-per-day rate limit per sender
    - _Requirements: 10.5_
  - [x] 19.4 Implement buddy disconnect — `DELETE /buddy/:userId` removes connection and immediately revokes shared data visibility on both sides
    - _Requirements: 10.8_
  - [x] 19.5 Build `BuddyScreen` React component — displays own streak vs buddy streak, competitive nudge when ahead by ≥ 3 days, encourage button, nudge prompt when buddy inactive 24 h
    - _Requirements: 10.2, 10.4, 10.5, 10.6_
  - [ ]* 19.6 Write property test: `GET /buddy/:userId` response never contains meal details, symptoms, or conversation fields
    - **Property 20: Buddy data minimisation**
    - **Validates: Requirements 10.7**

- [x] 20. Data privacy and deletion flows
  - [x] 20.1 Implement `privacyService.ts` — `deleteAllData(userId)` clears all Dexie tables for the user and calls `purgeInsights`; must complete within 10 seconds; display confirmation to user
    - _Requirements: 15.5_
  - [x] 20.2 Build onboarding `PrivacySummaryScreen` — plain-language privacy summary shown before any data collection; user must acknowledge before proceeding
    - _Requirements: 15.6_
  - [x] 20.3 Implement opt-in cloud sync toggle — when enabled, `syncEngine.ts` encrypts records with AES-256 via Web Crypto before upload; disabled by default
    - _Requirements: 15.3, 15.4_
  - [ ]* 20.4 Write property test: `deleteAllData` followed by a query on any Dexie table always returns an empty result set
    - **Property 21: Data deletion completeness**
    - **Validates: Requirements 15.5**

- [x] 21. Home screen and navigation wiring
  - [x] 21.1 Build `HomeScreen` React component — displays Creature (current state + accessories), XP progress bar, current level, active streak, badge count, water widget, and quick-action buttons (Check-In, Companion, Buddy)
    - _Requirements: 14.6_
  - [x] 21.2 Implement React Router routes for all screens: `/`, `/morning-intent`, `/checkin`, `/companion`, `/buddy`, `/night-review`, `/weekly-report`, `/settings`, `/scanner`
  - [x] 21.3 Implement conditional routing logic — show Morning Intent screen as first route when opened 06:00–10:00 with no intent; show Night Review takeover when scheduled trigger fires
    - _Requirements: 1.1, 8.1_
  - [x] 21.4 Wire all XP award calls, Creature state updates, and badge evaluations into a single `useGameState` React context hook consumed by all screens

- [x] 22. Checkpoint — full feature integration
  - Ensure all unit and property tests pass. Run `vitest --run`. Verify PWA installs correctly in Chrome DevTools Application panel.

- [x] 23. Final integration and offline validation
  - [x] 23.1 Verify Service Worker schedules all timers (Morning Intent, Takeovers, Water, Night Review, Weekly Report) correctly by writing integration tests against a mock SW environment
    - _Requirements: 1.7, 2.9, 5.2, 8.1, 9.1_
  - [x] 23.2 Implement `offlineIntegration.test.ts` — simulate `navigator.onLine = false` and assert full feature parity: food search, check-in, water log, creature state, gamification all function without network
    - _Requirements: 15.2_
  - [ ]* 23.3 Write property test: for any sequence of offline actions followed by reconnection, the Dexie state is consistent (no duplicate records, no lost XP)
    - **Property 22: Offline consistency**
    - **Validates: Requirements 15.2**

- [x] 24. Final checkpoint
  - Ensure all tests pass. Run `vitest --run`. Ask the user if any questions arise before marking Phase 1 complete.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints at tasks 6, 12, 22, and 24 ensure incremental validation
- Property tests validate universal correctness invariants; unit tests validate specific examples and edge cases
- The stub TFLite model (task 18.5) and placeholder Lottie JSONs (task 9.5) are intentional scaffolds to be replaced by real assets
- The social backend (task 19) is intentionally minimal — a serverless deployment (e.g. Cloudflare Workers) is a valid alternative to Express
