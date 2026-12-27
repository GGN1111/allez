using System.Net;
using System.Net.Http.Json;
using Allez.Api.Endpoints;
using Allez.Application.Auth;
using Allez.Domain.Auth;
using Microsoft.EntityFrameworkCore;

namespace Allez.IntegrationTests;

public class AuthTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private Task<HttpResponseMessage> LoginAsync(string email, string password = ApiFactory.Password) =>
        _client.PostAsJsonAsync("/api/v1/auth/login", new { email, password });

    private Task<HttpResponseMessage> RefreshAsync(string? refreshToken) =>
        _client.PostAsJsonAsync("/api/v1/auth/refresh", new { refreshToken });

    [Fact]
    public async Task Registered_user_can_log_in_and_read_their_profile()
    {
        var email = ApiFactory.NewEmail();
        await factory.RegisterAsync(_client, email);

        var login = await (await LoginAsync(email.ToUpperInvariant())).Content.ReadFromJsonAsync<AuthResponse>();
        var me = await factory.CreateClient(login!.AccessToken).GetFromJsonAsync<UserInfo>("/api/v1/me");

        Assert.Equal((email, "Alex"), (me!.Email, me.DisplayName));
        Assert.Equal([Roles.User], me.Roles);
    }

    [Fact]
    public async Task Parallel_registrations_with_one_email_create_one_account()
    {
        var body = new { email = ApiFactory.NewEmail(), password = ApiFactory.Password, displayName = "Alex" };

        var responses = await Task.WhenAll(
            Enumerable.Range(0, 5).Select(_ => _client.PostAsJsonAsync("/api/v1/auth/register", body)));

        Assert.Single(responses, r => r.StatusCode == HttpStatusCode.OK);
        Assert.Equal(4, responses.Count(r => r.StatusCode == HttpStatusCode.Conflict));
    }

    [Fact]
    public async Task Unknown_email_and_wrong_password_look_the_same()
    {
        var email = ApiFactory.NewEmail();
        await factory.RegisterAsync(_client, email);

        var wrongPassword = await LoginAsync(email, "wrong password");
        var unknownEmail = await LoginAsync(ApiFactory.NewEmail());

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);
        Assert.Equal(await wrongPassword.ReadDetailAsync(), await unknownEmail.ReadDetailAsync());
    }

    [Fact]
    public async Task Account_locks_after_five_wrong_passwords()
    {
        var email = ApiFactory.NewEmail();
        await factory.RegisterAsync(_client, email);
        for (var i = 0; i < 5; i++)
            await LoginAsync(email, "wrong password");

        Assert.Equal(HttpStatusCode.Unauthorized, (await LoginAsync(email)).StatusCode);
    }

    [Fact]
    public async Task Only_one_parallel_refresh_wins_and_the_session_survives()
    {
        var token = (await factory.RegisterAsync(_client)).RefreshToken;

        var responses = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => RefreshAsync(token)));

        var winner = Assert.Single(responses, r => r.StatusCode == HttpStatusCode.OK);
        Assert.Equal(4, responses.Count(r => r.StatusCode == HttpStatusCode.Unauthorized));
        var next = await winner.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.Equal(HttpStatusCode.OK, (await RefreshAsync(next!.RefreshToken)).StatusCode);
    }

    [Fact]
    public async Task Replaying_an_old_token_revokes_the_whole_family()
    {
        var stolen = await factory.RegisterAsync(_client);
        var current = await (await RefreshAsync(stolen.RefreshToken)).Content.ReadFromJsonAsync<AuthResponse>();
        // Age the rotation past the leeway instead of making the test wait.
        await factory.WithDbAsync(db => db.RefreshTokens
            .Where(t => t.UserId == stolen.User.Id && t.RevokedAt != null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, DateTimeOffset.UtcNow.AddMinutes(-1))));

        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(stolen.RefreshToken)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(current!.RefreshToken)).StatusCode);
    }

    [Fact]
    public async Task Logout_ends_the_session()
    {
        var auth = await factory.RegisterAsync(_client);

        var logout = await _client.PostAsJsonAsync("/api/v1/auth/logout", new { auth.RefreshToken });

        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await RefreshAsync(auth.RefreshToken)).StatusCode);
    }

    [Fact]
    public async Task Web_clients_get_the_refresh_token_only_as_a_protected_cookie()
    {
        var web = factory.CreateClient();
        web.DefaultRequestHeaders.Add(AuthEndpoints.ClientHeader, "web");

        var response = await web.PostAsJsonAsync("/api/v1/auth/register",
            new { email = ApiFactory.NewEmail(), password = ApiFactory.Password, displayName = "Alex" });

        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie")).ToLowerInvariant();
        Assert.Contains("httponly", cookie);
        Assert.Contains("secure", cookie);
        Assert.Contains("samesite=strict", cookie);
        Assert.Null((await response.Content.ReadFromJsonAsync<AuthResponse>())!.RefreshToken);

        // No body needed: the cookie alone refreshes, until logout clears it.
        Assert.Equal(HttpStatusCode.OK, (await web.PostAsync("/api/v1/auth/refresh", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await web.PostAsync("/api/v1/auth/logout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await web.PostAsync("/api/v1/auth/refresh", null)).StatusCode);
    }
}
