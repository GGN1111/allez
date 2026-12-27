using Allez.Application.Analytics;
using Allez.Application.Auth;
using Allez.Application.Gyms;
using Allez.Application.Logs;
using Allez.Application.Media;
using Allez.Application.Sync;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace Allez.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();
        services.AddScoped<AuthService>();
        services.AddScoped<IRefreshTokenService, RefreshTokenService>();
        services.AddScoped<GymService>();
        services.AddScoped<GymAdminService>();
        services.AddScoped<ChangeApplier>();
        services.AddScoped<LogService>();
        services.AddScoped<SyncService>();
        services.AddScoped<AnalyticsService>();
        services.AddScoped<MediaService>();
        services.AddScoped<MediaCleanup>();
        return services;
    }
}
