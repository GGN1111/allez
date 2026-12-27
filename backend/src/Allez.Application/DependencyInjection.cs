using Allez.Application.Auth;
using Allez.Application.Gyms;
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
        return services;
    }
}
