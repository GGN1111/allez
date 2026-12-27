using System.Net;
using System.Net.Http.Json;
using System.Text;
using Allez.Api.Endpoints;
using Allez.Application.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Allez.IntegrationTests;

public class AccessAndErrorTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string AdminUrl = "/api/v1/admin/overview";
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Admin_endpoint_refuses_anonymous_and_ordinary_users()
    {
        var user = await factory.RegisterAsync(_client);

        var anonymous = await _client.GetAsync(AdminUrl);
        var ordinary = await factory.CreateClient(user.AccessToken).GetAsync(AdminUrl);

        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, ordinary.StatusCode);
        await anonymous.ReadDetailAsync();
        await ordinary.ReadDetailAsync();
    }

    [Fact]
    public async Task Seeded_admin_can_use_the_admin_endpoint()
    {
        var login = await _client.PostAsJsonAsync("/api/v1/auth/login",
            new { email = ApiFactory.AdminEmail, password = ApiFactory.Password });
        var auth = await login.Content.ReadFromJsonAsync<AuthResponse>();

        var overview = await factory.CreateClient(auth!.AccessToken).GetFromJsonAsync<AdminOverview>(AdminUrl);

        Assert.True(overview!.UserCount >= 1);
    }

    [Fact]
    public async Task Tampered_token_is_refused()
    {
        var parts = (await factory.RegisterAsync(_client)).AccessToken.Split('.');
        var payload = Encoding.UTF8.GetString(System.Buffers.Text.Base64Url.DecodeFromChars(parts[1]));
        parts[1] = System.Buffers.Text.Base64Url.EncodeToString(
            Encoding.UTF8.GetBytes(payload.Replace("\"User\"", "\"Admin\"")));

        var response = await factory.CreateClient(string.Join('.', parts)).GetAsync(AdminUrl);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Invalid_input_lists_errors_by_field()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/register",
            new { email = "nope", password = "short", displayName = "" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.Equal(["displayName", "email", "password"], problem!.Errors.Keys.Order());
    }

    [Fact]
    public async Task Malformed_json_and_unknown_routes_return_problem_details()
    {
        var malformed = await _client.PostAsync("/api/v1/auth/login",
            new StringContent("{ nope", Encoding.UTF8, "application/json"));
        var unknown = await _client.GetAsync("/api/v1/nope");

        Assert.Equal(HttpStatusCode.BadRequest, malformed.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        await malformed.ReadDetailAsync();
        await unknown.ReadDetailAsync();
    }

    [Fact]
    public async Task Profile_update_changes_the_name_and_the_audit_timestamp()
    {
        var auth = await factory.RegisterAsync(_client);
        var client = factory.CreateClient(auth.AccessToken);

        var updated = await (await client.PatchAsJsonAsync("/api/v1/me", new { displayName = " Sam " }))
            .Content.ReadFromJsonAsync<UserInfo>();

        Assert.Equal("Sam", updated!.DisplayName);
        await factory.WithDbAsync(async db =>
        {
            var user = await db.Users.SingleAsync(u => u.Id == auth.User.Id);
            Assert.True(user.UpdatedAt > user.CreatedAt);
        });
    }

    [Theory]
    [InlineData("/health")]
    [InlineData("/swagger/v1/swagger.json")]
    public async Task Operational_endpoints_respond(string url) =>
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync(url)).StatusCode);

    [Fact]
    public async Task Migrations_match_the_model()
    {
        await factory.WithDbAsync(db =>
        {
            Assert.False(db.Database.HasPendingModelChanges());
            return Task.CompletedTask;
        });
    }
}
