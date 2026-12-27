namespace Allez.Application.Auth;

public sealed record RegisterRequest(string Email, string Password, string DisplayName);

public sealed record LoginRequest(string Email, string Password);

public sealed record UpdateProfileRequest(string DisplayName, Guid? HomeGymId);

public sealed record UserInfo(
    Guid Id, string Email, string DisplayName, IReadOnlyList<string> Roles, Guid? HomeGymId = null);

public sealed record AccessToken(string Value, DateTimeOffset ExpiresAt);

/// <summary>Value is the raw token. This is the only time it exists outside the client.</summary>
public sealed record IssuedRefreshToken(Guid UserId, string Value, DateTimeOffset ExpiresAt);

public sealed record AuthResult(AccessToken AccessToken, IssuedRefreshToken RefreshToken, UserInfo User);
