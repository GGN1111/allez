using Allez.Api.Common;
using Allez.Application.Auth;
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
    }
}
