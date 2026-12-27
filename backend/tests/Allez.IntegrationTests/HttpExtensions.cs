using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;

namespace Allez.IntegrationTests;

public static class HttpExtensions
{
    /// <summary>Checks that an error is ProblemDetails with a matching status, and returns its detail.</summary>
    public static async Task<string?> ReadDetailAsync(this HttpResponseMessage response)
    {
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal((int)response.StatusCode, problem!.Status);
        Assert.True(problem.Extensions.ContainsKey("traceId"));
        return problem.Detail;
    }
}
