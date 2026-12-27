using Allez.Application.Auth;
using Allez.Domain.Auth;
using Allez.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Allez.Infrastructure.Persistence;

public static class DatabaseInitializer
{
    /// <summary>
    /// Applies migrations when Database:MigrateOnStartup is true, and creates the first admin
    /// when Seed:AdminEmail and Seed:AdminPassword are set. Registration can never create one.
    /// </summary>
    public static async Task InitializeDatabaseAsync(this IServiceProvider services, IConfiguration config)
    {
        await using var scope = services.CreateAsyncScope();
        var provider = scope.ServiceProvider;

        if (config.GetValue<bool>("Database:MigrateOnStartup"))
            await provider.GetRequiredService<AppDbContext>().Database.MigrateAsync();

        var email = config["Seed:AdminEmail"];
        var password = config["Seed:AdminPassword"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            return;

        if (await provider.GetRequiredService<UserManager<ApplicationUser>>().FindByEmailAsync(email) is not null)
            return;

        await provider.GetRequiredService<IIdentityService>()
            .CreateAsync(email, password, "Gym Admin", Roles.Admin, CancellationToken.None);
        provider.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(DatabaseInitializer))
            .LogInformation("Created the initial admin account.");
    }
}
