using System.Security.Claims;
using Allez.Api.Common;
using Allez.Application.Auth;
using Allez.Application.Common;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Allez.Api.Endpoints;

public static class ProfileEndpoints
{
    private const string AccountGone = "This account no longer exists.";

    public static void MapProfileEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/me")
            .WithTags("Profile")
            .RequireAuthorization()
            .ProducesProblem(StatusCodes.Status401Unauthorized);

        group.MapGet("/", async Task<Ok<UserInfo>> (ClaimsPrincipal principal, IIdentityService identity) =>
                TypedResults.Ok(await identity.FindAsync(principal.GetUserId())
                    ?? throw new UnauthorizedException(AccountGone)))
            .WithName("GetProfile");

        group.MapPut("/", async Task<Ok<UserInfo>> (
                UpdateProfileRequest request, ClaimsPrincipal principal, IIdentityService identity, CancellationToken ct) =>
                TypedResults.Ok(await identity.UpdateProfileAsync(
                        principal.GetUserId(), request.DisplayName.Trim(), request.HomeGymId, ct)
                    ?? throw new UnauthorizedException(AccountGone)))
            .Validate<UpdateProfileRequest>()
            .WithName("UpdateProfile");
    }
}
