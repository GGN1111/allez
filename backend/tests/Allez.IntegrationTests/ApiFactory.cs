using System.Net.Http.Headers;
using System.Net.Http.Json;
using Allez.Api.Endpoints;
using Allez.Infrastructure.Persistence;
using Allez.Infrastructure.Storage;
using Amazon.Runtime;
using Amazon.S3;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Npgsql;

namespace Allez.IntegrationTests;

/// <summary>
/// Runs the real API against a temporary PostgreSQL database and storage bucket, both deleted afterwards.
/// Servers and credentials come from environment variables (CI) or the API's user secrets (local).
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminEmail = "admin@test.local";
    public const string Password = "correct horse battery";

    private readonly string _database = $"allez_test_{Guid.NewGuid():N}";

    private string Bucket => _database.Replace('_', '-');

    protected virtual int AuthRequestsPerMinute => 10_000;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        var server = new ConfigurationBuilder()
            .AddUserSecrets<Program>()
            .AddEnvironmentVariables()
            .Build()
            .GetConnectionString("Default")
            ?? throw new InvalidOperationException("Run scripts/setup-dev.ps1 or set ConnectionStrings__Default.");

        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:Default",
            new NpgsqlConnectionStringBuilder(server) { Database = _database }.ConnectionString);
        builder.UseSetting("Jwt:SigningKey", "integration-tests-only-signing-key-0123456789");
        builder.UseSetting("Seed:AdminEmail", AdminEmail);
        builder.UseSetting("Seed:AdminPassword", Password);
        builder.UseSetting("Storage:Bucket", Bucket);
        builder.UseSetting("RateLimiting:AuthRequestsPerMinute", AuthRequestsPerMinute.ToString());
    }

    // The refresh cookie is Secure, so clients must use https for it to be sent back.
    public ApiFactory() => ClientOptions.BaseAddress = new Uri("https://localhost");

    public static string NewEmail() => $"{Guid.NewGuid():N}@test.local";

    public async Task<AuthResponse> RegisterAsync(HttpClient client, string? email = null)
    {
        var response = await client.PostAsJsonAsync("/api/v1/auth/register",
            new { email = email ?? NewEmail(), password = Password, displayName = "Alex" });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResponse>())!;
    }

    public HttpClient CreateClient(string accessToken)
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        return client;
    }

    public async Task<HttpClient> CreateUserClientAsync() =>
        CreateClient((await RegisterAsync(CreateClient())).AccessToken);

    public async Task<HttpClient> CreateAdminClientAsync()
    {
        var login = await CreateClient().PostAsJsonAsync("/api/v1/auth/login", new { email = AdminEmail, password = Password });
        login.EnsureSuccessStatusCode();
        return CreateClient((await login.Content.ReadFromJsonAsync<AuthResponse>())!.AccessToken);
    }

    public async Task WithDbAsync(Func<AppDbContext, Task> action)
    {
        await using var scope = Services.CreateAsyncScope();
        await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    public Task InitializeAsync() => WithDbAsync(db =>
    {
        // Guard against ever dropping the development database.
        Assert.Equal(_database, db.Database.GetDbConnection().Database);
        return Task.CompletedTask;
    });

    private async Task DeleteBucketAsync()
    {
        var options = Services.GetRequiredService<IOptions<StorageOptions>>().Value;
        Assert.Equal(Bucket, options.Bucket);
        using var s3 = new AmazonS3Client(
            new BasicAWSCredentials(options.AccessKey, options.SecretKey),
            new AmazonS3Config
            {
                ServiceURL = options.ServiceUrl, AuthenticationRegion = options.Region, ForcePathStyle = true,
            });
        foreach (var item in (await s3.ListObjectsV2Async(new() { BucketName = Bucket })).S3Objects ?? [])
            await s3.DeleteObjectAsync(Bucket, item.Key);
        await s3.DeleteBucketAsync(Bucket);
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await WithDbAsync(db => db.Database.EnsureDeletedAsync());
        await DeleteBucketAsync();
        await base.DisposeAsync();
    }
}
