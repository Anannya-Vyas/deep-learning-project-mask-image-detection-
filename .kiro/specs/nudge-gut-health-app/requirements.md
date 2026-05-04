# Requirements Document

## Introduction

NUDGE is a web-first gut health gamification app targeting India-first users with chaotic, unstructured eating habits. Unlike passive health trackers, NUDGE intervenes actively — using forced full-screen browser overlays, a Tamagotchi-style creature that visually reflects the user's gut health, and an AI symptom companion to drive behavioral change. The product is built on the principle that emotion beats logic: users respond to a suffering creature more than a calorie counter. NUDGE is offline-first, privacy-respecting, and designed for zero cognitive load.

NUDGE is a Progressive Web App (PWA) installable from the browser, requiring no App Store or Play Store distribution. It runs in Chrome, Firefox, and Safari on both desktop and mobile browsers.

This document covers Phase 1 requirements across 11 core modules plus computer vision food scanning, ML pattern recognition, and the gamification engine.

---

## Glossary

- **App**: The NUDGE Progressive Web App (PWA)
- **Browser**: The web browser in which the App runs (Chrome, Firefox, or Safari)
- **Creature**: The Tamagotchi-style animated character whose visual state reflects the user's gut health score
- **Gut_Score**: A computed daily score (0–100) representing the user's gut health based on meals, hydration, movement, sleep, and symptom logs
- **Morning_Intent**: The user's declared eating plan for the day, set each morning
- **Takeover**: A full-screen browser overlay (a div covering the entire viewport at maximum z-index) that interrupts the user's current activity to prompt a meal-related action
- **Check_In**: A post-meal logging session capturing food consumed, symptoms, and mood
- **Symptom_Companion**: The AI-powered conversational chatbot that interprets gut symptoms using user history
- **Food_Database**: The India-first database of 500+ foods rated by gut impact score, not calories
- **Gut_Impact_Score**: A per-food rating (1–10) representing the food's effect on gut health, independent of caloric value
- **Buddy**: A social accountability partner linked to the user for streak competition and check-in nudges
- **Streak**: A consecutive-day count of completed daily health actions (morning intent + at least one check-in + night review)
- **XP**: Experience points awarded for completing health actions, used to level up and unlock creature accessories
- **Evolution_Stage**: One of four visual states of the Creature (Egg, Baby, Teen, Adult) unlocked by cumulative XP
- **Weekly_Report**: An auto-generated summary of the user's food-symptom patterns over the past 7 days
- **Takeover_System**: The subsystem responsible for scheduling, triggering, and rendering forced full-screen browser overlays
- **Pattern_Engine**: The on-device ML subsystem that learns personal food-symptom correlations over time
- **Food_Scanner**: The browser-based computer vision subsystem that identifies Indian foods from camera images using the MediaDevices API
- **Lottie_Renderer**: The animation engine used to render Creature states using lottie-web (npm package) and Lottie JSON files
- **Sync_Engine**: The subsystem responsible for optional cloud backup and cross-device sync of user data
- **Local_Store**: The browser-based IndexedDB database (via Dexie.js or equivalent) that is the primary data store for all user data
- **Service_Worker**: The browser Service Worker responsible for background scheduling, push notification delivery, and offline caching
- **PWA**: Progressive Web App — the installable, offline-capable web application with a manifest file

---

## Requirements

### Requirement 1: Morning Intent Engine

**User Story:** As a user with chaotic eating habits, I want to declare my eating plan each morning, so that I have a structured intention for the day that NUDGE can hold me accountable to.

#### Acceptance Criteria

