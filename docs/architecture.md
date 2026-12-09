# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep routing and page composition in `src/App.tsx`, API construction in `src/api/client.ts`, and capability rendering in small components. Each capability view will request the appropriate relative `/api` route and expose loading, empty, success, and accessible error states.
- Logic tier decision: Keep Express routes thin and place validation and data behavior in explicit functions in `src/services/octofitService.ts`. Invalid requests will produce deliberate 4xx responses, while Mongoose validation errors and not-found cases must not become 500 responses.
- Data tier decision: Define required fields and references in Mongoose schemas. Seed representative stable demo records with upserts, preserve unrelated records, and reconcile the seeded Mona user's team membership.
- Activity tracking approach: Validate `userId` and `teamId` as well-formed ObjectIds and verify that both referenced records exist before creating an activity. Store the submitted user/team, type, and minutes; compute positive points and set `occurredAt`. Return 400 for malformed or incomplete input and 404 or another deliberate 4xx for missing references.
- Team management approach: Require a team name and mascot in the Mongoose schema and API service. Default members to an empty array, accept member ObjectIds, and preserve submitted name, mascot, and members in created and listed teams.
- Leaderboard approach: Aggregate activity points by team, sum them, sort highest first, and return `teamName`, `totalPoints`, and a 1-based `rank`. Teams without activities may be omitted or ranked with no points only if the final contract explicitly provides for that case.
- Workout suggestions approach: Find the user by the decoded email address and return 404 for an unknown user. Select workouts based on recent activity patterns or the user's fitness goal, and include a reason tied to matching endurance, strength, mobility, or recent activity.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Baseline: 4 of 5 tests fail because the User, Team, Activity, and Workout required-field validations are incomplete.
  - The seed/idempotency test passes; data implementation is complete when all five tests pass and seeded records remain stable across reruns.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Baseline: All 4 tests fail.
  - 501 responses from activity/team creation mean service validation is still a placeholder.
  - An empty leaderboard means aggregation is not implemented.
  - The wrong workout means user/activity-based recommendation logic is not implemented.
  - API implementation is complete when valid create/list requests succeed and invalid/missing references use deliberate 4xx responses.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Baseline: All 15 tests fail because capability components do not fetch, render, or state API results.
  - Implementation is complete when data requests run for the expected routes and loading, empty, success, and accessible error states pass.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Baseline: Passes.
  - Run after API changes to catch TypeScript and Mongoose typing issues.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Baseline: Passes.
  - Run after presentation changes to verify React/TypeScript compilation and Vite bundling.
