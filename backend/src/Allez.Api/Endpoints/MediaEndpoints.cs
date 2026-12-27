using System.Security.Claims;
using Allez.Api.Common;
using Allez.Application.Common;
using Allez.Application.Media;
using Allez.Domain.Media;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Allez.Api.Endpoints;

public static class MediaEndpoints
{
    public static void MapMediaEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1")
            .WithTags("Media")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        group.MapPost("/media/upload-url", async Task<Ok<UploadTicket>> (
                UploadRequest request, ClaimsPrincipal user, MediaService media, CancellationToken ct) =>
                TypedResults.Ok(await media.RequestUploadAsync(user.GetUserId(), request, ct)))
            .Validate<UploadRequest>()
            .WithSummary("Step 1: get a URL to upload the file straight to storage.")
            .WithName("RequestUpload");

        group.MapPost("/media/{id:guid}/complete", async Task<Ok<MediaDto>> (
                Guid id, ClaimsPrincipal user, MediaService media, CancellationToken ct) =>
                TypedResults.Ok(await media.CompleteUploadAsync(user.GetUserId(), id, ct)))
            .WithSummary("Step 2: confirm the upload. The file is checked before it becomes visible.")
            .ProducesProblem(StatusCodes.Status409Conflict)
            .WithName("CompleteUpload");

        group.MapDelete("/media/{id:guid}", async Task<NoContent> (
                Guid id, ClaimsPrincipal user, MediaService media, CancellationToken ct) =>
            {
                await media.DeleteAsync(user.GetUserId(), id, ct);
                return TypedResults.NoContent();
            })
            .WithName("DeleteMedia");

        group.MapPost("/media/{id:guid}/report", async Task<NoContent> (
                Guid id, ReportInput input, ClaimsPrincipal user, MediaService media, CancellationToken ct) =>
            {
                await media.ReportAsync(user.GetUserId(), id, input, ct);
                return TypedResults.NoContent();
            })
            .Validate<ReportInput>()
            .WithName("ReportMedia");

        group.MapGet("/climbs/{climbId:guid}/media", async Task<Ok<List<MediaDto>>> (
                Guid climbId, ClaimsPrincipal user, MediaService media, CancellationToken ct) =>
                TypedResults.Ok(await media.GetForClimbAsync(user.GetUserId(), climbId, ct)))
            .WithName("GetClimbMedia");

        group.MapGet("/problems/{problemId:guid}/media", async Task<Ok<List<MediaDto>>> (
                Guid problemId, MediaService media, CancellationToken ct) =>
                TypedResults.Ok(await media.GetForProblemAsync(problemId, ct)))
            .WithName("GetProblemMedia");

        var admin = app.MapGroup("/api/v1/admin/reports")
            .WithTags("Admin")
            .RequireAuthorization(AuthSetup.AdminPolicy)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        admin.MapGet("/", async Task<Ok<PagedResult<ReportDto>>> (
                ReportStatus? status, int? page, int? pageSize, MediaService media, CancellationToken ct) =>
                TypedResults.Ok(await media.GetReportsAsync(status ?? ReportStatus.Open, page, pageSize, ct)))
            .WithName("GetReports");

        admin.MapPost("/{id:guid}/resolve", async Task<NoContent> (
                Guid id, ReportResolution resolution, ClaimsPrincipal user, MediaService media, CancellationToken ct) =>
            {
                await media.ResolveReportAsync(user.GetUserId(), id, resolution.Decision, ct);
                return TypedResults.NoContent();
            })
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .WithName("ResolveReport");
    }
}