1. WHEN the user opens the App between 06:00 and 10:00 local time and no Morning_Intent exists for the current day, THE App SHALL present the Morning Intent screen as the first interaction.
2. THE Morning_Intent Engine SHALL offer AI-generated meal suggestions based on the user's Food_Database history, previously logged symptoms, and current Gut_Score.
3. WHEN the user submits a Morning_Intent, THE App SHALL store it in the Local_Store with a timestamp and use it as the reference plan for that day's Takeover scheduling.
4. WHEN the user skips the Morning Intent screen, THE App SHALL record a skipped intent, reduce the day's Streak eligibility, and schedule default Takeover times (08:00, 13:00, 19:00) via the Service_Worker.
5. THE Morning_Intent Engine SHALL allow the user to specify up to 5 planned meals or snacks per day.
6. WHEN the user selects a food item during Morning Intent, THE App SHALL display that food's Gut_Impact_Score from the Food_Database.
7. IF the user has not completed a Morning_Intent by 10:00 local time, THEN THE Service_Worker SHALL deliver a Web Push notification prompting intent declaration, and THE Takeover_System SHALL render a full-screen overlay on the next App interaction.

---

### Requirement 2: Forced Screen Takeover System

**User Story:** As a user who ignores passive notifications, I want the app to interrupt my screen at meal times, so that I cannot forget to log my meals and check in with my gut health.

#### Acceptance Criteria

1. WHEN a scheduled meal time is reached and the App tab is active, THE Takeover_System SHALL render a full-screen overlay div covering the entire viewport at the maximum z-index, preventing interaction with any content beneath it.
2. THE Takeover_System SHALL change the browser tab title to "🍽️ NUDGE: Did you eat?" for the duration of the Takeover.
3. THE Takeover_System SHALL display the Creature in an emotionally expressive state (hungry, sad, or anxious) during each Takeover.
4. THE Takeover_System SHALL require the user to perform at least one action (log a meal, snooze with a reason, or mark as skipped) before dismissing the Takeover overlay.
5. THE Takeover_System SHALL not be dismissible via the Escape key or by clicking outside the overlay.
6. WHEN the user snoozes a Takeover, THE Takeover_System SHALL re-trigger the Takeover after exactly 15 minutes.
7. THE Takeover_System SHALL allow a maximum of 2 snoozes per meal Takeover before auto-dismissing and recording a missed meal.
8. WHEN a Takeover is dismissed without logging, THE App SHALL reduce the Gut_Score by a value between 2 and 5 points and animate the Creature into a distressed state.
9. WHEN a scheduled meal time is reached and the App tab is not active, THE Service_Worker SHALL deliver a Web Push notification via the Web Push API to alert the user.
10. THE Takeover_System SHALL function without an active internet connection by relying on Service_Worker-scheduled timers stored in the Local_Store.
11. THE Takeover_System SHALL schedule Takeover times based on the Morning_Intent meal plan, defaulting to 08:00, 13:00, and 19:00 when no intent is set.
12. WHEN the user completes a Takeover action, THE App SHALL award 10 XP and animate the Creature into a satisfied state.
13. THE App SHALL acknowledge that lock screen access is not available in the browser environment; Takeover overlays SHALL only render when the browser tab is in the foreground.

---

### Requirement 3: Tamagotchi Creature System

**User Story:** As a user, I want a virtual creature whose appearance reflects my gut health, so that I feel emotionally motivated to maintain healthy habits.

#### Acceptance Criteria

1. THE Creature SHALL exist in exactly one of four Evolution_Stages at any time: Egg (0–499 XP), Baby (500–1999 XP), Teen (2000–4999 XP), or Adult (5000+ XP).
2. WHEN the user's cumulative XP crosses an Evolution_Stage threshold, THE Lottie_Renderer SHALL play an evolution animation using lottie-web and transition the Creature to the next stage.
3. THE Creature SHALL display one of at least 12 distinct visual states driven by the current Gut_Score and recent user actions, including: healthy, happy, hungry, bloated, tired, sad, anxious, sick, sleeping, celebrating, evolving, and accessorized.
4. WHEN the Gut_Score is between 80 and 100, THE Lottie_Renderer SHALL render the Creature in the healthy or happy state.
5. WHEN the Gut_Score falls below 40, THE Lottie_Renderer SHALL render the Creature in the sick or sad state.
6. WHEN the user misses two or more consecutive meals without logging, THE Creature SHALL enter the anxious state and THE Service_Worker SHALL schedule a Takeover trigger within 30 minutes.
7. THE App SHALL allow the user to equip up to 3 accessories on the Creature simultaneously from a set of unlockable items.
8. WHEN the user earns a new accessory through XP milestones or badge completion, THE App SHALL display an unlock animation and add the accessory to the user's inventory in the Local_Store.
9. THE Lottie_Renderer SHALL render all Creature animations at a minimum of 30 frames per second using the WebGL rendering backend of lottie-web on browsers that support WebGL.
10. THE Creature's current state SHALL be persisted in the Local_Store and restored correctly after the browser tab is closed and reopened.

