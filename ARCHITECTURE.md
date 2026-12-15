# GymOS — System Architecture & Data Schema

## Layers

The app is split into four layers so that storage and AI can be swapped without touching UI code.

1. **UI layer** (`src/components`, `src/App.jsx`): React views. They read from and write to the data layer only through hooks and services, never directly from localStorage.
2. **Domain layer** (`src/engine`): pure functions with no React or storage imports. Progression (double progression, estimated 1RM, PR detection) and volume (hard sets per muscle vs. MEV/MAV/MRV) live here, so they are unit-testable.
3. **Data layer** (`src/data/repo.js`): a repository interface (`getState`, `saveWorkout`, `savePhoto`, `saveNutrition`, `addChatMessage`, and so on). The prototype implements it with localStorage. A Supabase or Firebase adapter implements the same methods.
4. **AI layer** (`src/ai/provider.js`): a provider interface (`analyzeImage`, `chat`). `MockProvider` returns realistic responses when no key is set. `ClaudeProvider` calls the Claude Messages API with image blocks and a context-injected system prompt built from the user's history.

## Data schema

Entities are stored as plain JSON. Ids are string UUIDs.

- **Exercise** (static knowledge base, `src/data/exercises.js`): `id`, `name`, `primaryMuscles[]`, `synergistMuscles[]`, `movementPattern`, `biomechanics`, `cues[]`, `repRange [min, max]`, `equipment`, `alternatives[]`.
- **Workout** (one per training day): `id`, `date` (YYYY-MM-DD), `title`, `startedAt`, `endedAt`, `exercises[]`, `bodyweightKg`, `notes`.
- **WorkoutExercise**: `id`, `exerciseId`, `sets[]`, `targetRepRange`, `targetWeightKg`, `targetReps`.
- **SetEntry**: `id`, `weightKg`, `reps`, `rpe` (6 to 10), `rir` (derived as 10 minus RPE), `completed` (boolean), `isWarmup`, `completedAt`, `isPR` (boolean).
- **Muscle volume** is derived, not stored. For each week, count completed non-warmup sets with RPE >= 7 (RIR <= 3) per muscle, with primary muscles counted at 1.0 and synergists at 0.5. The result is compared with the landmarks in `src/data/landmarks.js`.
- **PhotoLog**: `id`, `date`, `kind` (`physique` | `meal` | `equipment`), `dataUrl` (in the prototype; a Storage URL in production), `analysis` (structured AI output), `bodyFatEstimate`, `macros` (`kcal`, `proteinG`, `carbsG`, `fatG`), `createdAt`.
- **NutritionTarget**: `kcal`, `proteinG`, `carbsG`, `fatG`.
- **ChatMessage**: `id`, `role` (`user` | `assistant`), `content`, `attachments[]` (photo ids), `createdAt`.

## Progression model

Double progression is used. Each exercise has a rep range `[min, max]` and a weight increment (default 2.5 kg). Given the last session's sets for that exercise:

- If every working set reached `max` reps at the last weight with RPE <= 8, the target is the same weight plus one increment, at `min` reps.
- Otherwise the target keeps the weight and aims for the best reps plus one, capped at `max`.
- If the last session's RPE was 9.5 or higher on the top set, the target holds the weight to allow recovery.

Estimated 1RM uses Epley: `e1RM = weight * (1 + reps / 30)`. A PR is flagged when a set's e1RM exceeds the best e1RM previously recorded for that exercise.

## Volume landmarks

Values are hard sets per week per muscle, based on the Israetel framework (MEV = minimum effective, MAV = maximum adaptive, MRV = maximum recoverable). These are approximations and should be tuned per user. They are listed in `src/data/landmarks.js`.

## Extension path

To move to a backend, implement `repo.js` against Supabase tables that mirror the entities above, and store photos in Supabase Storage. To go live with AI, set `VITE_ANTHROPIC_API_KEY` (or proxy through an edge function so the key stays server-side) and the `ClaudeProvider` is selected automatically.
