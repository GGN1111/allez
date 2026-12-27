using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;

namespace Allez.IntegrationTests;

public static class HttpExtensions
{
    /// <summary>Matches the API: enums are sent as names.</summary>
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    /// <summary>Sends a request, requires success and reads the body.</summary>
    public static async Task<T> SendAsync<T>(this HttpClient client, HttpMethod method, string url, object? body = null)
    {
        var response = await client.SendRawAsync(method, url, body);
        Assert.True(response.IsSuccessStatusCode,
            $"{method} {url}: {(int)response.StatusCode} {await response.Content.ReadAsStringAsync()}");
        return (await response.Content.ReadFromJsonAsync<T>(Json))!;
    }

    public static Task<HttpResponseMessage> SendRawAsync(
        this HttpClient client, HttpMethod method, string url, object? body = null) =>
        client.SendAsync(new HttpRequestMessage(method, url)
        {
            Content = body is null ? null : JsonContent.Create(body, body.GetType(), options: Json),
        });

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