---

### Requirement 4: Post-Meal Check-In and Mood Tracking

**User Story:** As a user who just ate, I want a quick way to log what I ate and how I feel, so that NUDGE can learn my personal food-symptom patterns.

#### Acceptance Criteria

1. WHEN a meal Takeover is completed or a meal is logged, THE Service_Worker SHALL schedule a Check_In reminder notification for 30 to 35 minutes after the logged meal time.
2. THE Check_In screen SHALL allow the user to complete a full log in 3 taps or fewer for common meals.
3. THE App SHALL present a one-tap symptom selector with at least 10 options: no symptoms, bloated, gassy, crampy, tired, heartburn, nauseous, constipated, loose stool, and brain fog.
4. THE App SHALL present a mood selector with 5 options: great, good, neutral, low, and bad.
5. WHEN the user submits a Check_In, THE App SHALL store the meal, symptoms, mood, and timestamp in the Local_Store and forward the data to the Pattern_Engine.
6. WHEN the user skips a Check_In, THE App SHALL record the skip, reduce the Gut_Score by 3 points, and animate the Creature into a sad state.
7. THE Check_In screen SHALL support food entry via text search against the Food_Database, Food_Scanner camera input via the Browser MediaDevices API, or free-text entry.
8. WHEN the user logs a food item with a Gut_Impact_Score below 4, THE App SHALL display a gentle warning and animate the Creature into a concerned expression.
9. THE App SHALL allow the user to edit a Check_In within 2 hours of submission.

---

### Requirement 5: Water Intelligence System

**User Story:** As a user who forgets to drink water, I want context-aware hydration reminders, so that I stay adequately hydrated throughout the day without being nagged at inappropriate times.

#### Acceptance Criteria

1. THE Water Intelligence System SHALL calculate a daily hydration target in millilitres based on the user's body weight (input during onboarding) using the formula: weight_kg × 33 ml, rounded to the nearest 50 ml.
2. WHEN the user logs a meal, THE Service_Worker SHALL schedule a water reminder notification for 20 to 30 minutes after the meal log timestamp.
3. WHEN the user logs a workout or movement session, THE Service_Worker SHALL schedule an immediate water reminder notification.
4. THE Water Intelligence System SHALL suppress hydration reminders between 22:00 and 07:00 local time.
5. WHEN the user logs a water intake, THE App SHALL update the daily hydration progress bar and award 5 XP per 250 ml logged, up to the daily target.
6. THE App SHALL allow the user to log water intake in increments of 100 ml, 250 ml, or 500 ml via a single tap from the home screen.
7. IF the user has not logged any water intake by 14:00 local time, THEN THE Takeover_System SHALL render a full-screen hydration prompt overlay on the next App interaction, and THE Service_Worker SHALL deliver a Web Push notification if the tab is not active.
8. WHEN the user meets the daily hydration target, THE App SHALL animate the Creature into the celebrating state and award a 25 XP bonus.

---

### Requirement 6: AI Symptom Companion

**User Story:** As a user experiencing gut discomfort, I want to describe my symptoms in natural language and get contextual guidance, so that I understand what might be causing my issues based on my own history.

#### Acceptance Criteria

1. THE Symptom_Companion SHALL accept natural language input in English and at least 3 Indian regional languages: Hindi, Tamil, and Telugu.
2. WHEN the user sends a message to the Symptom_Companion, THE Symptom_Companion SHALL respond within 5 seconds when an internet connection is available.
3. THE Symptom_Companion SHALL include the user's last 7 days of Check_In data (meals, symptoms, mood) as context when generating responses.
4. THE Symptom_Companion SHALL never provide a medical diagnosis and SHALL include a disclaimer in every response that the guidance is informational and not a substitute for medical advice.
5. WHEN the internet connection is unavailable, THE Symptom_Companion SHALL respond using a local rule-based fallback covering the 20 most common gut symptom patterns.
6. THE Symptom_Companion SHALL suggest relevant foods from the Food_Database as part of its responses when dietary changes are applicable.
7. WHEN the user reports a symptom that has appeared in 3 or more Check_Ins in the past 7 days, THE Symptom_Companion SHALL proactively surface this pattern at the start of the conversation.
8. THE App SHALL store all Symptom_Companion conversation history in the Local_Store and never transmit it to a third party without explicit user consent.

