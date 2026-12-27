# Allez!

A bouldering and fitness progression tracker: an ASP.NET Core API, a React web app and an offline-first Expo mobile app.

**Status:** the backend is feature complete. The web and mobile apps come next.

## Run the backend

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Docker](https://www.docker.com/products/docker-desktop/).

```powershell
./scripts/setup-dev.ps1            # creates .env and user secrets; run again after pulling new settings
docker compose up -d db storage    # PostgreSQL on port 5433, S3-compatible storage on port 9000
dotnet run --project backend/src/Allez.Api
```

Open <http://localhost:5080/swagger>. The admin login is in `.env`.

To run everything in Docker instead, use `docker compose up --build` and open <http://localhost:8080/swagger>.

## Test

```powershell
dotnet test backend/Allez.sln
```

Integration tests need the database and storage running. They use a temporary database and bucket, and delete both afterwards.

`packages/api-client/openapi.json` is the contract the web and mobile clients are generated from. A test fails if the API changes without it. To accept a change:

```powershell
$env:UPDATE_OPENAPI = 1; dotnet test backend/Allez.sln --filter OpenApiTests; $env:UPDATE_OPENAPI = $null
```

## How offline sync works

The mobile app creates ids on the device, saves locally, and sends its changes to `POST /api/v1/sync` with the cursor from its last sync.

- The last edit to a row wins, based on when the user made it. A deletion always wins.
- The cursor is a per-user counter set by the server, so a wrong phone clock cannot cause missed changes.
- Each row is accepted or rejected on its own, and sending the same change twice is harmless.
- Web edits use the same write path, so they reach the phone too.

## Backend structure

| Project | Responsibility |
|---|---|
| `Allez.Domain` | Entities and rules, with no dependencies |
| `Allez.Application` | Feature services, validators and interfaces |
| `Allez.Infrastructure` | EF Core, Identity, tokens and media storage |
| `Allez.Api` | Endpoints, middleware and configuration |
