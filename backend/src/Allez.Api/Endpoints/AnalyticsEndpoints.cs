using System.Security.Claims;
using Allez.Api.Common;
using Allez.Application.Analytics;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Allez.Api.Endpoints;

public static class AnalyticsEndpoints
{
    public static void MapAnalyticsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/analytics")
            .WithTags("Analytics")
            .RequireAuthorization()
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapGet("/grade-pyramid", async Task<Ok<List<GradeSends>>> (
                DateOnly? from, DateOnly? to, ClaimsPrincipal user, AnalyticsService analytics, CancellationToken ct) =>
                TypedResults.Ok(await analytics.GetGradePyramidAsync(user.GetUserId(), from, to, ct)))
            .WithName("GetGradePyramid");

        group.MapGet("/send-rate", async Task<Ok<SendRateReport>> (
                DateOnly? from, DateOnly? to, ClaimsPrincipal user, AnalyticsService analytics, CancellationToken ct) =>
                TypedResults.Ok(await analytics.GetSendRateAsync(user.GetUserId(), from, to, ct)))
            .WithName("GetSendRate");

        group.MapGet("/volume", async Task<Ok<List<WeeklyVolume>>> (
                DateOnly? from, DateOnly? to, ClaimsPrincipal user, AnalyticsService analytics, CancellationToken ct) =>
                TypedResults.Ok(await analytics.GetVolumeAsync(user.GetUserId(), from, to, ct)))
            .WithSummary("Weekly totals. Defaults to the last 12 weeks.")
            .WithName("GetVolume");

        group.MapGet("/streaks", async Task<Ok<StreakReport>> (
                DateOnly? today, ClaimsPrincipal user, AnalyticsService analytics, CancellationToken ct) =>
                TypedResults.Ok(await analytics.GetStreaksAsync(user.GetUserId(), today, ct)))
            .WithSummary("Weeks in a row with a session or workout. Pass the user's local date as today.")
            .WithName("GetStreaks");
    }
}