---

### Requirement 7: Movement and Exercise Suggestions

**User Story:** As a user who sits for long periods after meals, I want post-meal movement suggestions, so that I can improve my digestion without committing to a full workout.

#### Acceptance Criteria

1. WHEN the user completes a Check_In, THE App SHALL suggest one micro-movement activity lasting between 2 and 10 minutes, drawn from a library of at least 20 Ayurvedic and modern post-meal movements.
2. THE App SHALL categorise movement suggestions by context: post-breakfast, post-lunch, post-dinner, and desk-based.
3. WHEN the user accepts a movement suggestion, THE App SHALL start a countdown timer and award 15 XP upon timer completion.
4. WHEN the user declines a movement suggestion 3 times in a row, THE App SHALL reduce the frequency of movement prompts to once per day until the user manually re-enables them.
5. THE App SHALL track cumulative weekly movement minutes and display the total on the Weekly_Report.
6. WHEN the user completes 7 consecutive days of at least one movement session per day, THE App SHALL award a movement streak badge and 100 XP.

---

### Requirement 8: Night Review and Sleep Preparation

**User Story:** As a user who wants to reflect on my day, I want a nightly summary of my gut health and a prompt to prepare for tomorrow, so that I can build consistent healthy habits over time.

#### Acceptance Criteria

1. THE Service_Worker SHALL schedule the Night Review trigger between 21:00 and 22:30 local time, based on the user's configured sleep time or a default of 22:00, delivering a Web Push notification if the tab is not active and rendering a Takeover overlay on the next App interaction.
2. THE Night Review SHALL display the day's Gut_Score, a breakdown of contributing factors (meals logged, water intake, movement, symptoms, check-ins completed), and the Creature's end-of-day state.
3. WHEN the user's Gut_Score for the day is 70 or above, THE App SHALL display a positive reinforcement message and animate the Creature into the celebrating state.
4. WHEN the user's Gut_Score for the day is below 50, THE App SHALL display one specific, actionable suggestion for improvement the following day.
5. THE Night Review SHALL prompt the user to set a Morning_Intent for the following day.
6. WHEN the user completes the Night Review, THE App SHALL award 20 XP and update the Streak counter.
7. THE App SHALL suppress the Night Review Takeover if the user has already completed it for the current day.

---

### Requirement 9: Weekly Intelligence Report

**User Story:** As a user who wants to understand my gut health trends, I want a weekly summary of my food-symptom patterns, so that I can make informed decisions about my diet.

#### Acceptance Criteria

1. THE App SHALL generate a Weekly_Report every Monday at 08:00 local time covering the previous Monday through Sunday.
2. THE Weekly_Report SHALL include: top 3 foods correlated with positive symptoms, top 3 foods correlated with negative symptoms, average daily Gut_Score, total XP earned, Streak length, and hydration compliance percentage.
3. THE Pattern_Engine SHALL identify at least one personal food-symptom correlation per week once the user has 14 or more days of Check_In data.
4. THE Weekly_Report SHALL be rendered as a shareable card image (PNG, 1080×1920 px) that the user can download to their device or share via the Web Share API.
5. THE Weekly_Report SHALL be generated entirely on-device using Local_Store data and SHALL NOT require an internet connection.
6. WHEN the user views the Weekly_Report, THE App SHALL award 10 XP.
7. THE App SHALL retain Weekly_Reports in the Local_Store for a minimum of 12 weeks.

---

### Requirement 10: Social Accountability System

**User Story:** As a user who is motivated by social pressure, I want a one-on-one accountability buddy, so that I stay consistent with my gut health habits through friendly competition.

