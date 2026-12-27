using Allez.Application.Media;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Allez.Infrastructure.Storage;

public sealed class MediaCleanupWorker(IServiceScopeFactory scopes, ILogger<MediaCleanupWorker> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var deleted = await scope.ServiceProvider.GetRequiredService<MediaCleanup>().RunAsync(stoppingToken);
                if (deleted > 0)
                    logger.LogInformation("Deleted {Count} unused media files.", deleted);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                // Storage may be down. The rows are unchanged, so the next run tries again.
                logger.LogError(ex, "Media cleanup failed.");
            }
        }
    }
}
