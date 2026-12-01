using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Infrastructure.ExternalServices.Pagasa;
using TyphoonEntity = SirGRAMS.Domain.Entities.Typhoon;

namespace SirGRAMS.Workers.Typhoon;

public sealed class TyphoonPollingWorker(
    IPagasaTyphoonClient pagasaClient,
    IServiceScopeFactory scopeFactory,
    ILogger<TyphoonPollingWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(5));
        logger.LogInformation("Typhoon polling worker started.");

        try
        {
            do
            {
                try
                {
                    await PollAsync(stoppingToken);
                }
                catch (Exception exception) when (!stoppingToken.IsCancellationRequested)
                {
                    logger.LogError(exception, "Could not refresh PAGASA tropical cyclone advisories.");
                }
            }
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
        }
    }

    private async Task PollAsync(CancellationToken cancellationToken)
    {
        var responses = await pagasaClient.GetActiveTyphoonsAsync(cancellationToken);
        var advisories = responses.Select(response => new TyphoonEntity(
            response.ExternalId,
            response.Name,
            response.Latitude,
            response.Longitude,
            response.MaximumSustainedWindKph,
            response.GustinessKph,
            response.MovementSpeedKph,
            response.MovementDirection,
            response.ObservedAt,
            response.IsSample,
            response.IsPollTimestamp)).ToArray();

        await using var scope = scopeFactory.CreateAsyncScope();
        var repository = scope.ServiceProvider.GetRequiredService<ITyphoonRepository>();
        await repository.SaveActiveAdvisoriesAsync(advisories, cancellationToken);

        logger.LogInformation("Stored {Count} active tropical cyclone advisories.", advisories.Length);
    }
}
