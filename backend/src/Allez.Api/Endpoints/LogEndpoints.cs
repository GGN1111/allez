using System.Security.Claims;
using Allez.Api.Common;
using Allez.Application.Common;
using Allez.Application.Logs;
using Allez.Application.Sync;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Allez.Api.Endpoints;

/// <summary>Bodies are validated by ChangeApplier, the same code that validates offline changes.</summary>
public static class LogEndpoints
{
    public static void MapLogEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        MapSessions(group.MapGroup("").WithTags("Climbing"));
        MapWorkouts(group.MapGroup("").WithTags("Workouts"));

        group.MapPost("/sync", async Task<Ok<SyncResponse>> (
                SyncRequest request, ClaimsPrincipal user, SyncService sync, CancellationToken ct) =>
                TypedResults.Ok(await sync.SyncAsync(user.GetUserId(), request, ct)))
            .Validate<SyncRequest>()
            .WithSummary("Uploads offline changes and downloads everything new since the cursor.")
            .WithTags("Sync")
            .WithName("Sync");
    }

    private static void MapSessions(RouteGroupBuilder group)
    {
        group.MapGet("/sessions", async Task<Ok<PagedResult<SessionSummary>>> (
                int? page, int? pageSize, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.GetSessionsAsync(user.GetUserId(), page, pageSize, ct)))
            .WithName("GetSessions");

        group.MapGet("/sessions/{id:guid}", async Task<Ok<SessionDetail>> (
                Guid id, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.GetSessionAsync(user.GetUserId(), id, ct)))
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("GetSession");

        group.MapPost("/sessions", async Task<Ok<SessionDetail>> (
                SessionData data, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.SaveSessionAsync(user.GetUserId(), null, data, ct)))
            .ProducesValidationProblem()
            .WithName("CreateSession");

        group.MapPut("/sessions/{id:guid}", async Task<Ok<SessionDetail>> (
                Guid id, SessionData data, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.SaveSessionAsync(user.GetUserId(), id, data, ct)))
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("UpdateSession");

        group.MapDelete("/sessions/{id:guid}", async Task<NoContent> (
                Guid id, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
            {
                await logs.DeleteSessionAsync(user.GetUserId(), id, ct);
                return TypedResults.NoContent();
            })
            .WithSummary("Deletes the session and its climbs.")
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("DeleteSession");

        group.MapPost("/sessions/{id:guid}/climbs", async Task<Ok<ClimbDto>> (
                Guid id, ClimbInput input, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.AddClimbAsync(user.GetUserId(), id, input, ct)))
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("AddClimb");

        group.MapPut("/climbs/{id:guid}", async Task<Ok<ClimbDto>> (
                Guid id, ClimbInput input, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.UpdateClimbAsync(user.GetUserId(), id, input, ct)))
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("UpdateClimb");

        group.MapDelete("/climbs/{id:guid}", async Task<NoContent> (
                Guid id, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
            {
                await logs.DeleteClimbAsync(user.GetUserId(), id, ct);
                return TypedResults.NoContent();
            })
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("DeleteClimb");
    }

    private static void MapWorkouts(RouteGroupBuilder group)
    {
        group.MapGet("/exercises", async Task<Ok<List<ExerciseDto>>> (LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.GetExercisesAsync(ct)))
            .WithName("GetExercises");

        group.MapGet("/workouts", async Task<Ok<PagedResult<WorkoutSummary>>> (
                int? page, int? pageSize, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.GetWorkoutsAsync(user.GetUserId(), page, pageSize, ct)))
            .WithName("GetWorkouts");

        group.MapGet("/workouts/{id:guid}", async Task<Ok<WorkoutDetail>> (
                Guid id, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.GetWorkoutAsync(user.GetUserId(), id, ct)))
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("GetWorkout");

        group.MapPost("/workouts", async Task<Ok<WorkoutDetail>> (
                WorkoutData data, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.SaveWorkoutAsync(user.GetUserId(), null, data, ct)))
            .ProducesValidationProblem()
            .WithName("CreateWorkout");

        group.MapPut("/workouts/{id:guid}", async Task<Ok<WorkoutDetail>> (
                Guid id, WorkoutData data, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.SaveWorkoutAsync(user.GetUserId(), id, data, ct)))
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("UpdateWorkout");

        group.MapDelete("/workouts/{id:guid}", async Task<NoContent> (
                Guid id, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
            {
                await logs.DeleteWorkoutAsync(user.GetUserId(), id, ct);
                return TypedResults.NoContent();
            })
            .WithSummary("Deletes the workout and its sets.")
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("DeleteWorkout");

        group.MapPost("/workouts/{id:guid}/sets", async Task<Ok<WorkoutSetDto>> (
                Guid id, WorkoutSetInput input, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.AddSetAsync(user.GetUserId(), id, input, ct)))
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("AddWorkoutSet");

        group.MapPut("/workout-sets/{id:guid}", async Task<Ok<WorkoutSetDto>> (
                Guid id, WorkoutSetInput input, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
                TypedResults.Ok(await logs.UpdateSetAsync(user.GetUserId(), id, input, ct)))
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("UpdateWorkoutSet");

        group.MapDelete("/workout-sets/{id:guid}", async Task<NoContent> (
                Guid id, ClaimsPrincipal user, LogService logs, CancellationToken ct) =>
            {
                await logs.DeleteSetAsync(user.GetUserId(), id, ct);
                return TypedResults.NoContent();
            })
            .ProducesProblem(StatusCodes.Status404NotFound)
            .WithName("DeleteWorkoutSet");
    }
}
