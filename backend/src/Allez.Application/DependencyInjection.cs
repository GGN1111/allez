using Allez.Application.Auth;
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
        return services;
    }
}
