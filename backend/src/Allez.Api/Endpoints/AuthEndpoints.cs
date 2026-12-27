using Allez.Api.Common;
using Allez.Application.Auth;
using Allez.Application.Common;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Allez.Api.Endpoints;

/// <summary>RefreshToken is null for web clients, which receive it as a cookie instead.</summary>
public sealed record AuthResponse(
    string AccessToken, DateTimeOffset AccessTokenExpiresAt, string? RefreshToken, UserInfo User);

/// <summary>Sent by mobile only. Web clients rely on the cookie.</summary>
public sealed record RefreshRequest(string? RefreshToken);

public static class AuthEndpoints
{
    public const string RefreshCookie = "allez_refresh";
    public const string AuthPath = "/api/v1/auth";

    /// <summary>
    /// Web clients send "X-Client: web" and get the refresh token as an HttpOnly cookie, out of reach of scripts.
    /// Another site cannot send this header without a CORS preflight, so it also guards against CSRF.
    /// </summary>
    public const string ClientHeader = "X-Client";

    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup(AuthPath).WithTags("Auth").RequireRateLimiting(RateLimits.Auth);

        group.MapPost("/register", async Task<Ok<AuthResponse>> (
                RegisterRequest request, [FromHeader(Name = ClientHeader)] string? client,
                AuthService auth, HttpContext http, CancellationToken ct) =>
                Respond(http, client, await auth.RegisterAsync(request, ct)))
            .Validate<RegisterRequest>()
            .ProducesProblem(StatusCodes.Status409Conflict)
            .WithName("Register");

        group.MapPost("/login", async Task<Ok<AuthResponse>> (
                LoginRequest request, [FromHeader(Name = ClientHeader)] string? client,
                AuthService auth, HttpContext http, CancellationToken ct) =>
                Respond(http, client, await auth.LoginAsync(request, ct)))
            .Validate<LoginRequest>()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .WithName("Login");

        group.MapPost("/refresh", async Task<Ok<AuthResponse>> (
                [FromBody] RefreshRequest? request, [FromHeader(Name = ClientHeader)] string? client,
                AuthService auth, HttpContext http, CancellationToken ct) =>
            {
                var token = ReadToken(http, client, request)
                    ?? throw new UnauthorizedException("No refresh token was provided.");
                return Respond(http, client, await auth.RefreshAsync(token, ct));
            })
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .WithName("Refresh");

        // Anonymous on purpose: logging out must work after the access token has expired.
        group.MapPost("/logout", async Task<NoContent> (
                [FromBody] RefreshRequest? request, [FromHeader(Name = ClientHeader)] string? client,
                AuthService auth, HttpContext http, CancellationToken ct) =>
            {
                if (ReadToken(http, client, request) is { } token)
                    await auth.LogoutAsync(token, ct);
                if (IsWeb(client))
                    http.Response.Cookies.Delete(RefreshCookie, CookieOptions(expires: null));
                return TypedResults.NoContent();
            })
            .WithName("Logout");
    }

    private static Ok<AuthResponse> Respond(HttpContext http, string? client, AuthResult result)
    {
        var isWeb = IsWeb(client);
        if (isWeb)
            http.Response.Cookies.Append(
                RefreshCookie, result.RefreshToken.Value, CookieOptions(result.RefreshToken.ExpiresAt));

        http.Response.Headers.CacheControl = "no-store";
        return TypedResults.Ok(new AuthResponse(
            result.AccessToken.Value,
            result.AccessToken.ExpiresAt,
            isWeb ? null : result.RefreshToken.Value,
            result.User));
    }

    private static string? ReadToken(HttpContext http, string? client, RefreshRequest? request)
    {
        var token = IsWeb(client) ? http.Request.Cookies[RefreshCookie] : request?.RefreshToken;
        return string.IsNullOrWhiteSpace(token) ? null : token;
    }

    private static bool IsWeb(string? client) => string.Equals(client, "web", StringComparison.OrdinalIgnoreCase);

    private static CookieOptions CookieOptions(DateTimeOffset? expires) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = AuthPath,
        Expires = expires,
    };
}
