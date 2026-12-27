using System.ComponentModel.DataAnnotations;

namespace Allez.Application.Auth;

public sealed class JwtOptions
{
    public const string Section = "Jwt";

    [Required] public string Issuer { get; init; } = "";
    [Required] public string Audience { get; init; } = "";

    /// <summary>HMAC-SHA256 needs at least 32 bytes. Supplied by user secrets or the environment, never committed.</summary>
    [Required, MinLength(32)] public string SigningKey { get; init; } = "";
    [Range(1, 60)] public int AccessTokenMinutes { get; init; } = 15;
    [Range(1, 90)] public int RefreshTokenDays { get; init; } = 30;
}
