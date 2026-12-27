# Allez!

A bouldering and fitness progression tracker: an ASP.NET Core API, a React web app and an offline-first Expo mobile app.

**Status:** the backend and web app are feature complete. The mobile app comes next.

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

## Run everything in Docker

```powershell
docker compose up --build
```

Open <http://localhost:3000>. The API documentation is at <http://localhost:8080/swagger>.

## Test

```powershell
dotnet test backend/Allez.sln
npm run check    # web: types, lint and tests
```

Integration tests need the database and storage running. They use a temporary database and bucket, and delete both afterwards.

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

## Backend structure

| Project | Responsibility |
|---|---|
| `Allez.Domain` | Entities and rules, with no dependencies |
| `Allez.Application` | Feature services, validators and interfaces |
| `Allez.Infrastructure` | EF Core, Identity, tokens and media storage |
| `Allez.Api` | Endpoints, middleware and configuration |
