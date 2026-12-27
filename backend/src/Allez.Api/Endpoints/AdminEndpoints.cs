using Allez.Api.Common;
using Allez.Application.Auth;
using Allez.Application.Common;
using Allez.Application.Gyms;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Allez.Api.Endpoints;

public sealed record AdminOverview(int UserCount);

public static class AdminEndpoints
{
    public static void MapAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/admin")
            .WithTags("Admin")
            .RequireAuthorization(AuthSetup.AdminPolicy)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        group.MapGet("/overview", async Task<Ok<AdminOverview>> (IIdentityService identity, CancellationToken ct) =>
                TypedResults.Ok(new AdminOverview(await identity.CountUsersAsync(ct))))
            .WithName("GetAdminOverview");

        MapGyms(group);
        MapWalls(group);
        MapProblems(group);
    }

    private static void MapGyms(RouteGroupBuilder group)
    {
        group.MapGet("/gyms", async Task<Ok<List<GymDto>>> (GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.GetGymsAsync(ct)))
            .WithName("AdminGetGyms");

        group.MapPost("/gyms", async Task<Ok<GymDto>> (GymInput input, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.CreateGymAsync(input, ct)))
            .Validate<GymInput>()
            .WithName("CreateGym");

        group.MapPut("/gyms/{id:guid}", async Task<Ok<GymDto>> (
                Guid id, GymInput input, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.UpdateGymAsync(id, input, ct)))
            .Validate<GymInput>()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("UpdateGym");
    }

    private static void MapWalls(RouteGroupBuilder group)
    {
        group.MapGet("/gyms/{gymId:guid}/walls", async Task<Ok<List<WallDto>>> (
                Guid gymId, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.GetWallsAsync(gymId, ct)))
            .WithName("AdminGetWalls");

        group.MapPost("/walls", async Task<Ok<WallDto>> (WallInput input, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.CreateWallAsync(input, ct)))
            .Validate<WallInput>()
            .WithName("CreateWall");

        group.MapPut("/walls/{id:guid}", async Task<Ok<WallDto>> (
                Guid id, WallInput input, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.UpdateWallAsync(id, input, ct)))
            .Validate<WallInput>()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("UpdateWall");

        group.MapPost("/walls/{id:guid}/reset", async Task<Ok<WallResetResult>> (
                Guid id, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.ResetWallAsync(id, ct)))
            .WithSummary("Archives every active problem on the wall.")
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("ResetWall");
    }

    private static void MapProblems(RouteGroupBuilder group)
    {
        group.MapGet("/problems", async Task<Ok<PagedResult<ProblemDto>>> (
                Guid? gymId, Guid? wallId, bool? archived, int? page, int? pageSize,
                GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.GetProblemsAsync(gymId, wallId, archived, page, pageSize, ct)))
            .WithName("AdminGetProblems");

        group.MapPost("/problems", async Task<Ok<ProblemDto>> (
                ProblemInput input, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.CreateProblemAsync(input, ct)))
            .Validate<ProblemInput>()
            .WithName("CreateProblem");

        group.MapPut("/problems/{id:guid}", async Task<Ok<ProblemDto>> (
                Guid id, ProblemInput input, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.UpdateProblemAsync(id, input, ct)))
            .Validate<ProblemInput>()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("UpdateProblem");

        group.MapPost("/problems/{id:guid}/archive", async Task<Ok<ProblemDto>> (
                Guid id, GymAdminService gyms, CancellationToken ct) =>
                TypedResults.Ok(await gyms.ArchiveProblemAsync(id, ct)))
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("ArchiveProblem");
    }
}
