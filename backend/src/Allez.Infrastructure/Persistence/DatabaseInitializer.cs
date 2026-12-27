using Allez.Application.Auth;
using Allez.Domain.Auth;
using Allez.Infrastructure.Identity;
using Allez.Infrastructure.Storage;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Allez.Infrastructure.Persistence;

public static class DatabaseInitializer
{
    /// <summary>
    /// Applies migrations when Database:MigrateOnStartup is true, and creates the first admin
    /// when Seed:AdminEmail and Seed:AdminPassword are set, and prepares local media storage. Registration can never create one.
    /// </summary>
    public static async Task InitializeDatabaseAsync(this IServiceProvider services, IConfiguration config)
    {
        await using var scope = services.CreateAsyncScope();
        var provider = scope.ServiceProvider;

        if (config.GetValue<bool>("Database:MigrateOnStartup"))
            await provider.GetRequiredService<AppDbContext>().Database.MigrateAsync();

        if (provider.GetRequiredService<IOptions<StorageOptions>>().Value.CreateBucketOnStartup)
            await CreateBucketAsync(provider);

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

    private static async Task CreateBucketAsync(IServiceProvider provider)
    {
        try
        {
            await provider.GetRequiredService<S3MediaStorage>().EnsureBucketExistsAsync();
        }
        catch (Exception ex)
        {
            // Only media needs storage, so the rest of the API should still start.
            provider.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(DatabaseInitializer))
                .LogWarning(ex, "Media storage is unavailable. Uploads will fail until it is running and the API restarts.");
        }
    }
}
