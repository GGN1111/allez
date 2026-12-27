# Allez!

[![CI](https://github.com/GGN1111/allez/actions/workflows/ci.yml/badge.svg)](https://github.com/GGN1111/allez/actions/workflows/ci.yml)

A bouldering and fitness progression tracker: an ASP.NET Core API, a React web app and an offline-first Expo mobile app.

- **Climbers** log sessions, climbs and workouts, and see their progress by grade and week.
- **On the phone**, everything can be logged without a signal and syncs later. Scanning the QR label on a wall opens that problem.
- **Admins** manage gyms, walls and problems, print QR labels and moderate beta photos and videos.

| Part | Built with |
|---|---|
| API | .NET 10, EF Core, PostgreSQL, ASP.NET Core Identity, FluentValidation |
| Web | React, TypeScript, Vite, Tailwind, TanStack Query, Recharts |
| Mobile | React Native, Expo Router, SQLite |
| Tooling | npm workspaces, OpenAPI client generation, Docker, GitHub Actions |

## Screenshots

### Web

![Dashboard with the weekly streak, a wall of climbing sessions and workouts per week, and sends by grade](docs/screenshots/dashboard.jpg)

| Climbing session | Workout |
|---|---|
| ![One climbing session with its climbs, grades and attempts](docs/screenshots/session.jpg) | ![One workout with its sets and the plates for each weight](docs/screenshots/workout.jpg) |
| **Problems by wall** | **Gym admin** |
| ![Boulder problems of a gym, grouped by wall](docs/screenshots/problems.jpg) | ![Admin page to manage walls and problems and print QR labels](docs/screenshots/admin.jpg) |

### Mobile

| Home | Logging climbs | Logging sets |
|---|---|---|
| ![Home screen with this week's training, a button to start a session and recent sessions](docs/screenshots/mobile-climb.jpg) | ![Session screen with its climbs and one-tap buttons for flash, redpoint and project](docs/screenshots/mobile-session.jpg) | ![Workout screen with its sets, their plates and a form for the next set](docs/screenshots/mobile-workout.jpg) |

All with sample data. The mobile screens are the app's own code, rendered in a browser at phone size.

## Architecture

```mermaid
flowchart TB
  subgraph phone[Mobile app]
    direction LR
    screens["Screens<br/>(Expo Router)"] <--> sqlite[("SQLite<br/>on the phone")] <--> engine["Sync engine"]
  end
  web["Web app<br/>(React)"]

  subgraph api[ASP.NET Core API]
    direction LR
    endpoints["<b>Api</b><br/>endpoints, auth,<br/>rate limits"] --> application["<b>Application</b><br/>feature services,<br/>validation"]
    application --> domain["<b>Domain</b><br/>entities and rules"]
    infrastructure["<b>Infrastructure</b><br/>EF Core, Identity,<br/>S3 storage"] -. implements .-> application
  end

  phone -->|"POST /api/v1/sync"| api
  web -->|"JSON over HTTP"| api
  api --> db[("PostgreSQL")]
  api --> storage[("S3 storage<br/>(direct uploads)")]
```

Both apps use a TypeScript client generated from the API's OpenAPI contract, plus a small shared package for grades and dates.

### Decisions

| Decision | Reason |
|---|---|
| The phone reads and writes only its own database | Gyms often have a poor signal, so logging must never wait for the network |
| Sync uses a server counter, not timestamps, to find changes | A wrong phone clock cannot cause missed changes |
| The last edit wins, and a deletion always wins | Logs belong to one person, so merging individual fields is not worth the complexity |
| The API contract is a committed file, checked by a test | A breaking change shows up in review and fails the type check in both apps |
| Media goes straight to storage through signed URLs | Large videos do not pass through the API |
| Feature services instead of a mediator or repositories | EF Core already is a repository, and the extra layers would add no value here |

## Quick start with Docker

You need [Docker](https://www.docker.com/products/docker-desktop/) and the [.NET 10 SDK](https://dotnet.microsoft.com/download), which the setup script uses to store local secrets.

```powershell
git clone https://github.com/GGN1111/allez.git
cd allez
./scripts/setup-dev.ps1       # creates .env with random passwords
docker compose up --build
```

Open <http://localhost:3000>. The API documentation is at <http://localhost:8080/swagger>, and the admin login is in `.env`.

To work on the code, run each part on its own as described below.

## Run the backend

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Docker](https://www.docker.com/products/docker-desktop/).

```powershell
./scripts/setup-dev.ps1            # creates .env and user secrets; run again after pulling new settings
docker compose up -d db storage    # PostgreSQL on port 5433, S3-compatible storage on port 9000
dotnet run --project backend/src/Allez.Api
```

Open <http://localhost:5080/swagger>. The admin login is in `.env`.

## Run the web app

You need [Node.js 24](https://nodejs.org/). Keep the backend running, then:

```powershell
npm install        # also generates the API client
npm run dev:web
```

Open <http://localhost:5173>. Register to use it as a climber, or sign in with the admin login from `.env` to manage gyms.

## Run the mobile app

You need [Expo Go](https://expo.dev/go) on a phone in the same network. Run the backend with `dotnet run` as above, then:

```powershell
npm install
npm run dev:mobile
```

Scan the code in the terminal: with the Camera app on iOS, or inside Expo Go on Android. The dev server passes API calls on to your computer, so the phone needs no other setup. To use the API in Docker instead, run `$env:API_URL = "http://localhost:8080"` first.

A release build talks to the API directly and needs its address in `EXPO_PUBLIC_API_URL`.

## Test

```powershell
dotnet test backend/Allez.sln
npm run check    # web and mobile: types, lint and tests
```

Integration tests need the database and storage running. They use a temporary database and bucket, and delete both afterwards.

GitHub Actions runs all of this on every push to `main` and every pull request. It also bundles the mobile app for iOS and Android, and starts the full Docker stack and signs in through it.

`packages/api-client/openapi.json` is the contract the web and mobile clients are generated from. A test fails if the API changes without it. To accept a change:

```powershell
$env:UPDATE_OPENAPI = 1; dotnet test backend/Allez.sln --filter OpenApiTests; $env:UPDATE_OPENAPI = $null
npm run generate
```

## How offline sync works

The mobile app creates ids on the device, saves locally, and sends its changes to `POST /api/v1/sync` with the cursor from its last sync.

- The last edit to a row wins, based on when the user made it. A deletion always wins.
- The cursor is a per-user counter set by the server, so a wrong phone clock cannot cause missed changes.
- Each row is accepted or rejected on its own, and sending the same change twice is harmless.
- Web edits use the same write path, so they reach the phone too.

On the phone, screens read and write only the local SQLite database:

- An edited row is marked as waiting. That mark is the queue, so ten offline edits of one climb send only the latest state.
- It syncs at start, on return to the app, when the connection comes back, two seconds after an edit, on request, and from time to time in the background.
- An entry the server refuses stays on the phone with the reason, until the user corrects or deletes it.
- Each user has their own database file, so sharing a phone cannot mix up entries.
- An expired sign-in does not stop logging. The user only has to sign in again to sync.
- Gyms, problems and exercises are stored too, so scanning a label works without a signal.

## Web app

React, TypeScript, Tailwind, TanStack Query and Recharts, in `web/src`:

| Folder | Contents |
|---|---|
| `features` | One folder per area: dashboard, sessions, workouts, problems, profile, admin |
| `auth` | Session, sign-in pages and route guards |
| `components`, `lib` | Shared interface parts and helpers |

- API types and hooks are generated from the contract, so a breaking API change fails the type check.
- The access token stays in memory. The refresh token is an HttpOnly cookie that scripts cannot read.
- Route guards only decide what to show. The API enforces every permission.
- Photos and videos go straight from the browser to storage.

QR labels open `/p/{code}` on the address the web app is served from. For a real deployment, build the image with `--build-arg VITE_PUBLIC_URL=https://your-domain`, so labels printed from any address stay valid.

## Mobile app

React Native with Expo and Expo Router, in `mobile/src`:

| Folder | Contents |
|---|---|
| `app` | Screens. The file names are the routes |
| `db` | Local database and downloaded gym lists |
| `sync` | Sync engine, its triggers and the background task |
| `auth`, `components`, `lib` | Session, shared interface parts and helpers |

`packages/core` holds what both apps share: grades, hold colours, dates and error messages.

## Backend structure

| Project | Responsibility |
|---|---|
| `Allez.Domain` | Entities and rules, with no dependencies |
| `Allez.Application` | Feature services, validators and interfaces |
| `Allez.Infrastructure` | EF Core, Identity, tokens and media storage |
| `Allez.Api` | Endpoints, middleware and configuration |

## License

All rights reserved. You may read the code and run it privately to evaluate it. Commercial use, redistribution and derivative works need written permission. See [LICENSE](LICENSE).
