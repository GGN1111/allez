namespace Allez.Application.Auth;

/// <summary>Hides ASP.NET Core Identity from the application layer.</summary>
public interface IIdentityService
{
    /// <exception cref="Common.ConflictException">The email is already registered.</exception>
    Task<UserInfo> CreateAsync(string email, string password, string displayName, string role, CancellationToken ct);

    /// <summary>Returns null for an unknown email, a wrong password or a locked account.</summary>
    Task<UserInfo?> ValidateCredentialsAsync(string email, string password);
    Task<UserInfo?> FindAsync(Guid userId);
    Task<UserInfo?> UpdateProfileAsync(Guid userId, string displayName, Guid? homeGymId, CancellationToken ct);
    Task<int> CountUsersAsync(CancellationToken ct);
}

public interface IAccessTokenGenerator
{
    AccessToken Generate(UserInfo user);
}

public interface IRefreshTokenService
{
    Task<IssuedRefreshToken> IssueAsync(Guid userId, CancellationToken ct);
    Task<IssuedRefreshToken> RotateAsync(string rawToken, CancellationToken ct);
    Task RevokeAsync(string rawToken, CancellationToken ct);
}