#### Acceptance Criteria

1. THE App SHALL allow the user to invite exactly one Buddy via a shareable deep link or 6-digit invite code.
2. WHEN both users accept the Buddy connection, THE App SHALL display each user's current Streak and weekly Gut_Score average on a shared accountability screen.
3. WHEN the user's Buddy completes a Check_In, THE Service_Worker SHALL deliver a Web Push notification to the user within 60 seconds.
4. WHEN the user's Streak exceeds their Buddy's Streak by 3 or more days, THE App SHALL display a competitive nudge message on the home screen.
5. THE App SHALL allow the user to send one pre-defined encouragement message to their Buddy per day from a set of at least 10 options.
6. IF the user's Buddy has not completed a Check_In in 24 hours, THEN THE App SHALL prompt the user to send a nudge to their Buddy.
7. THE Social Accountability System SHALL only share Streak count and weekly Gut_Score average with the Buddy — no meal details, symptoms, or conversation history SHALL be shared without explicit user consent.
8. THE App SHALL allow the user to disconnect from their Buddy at any time, which SHALL immediately remove all shared data visibility.

---

### Requirement 11: India-First Food Database

**User Story:** As an Indian user, I want a food database that understands my diet, so that I can log meals accurately without searching for Western substitutes.

#### Acceptance Criteria

1. THE Food_Database SHALL contain a minimum of 500 Indian food items at launch, covering North Indian, South Indian, East Indian, West Indian, and street food categories.
2. EVERY food item in the Food_Database SHALL have a Gut_Impact_Score between 1 and 10, where 1 is most harmful and 10 is most beneficial to gut health.
3. THE Food_Database SHALL NOT use calorie count as a primary metric; Gut_Impact_Score SHALL be the primary rating displayed to users.
4. THE Food_Database SHALL support search in English and transliterated Hindi (e.g., "dal makhani", "poha", "idli").
5. WHEN the user searches for a food item, THE App SHALL return results within 300 milliseconds using the Local_Store index.
6. THE Food_Database SHALL include preparation-method variants for common foods (e.g., "fried poha" vs "steamed poha") with distinct Gut_Impact_Scores.
7. THE App SHALL allow the user to submit a food item not found in the Food_Database, which SHALL be stored locally in the Local_Store and flagged for future database inclusion.
8. THE Food_Database SHALL be bundled with the PWA at install time via the Service_Worker cache and SHALL function fully offline.
9. WHEN a Food_Database update is available, THE Service_Worker SHALL download and apply it in the background without interrupting the user.

---

### Requirement 12: Computer Vision Food Scanner

**User Story:** As a user who finds text search tedious, I want to photograph my meal and have the app identify the food, so that logging is fast and frictionless.

#### Acceptance Criteria

1. THE Food_Scanner SHALL identify Indian food items from a camera image using an on-device TFLite model executed via TensorFlow.js (WebGL backend) in the Browser, without sending image data to a remote server.
2. THE Food_Scanner SHALL access the device camera using the Browser MediaDevices API (getUserMedia) and SHALL function in Chrome, Firefox, and Safari subject to the user granting camera permission.
3. THE Food_Scanner SHALL support recognition of at least 100 Indian food categories at launch.
4. WHEN the user captures a food image, THE Food_Scanner SHALL return the top 3 food matches with confidence scores within 3 seconds on devices where TensorFlow.js WebGL inference is available.
5. WHEN the Food_Scanner confidence score for the top match is below 60%, THE App SHALL display all 3 candidates and prompt the user to confirm the correct item.
6. WHEN the Food_Scanner confidence score for the top match is 60% or above, THE App SHALL pre-fill the Check_In food field with the top match and allow the user to confirm or change it.
7. THE Food_Scanner SHALL function without an internet connection, as all model inference runs in the Browser via TensorFlow.js.
8. THE Food_Scanner model SHALL be updatable independently of the App via the Service_Worker cache update mechanism.
9. THE App SHALL never store food images beyond the current scanning session; image data SHALL be discarded from memory immediately after classification.

---

### Requirement 13: ML Pattern Recognition Engine

