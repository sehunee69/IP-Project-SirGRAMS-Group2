using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Notifications.DTOs;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.API.Controllers;

public sealed record CreateAlertNotificationRequest(
    string Title,
    string Message,
    string HazardType,
    string Severity,
    string Region,
    bool IsNdrrmcAlert = true);

[ApiController]
[Route("api/notifications")]
public sealed class NotificationsController(
    IAlertNotificationRepository notificationRepository,
    IEarthquakeRepository earthquakeRepository,
    IVolcanoRepository volcanoRepository,
    ITyphoonRepository typhoonRepository,
    IFloodRiskRepository floodRiskRepository) : ControllerBase
{
    private static readonly HashSet<string> AllowedSeverities = ["CRITICAL", "WARNING", "ADVISORY"];
    private static readonly HashSet<string> AllowedHazards = ["Earthquake", "Volcano", "Typhoon", "Flood", "General"];

    [HttpGet]
    public async Task<ActionResult<List<AlertNotificationDto>>> GetRecent(
        [FromQuery] bool unreadOnly = false,
        [FromQuery] string? severity = null,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var items = await notificationRepository.GetRecentAsync(
            unreadOnly, severity, Math.Clamp(limit, 1, 200), cancellationToken);
        return Ok(items.Select(AlertNotificationDto.FromEntity).ToList());
    }

    [HttpPost]
    [Authorize(Roles = "registered,admin")]
    public async Task<ActionResult<AlertNotificationDto>> Create(
        [FromBody] CreateAlertNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Trim().Length < 3)
            return BadRequest("Title must be at least 3 characters.");

        if (string.IsNullOrWhiteSpace(request.Message) || request.Message.Trim().Length < 5)
            return BadRequest("Message must be at least 5 characters.");

        var severity = (request.Severity ?? string.Empty).Trim().ToUpperInvariant();
        if (!AllowedSeverities.Contains(severity))
            return BadRequest("Severity must be CRITICAL, WARNING, or ADVISORY.");

        var hazardType = (request.HazardType ?? "General").Trim();
        if (!AllowedHazards.Contains(hazardType))
            return BadRequest("HazardType must be Earthquake, Volcano, Typhoon, Flood, or General.");

        var entity = AlertNotification.Create(
            externalKey: $"manual:{Guid.NewGuid():N}",
            title: request.Title,
            message: request.Message,
            hazardType: hazardType,
            severity: severity,
            region: request.Region,
            isNdrrmcAlert: request.IsNdrrmcAlert || severity == "CRITICAL");

        await notificationRepository.AddAsync(entity, cancellationToken);
        var dto = AlertNotificationDto.FromEntity(entity);
        return CreatedAtAction(nameof(GetRecent), new { id = dto.Id }, dto);
    }

    [HttpPost("sync-high-risk")]
    public async Task<ActionResult<object>> SyncHighRiskAlerts(
        CancellationToken cancellationToken = default)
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

        return Ok(new
        {
            createdCount,
            totalCount = latest.Count,
            notifications = latest.Select(AlertNotificationDto.FromEntity).ToList()
        });
    }

    [HttpPatch("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var updated = await notificationRepository.MarkAsReadAsync(id, cancellationToken);
        return updated ? Ok(new { id, isRead = true }) : NotFound();
    }

    [HttpPatch("read-all")]
    public async Task<IActionResult> MarkAllRead(
        CancellationToken cancellationToken = default)
    {
        var updatedCount = await notificationRepository.MarkAllAsReadAsync(cancellationToken);
        return Ok(new { updatedCount });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var deleted = await notificationRepository.DeleteAsync(id, cancellationToken);
        return deleted ? NoContent() : NotFound();
    }
}
