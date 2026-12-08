using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.ExternalServices.Pagasa;

namespace SirGRAMS.Workers.Flood;

public sealed class FloodPollingWorker(
    IServiceScopeFactory scopeFactory,
    ILogger<FloodPollingWorker> logger) : BackgroundService
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromMinutes(15);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation("FloodPollingWorker started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await PollOnceAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Error polling PAGASA flood information.");
            }

            await Task.Delay(PollInterval, stoppingToken);
        }
    }

    private async Task PollOnceAsync(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var client = scope.ServiceProvider.GetRequiredService<IPagasaFloodClient>();
        var floodRepo = scope.ServiceProvider.GetRequiredService<IFloodRiskRepository>();
        var notifRepo = scope.ServiceProvider.GetRequiredService<IAlertNotificationRepository>();

        var basins = await client.GetFloodBasinsAsync(cancellationToken);
        if (basins.Count == 0)
        {
            logger.LogWarning("PAGASA flood scrape returned 0 river basins.");
            return;
        }

        var entities = basins.Select(b => FloodRisk.Create(
            b.BasinCode,
            b.BasinName,
            b.Status,
            b.RiskLevel,
            b.RainfallAdvisoryLevel,
            b.RainfallMmPerHr,
            b.SourceUrl,
            b.ObservedAt)).ToList();

        await floodRepo.UpsertRangeAsync(entities, cancellationToken);

        var highRiskAlerts = entities
            .Where(x => x.RiskLevel is "HIGH" or "CRITICAL")
            .Select(x => AlertNotification.Create(
                externalKey: $"flood:{x.BasinCode}:{x.RiskLevel}:{x.ObservedAt:yyyyMMdd}",
                title: $"NDRRMC FLOOD ALERT: {x.BasinName} River Basin",
                message: $"PAGASA status: {x.Status} ({x.RiskLevel} risk, {x.RainfallAdvisoryLevel} rainfall advisory).",
                hazardType: "Flood",
                severity: x.RiskLevel == "CRITICAL" ? "CRITICAL" : "WARNING",
                region: x.BasinName.ToUpperInvariant(),
                isNdrrmcAlert: true,
                createdAt: x.ObservedAt))
            .ToList();

        var createdAlerts = await notifRepo.AddIfNotExistsRangeAsync(highRiskAlerts, cancellationToken);
        logger.LogInformation(
            "Polled {BasinCount} PAGASA river basins; created {AlertCount} flood alerts.",
            entities.Count,
            createdAlerts);
    }
}
