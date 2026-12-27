using System.Threading.RateLimiting;

namespace Allez.Api.Common;

public static class RateLimits
{
    public const string Auth = "auth";

    /// <summary>Per IP and fairly loose, because a whole gym may share one Wi-Fi address. Lockout protects each account.</summary>
    public static IServiceCollection AddRateLimits(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(Auth, context =>
            {
                var permits = context.RequestServices.GetRequiredService<IConfiguration>()
                    .GetValue("RateLimiting:AuthRequestsPerMinute", 30);
                return RateLimitPartition.GetFixedWindowLimiter(
                    context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = TimeSpan.FromMinutes(1) });
            });
        });
}
