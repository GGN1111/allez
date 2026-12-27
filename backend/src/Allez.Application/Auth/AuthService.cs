using Allez.Application.Common;
using Allez.Domain.Auth;

namespace Allez.Application.Auth;

public sealed class AuthService(
    IIdentityService identity,
    IAccessTokenGenerator accessTokens,
    IRefreshTokenService refreshTokens)
{
    public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        // The role is fixed here: nobody can register as an admin.
        var user = await identity.CreateAsync(
            request.Email.Trim(), request.Password, request.DisplayName.Trim(), Roles.User, ct);
        return await StartSessionAsync(user, ct);
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        // One message for every cause, so the response does not reveal which emails exist.
        var user = await identity.ValidateCredentialsAsync(request.Email.Trim(), request.Password)
            ?? throw new UnauthorizedException("Invalid email or password.");
        return await StartSessionAsync(user, ct);
    }

    public async Task<AuthResult> RefreshAsync(string rawToken, CancellationToken ct)
    {
        var refreshToken = await refreshTokens.RotateAsync(rawToken, ct);

        // Reload the user so role changes take effect at the next refresh.
        var user = await identity.FindAsync(refreshToken.UserId)
            ?? throw new UnauthorizedException("This account no longer exists.");
        return new AuthResult(accessTokens.Generate(user), refreshToken, user);
    }

    public Task LogoutAsync(string rawToken, CancellationToken ct) => refreshTokens.RevokeAsync(rawToken, ct);

    private async Task<AuthResult> StartSessionAsync(UserInfo user, CancellationToken ct) =>
        new(accessTokens.Generate(user), await refreshTokens.IssueAsync(user.Id, ct), user);
}
