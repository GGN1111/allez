using Allez.Application.Gyms;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Allez.Api.Endpoints;

public static class GymEndpoints
{
    public static void MapGymEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1")
            .WithTags("Gyms")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapGet("/gyms", async Task<Ok<List<GymDto>>> (GymService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.GetGymsAsync(ct)))
            .WithName("GetGyms");

        group.MapGet("/gyms/{gymId:guid}/walls", async Task<Ok<List<WallDto>>> (
                Guid gymId, GymService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.GetWallsAsync(gymId, ct)))
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("GetWalls");

        group.MapGet("/gyms/{gymId:guid}/problems", async Task<Ok<List<ProblemDto>>> (
                Guid gymId, GymService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.GetActiveProblemsAsync(gymId, ct)))
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("GetActiveProblems");

        group.MapGet("/problems/by-code/{shortCode}", async Task<Ok<ProblemDto>> (
                string shortCode, GymService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.GetByCodeAsync(shortCode, ct)))
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("GetProblemByCode");
    }
}
