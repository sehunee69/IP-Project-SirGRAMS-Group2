using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Notifications.DTOs;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Features.Notifications.Commands.SyncHighRiskNotifications;

public sealed record SyncHighRiskNotificationsResultDto(
    int CreatedCount,
    int TotalCount,
    List<AlertNotificationDto> Notifications);

public sealed record SyncHighRiskNotificationsCommand : IRequest<SyncHighRiskNotificationsResultDto>;

public sealed class SyncHighRiskNotificationsCommandHandler(
    IAlertNotificationRepository notificationRepository,
    IEarthquakeRepository earthquakeRepository,
    IVolcanoRepository volcanoRepository,
    ITyphoonRepository typhoonRepository,
    IFloodRiskRepository floodRiskRepository)
    : IRequestHandler<SyncHighRiskNotificationsCommand, SyncHighRiskNotificationsResultDto>
{
    public async Task<SyncHighRiskNotificationsResultDto> Handle(
        SyncHighRiskNotificationsCommand request,
        CancellationToken cancellationToken)
    {
        var candidates = new List<AlertNotification>();

        var earthquakes = await earthquakeRepository.GetRecentAsync(20, cancellationToken);
        foreach (var eq in earthquakes.Where(e => e.Magnitude >= 4.5))
        {
            var isCritical = eq.Magnitude >= 5.0;
            candidates.Add(AlertNotification.Create(
                externalKey: $"eq:{eq.Id}",
                title: isCritical
                    ? $"NDRRMC SEISMIC ALERT: M {eq.Magnitude:F1} Earthquake"
                    : $"M {eq.Magnitude:F1} Earthquake Advisory",
                message: $"{eq.LocationDescription} (Depth: {eq.DepthKm:F1} km). Expect aftershocks and check structural safety.",
                hazardType: "Earthquake",
                severity: isCritical ? "CRITICAL" : "WARNING",
                region: eq.LocationDescription,
                isNdrrmcAlert: isCritical,
                createdAt: eq.OccurredAt));
        }

        var volcanoes = await volcanoRepository.GetAllWithLatestBulletinAsync(cancellationToken);
        foreach (var (volcano, bulletin) in volcanoes)
        {
            if (bulletin is null || bulletin.AlertLevel < 1) continue;

            var isCritical = bulletin.AlertLevel >= 2;
            candidates.Add(AlertNotification.Create(
                externalKey: $"volcano:{volcano.Code}:L{bulletin.AlertLevel}:{bulletin.BulletinDate:yyyyMMdd}",
                title: isCritical
                    ? $"NDRRMC VOLCANO ALERT: {volcano.Name} (Level {bulletin.AlertLevel})"
                    : $"{volcano.Name} Volcano Advisory (Level {bulletin.AlertLevel})",
                message: $"{bulletin.AlertDescription}. Province: {volcano.Province}. Follow PHIVOLCS and local DRRMO advisories.",
                hazardType: "Volcano",
                severity: bulletin.AlertLevel >= 3 ? "CRITICAL" : bulletin.AlertLevel == 2 ? "WARNING" : "ADVISORY",
                region: volcano.Province.ToUpperInvariant(),
                isNdrrmcAlert: isCritical));
        }

        var typhoons = await typhoonRepository.GetActiveAsync(10, cancellationToken);
        foreach (var typhoon in typhoons)
        {
            var isCritical = typhoon.MaximumSustainedWindKph >= 118;
            candidates.Add(AlertNotification.Create(
                externalKey: $"typhoon:{typhoon.Id}:{typhoon.ObservedAt:yyyyMMddHH}",
                title: isCritical
                    ? $"NDRRMC TYPHOON EMERGENCY: Typhoon {typhoon.Name}"
                    : $"Typhoon {typhoon.Name} Advisory",
                message: $"Max sustained winds {Math.Round(typhoon.MaximumSustainedWindKph)} km/h (gusts {Math.Round(typhoon.GustinessKph)} km/h), moving {typhoon.MovementDirection} at {Math.Round(typhoon.MovementSpeedKph)} km/h.",
                hazardType: "Typhoon",
                severity: isCritical ? "CRITICAL" : "WARNING",
                region: $"{typhoon.Latitude:F1}°N, {typhoon.Longitude:F1}°E",
                isNdrrmcAlert: isCritical,
                createdAt: typhoon.ObservedAt));
        }

        var floods = await floodRiskRepository.GetAllAsync(cancellationToken: cancellationToken);
        foreach (var flood in floods.Where(f => f.RiskLevel is "MODERATE" or "HIGH" or "CRITICAL"))
        {
            var isCritical = flood.RiskLevel is "HIGH" or "CRITICAL";
            candidates.Add(AlertNotification.Create(
                externalKey: $"flood:{flood.BasinCode}:{flood.RiskLevel}:{flood.ObservedAt:yyyyMMdd}",
                title: isCritical
                    ? $"NDRRMC FLOOD ALERT: {flood.BasinName} River Basin"
                    : $"Flood Watch: {flood.BasinName} River Basin",
                message: $"PAGASA status: {flood.Status} ({flood.RiskLevel} risk, {flood.RainfallAdvisoryLevel} rainfall advisory).",
                hazardType: "Flood",
                severity: flood.RiskLevel == "CRITICAL" ? "CRITICAL" : flood.RiskLevel == "HIGH" ? "WARNING" : "ADVISORY",
                region: flood.BasinName.ToUpperInvariant(),
                isNdrrmcAlert: isCritical,
                createdAt: flood.ObservedAt));
        }

        var createdCount = await notificationRepository.AddIfNotExistsRangeAsync(
            candidates, cancellationToken);
        var latest = await notificationRepository.GetRecentAsync(limit: 50, cancellationToken: cancellationToken);

        return new SyncHighRiskNotificationsResultDto(
            createdCount,
            latest.Count,
            latest.Select(AlertNotificationDto.FromEntity).ToList());
    }
}