**User Story:** As a user who wants personalised insights, I want the app to learn which foods trigger my symptoms, so that I receive recommendations tailored to my body rather than generic advice.

#### Acceptance Criteria

1. THE Pattern_Engine SHALL run entirely in the Browser and SHALL NOT transmit raw user data to any external server.
2. THE Pattern_Engine SHALL begin generating personal food-symptom correlations after the user has logged a minimum of 14 Check_Ins.
3. WHEN the Pattern_Engine identifies a food-symptom correlation with a confidence of 70% or above, THE App SHALL surface the insight in the Weekly_Report and in the Symptom_Companion context.
4. THE Pattern_Engine SHALL re-evaluate correlations after every 7 new Check_Ins and update stored insights accordingly in the Local_Store.
5. THE Pattern_Engine SHALL distinguish between short-term correlations (same-day) and delayed correlations (next-day symptoms) when analysing food-symptom pairs.
6. WHEN the user deletes their data, THE Pattern_Engine SHALL purge all learned correlations from the Local_Store within 5 seconds.
7. THE App SHALL display a plain-language explanation of each Pattern_Engine insight, avoiding statistical jargon.

---

### Requirement 14: Gamification Engine

**User Story:** As a user motivated by progress and rewards, I want a clear XP and levelling system, so that healthy habits feel like a game I want to keep playing.

#### Acceptance Criteria

1. THE App SHALL award XP for the following actions at the specified rates: Morning Intent completion (20 XP), meal Check_In completion (15 XP), water target met (25 XP), movement session completed (15 XP), Night Review completed (20 XP), Takeover responded to without snooze (10 XP).
2. THE App SHALL maintain a cumulative XP total in the Local_Store that is never decremented by user actions.
3. WHEN the user's cumulative XP reaches an Evolution_Stage threshold, THE App SHALL trigger the Creature evolution sequence within 2 seconds of the XP update.
4. THE App SHALL define at least 20 badges across categories: consistency (streak-based), nutrition (food quality), social (buddy interactions), and exploration (new foods logged).
5. WHEN the user earns a badge, THE App SHALL display a full-screen badge unlock animation rendered via lottie-web and award the badge's associated XP bonus.
6. THE App SHALL display the user's current level, XP progress to the next level, active Streak, and total badges on the home screen.
7. WHEN the user's Streak reaches 7, 30, 60, and 100 days, THE App SHALL award a milestone badge and unlock a new Creature accessory.
8. THE Streak SHALL be broken if the user fails to complete a Morning_Intent, at least one Check_In, and a Night Review on any calendar day in the user's local timezone.

---

### Requirement 15: Offline-First Architecture and Data Privacy

**User Story:** As a user in India with unreliable connectivity, I want the app to work fully offline, so that I never lose data or functionality due to network issues.

#### Acceptance Criteria

1. THE App SHALL store all user data exclusively in the Local_Store (IndexedDB via Dexie.js or equivalent) by default, with cloud sync as an opt-in feature.
2. THE App SHALL function with full feature parity in offline mode, with the exception of the Symptom_Companion's AI responses (which fall back to the rule-based engine per Requirement 6).
3. WHEN the user enables cloud sync, THE Sync_Engine SHALL encrypt all data using AES-256 before transmission, using the Web Crypto API for encryption operations.
4. THE App SHALL never sell, share, or transmit user health data to third parties without explicit, per-purpose user consent.
5. WHEN the user requests data deletion, THE App SHALL permanently delete all Local_Store data within 10 seconds and confirm deletion to the user.
6. THE App SHALL display a plain-language privacy summary during onboarding, before any data is collected.
7. THE Local_Store SHALL use the Web Crypto API to encrypt sensitive data at rest within IndexedDB, protecting user data in the browser environment.
8. THE App SHALL be installable as a PWA via a web app manifest, enabling home screen installation on supported browsers without requiring an App Store or Play Store.
9. THE Service_Worker SHALL cache all App assets and Food_Database data at install time, enabling full offline operation after the first load.
10. WHEN the App is updated, THE Service_Worker SHALL apply the update and any Local_Store schema migrations without data loss and without requiring the user to re-enter historical data.
