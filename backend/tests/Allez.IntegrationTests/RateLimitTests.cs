using System.Net;
using System.Net.Http.Json;

namespace Allez.IntegrationTests;

public sealed class StrictApiFactory : ApiFactory
{
    protected override int AuthRequestsPerMinute => 2;
}

public class RateLimitTests(StrictApiFactory factory) : IClassFixture<StrictApiFactory>
{
    [Fact]
    public async Task Auth_requests_over_the_limit_get_429()
    {
        var client = factory.CreateClient();
        HttpResponseMessage response = null!;
        // Six requests exceed the limit of two even if a new window starts part-way.
        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 6; i++)
        {
            response = await client.PostAsJsonAsync("/api/v1/auth/login", new { email = "a@b.c", password = "x" });
            statuses.Add(response.StatusCode);
        }

        Assert.Equal(HttpStatusCode.Unauthorized, statuses[0]);
        Assert.Contains(HttpStatusCode.TooManyRequests, statuses);
        await response.ReadDetailAsync();
    }
}
