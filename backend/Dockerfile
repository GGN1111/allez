FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
# Restore in its own layer, so code changes do not download packages again.
COPY Directory.Build.props Directory.Packages.props ./
COPY src/Allez.Domain/*.csproj src/Allez.Domain/
COPY src/Allez.Application/*.csproj src/Allez.Application/
COPY src/Allez.Infrastructure/*.csproj src/Allez.Infrastructure/
COPY src/Allez.Api/*.csproj src/Allez.Api/
RUN dotnet restore src/Allez.Api/Allez.Api.csproj
COPY src/ src/
RUN dotnet publish src/Allez.Api/Allez.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Allez.Api.dll"]
