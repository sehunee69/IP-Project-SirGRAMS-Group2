using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Floods.DTOs;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Features.Floods.Commands.SyncFloodRisks;

public sealed record FloodSyncResultDto(
    int SyncedCount,
    int AlertsCreated,
    List<FloodRiskDto> Basins);

public sealed record SyncFloodRisksCommand : IRequest<FloodSyncResultDto>;

public sealed class SyncFloodRisksCommandHandler(
    IFloodRiskRepository floodRiskRepository,
    IAlertNotificationRepository notificationRepository,
    IPagasaFloodService pagasaFloodService)
    : IRequestHandler<SyncFloodRisksCommand, FloodSyncResultDto>
{
    public async Task<FloodSyncResultDto> Handle(
        SyncFloodRisksCommand request,
        CancellationToken cancellationToken)
    {
        var scraped = await pagasaFloodService.GetFloodBasinsAsync(cancellationToken);

        var entities = scraped.Select(item => FloodRisk.Create(
            basinCode: item.BasinCode,
            basinName: item.BasinName,
            status: item.Status,
            riskLevel: item.RiskLevel,
            rainfallAdvisoryLevel: item.RainfallAdvisoryLevel,
            rainfallMmPerHr: item.RainfallMmPerHr,
            sourceUrl: item.SourceUrl,
            observedAt: item.ObservedAt)).ToList();

        await floodRiskRepository.UpsertRangeAsync(entities, cancellationToken);

        var highRiskAlerts = entities
            .Where(x => x.RiskLevel is "HIGH" or "CRITICAL")
            .Select(x => AlertNotification.Create(
                externalKey: $"flood:{x.BasinCode}:{x.RiskLevel}:{x.ObservedAt:yyyyMMdd}",
                title: $"NDRRMC FLOOD ALERT: {x.BasinName} River Basin",
                message: $"PAGASA status: {x.Status} ({x.RiskLevel} risk, {x.RainfallAdvisoryLevel} rainfall advisory). Residents in low-lying areas should prepare for possible evacuation.",
                hazardType: "Flood",
                severity: x.RiskLevel == "CRITICAL" ? "CRITICAL" : "WARNING",
                region: x.BasinName.ToUpperInvariant(),
                isNdrrmcAlert: true,
                createdAt: x.ObservedAt))
            .ToList();

        var alertsCreated = await notificationRepository.AddIfNotExistsRangeAsync(
            highRiskAlerts, cancellationToken);

        var updated = await floodRiskRepository.GetAllAsync(cancellationToken: cancellationToken);
        return new FloodSyncResultDto(
            entities.Count,
            alertsCreated,
            updated.Select(FloodRiskDto.FromEntity).ToList());
    }
}
