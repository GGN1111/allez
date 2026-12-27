# Allez!

A bouldering and fitness progression tracker: an ASP.NET Core API, a React web app and an offline-first Expo mobile app.

**Status:** backend foundation and authentication are done. Core features, web and mobile come next.

## Run the backend

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Docker](https://www.docker.com/products/docker-desktop/).

```powershell
./scripts/setup-dev.ps1          # once: creates .env and user secrets
docker compose up -d db          # PostgreSQL on port 5433
dotnet run --project backend/src/Allez.Api
```

Open <http://localhost:5080/swagger>. The admin login is in `.env`.

To run everything in Docker instead, use `docker compose up --build` and open <http://localhost:8080/swagger>.

## Test

```powershell
dotnet test backend/Allez.sln
```

Integration tests need the database running. They create a temporary database and drop it afterwards.

## Backend structure

| Project | Responsibility |
|---|---|
| `Allez.Domain` | Entities and rules, with no dependencies |
| `Allez.Application` | Feature services, validators and interfaces |
| `Allez.Infrastructure` | EF Core, Identity and token generation |
| `Allez.Api` | Endpoints, middleware and configuration |
