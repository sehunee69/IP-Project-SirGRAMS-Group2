using Microsoft.AspNetCore.Mvc;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Floods.DTOs;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.ExternalServices.Pagasa;

namespace SirGRAMS.API.Controllers;

[ApiController]
[Route("api/floods")]
public sealed class FloodsController(
    IFloodRiskRepository floodRiskRepository,
    IAlertNotificationRepository notificationRepository,
    IPagasaFloodClient pagasaFloodClient) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<FloodRiskDto>>> GetAll(
        [FromQuery] string? riskLevel = null,
        CancellationToken cancellationToken = default)
    {
        var basins = await floodRiskRepository.GetAllAsync(riskLevel, cancellationToken);
        return Ok(basins.Select(FloodRiskDto.FromEntity).ToList());
    }

    [HttpPost("sync")]
    public async Task<ActionResult<object>> SyncFromPagasa(
        CancellationToken cancellationToken = default)
    {
        var scraped = await pagasaFloodClient.GetFloodBasinsAsync(cancellationToken);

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
        return Ok(new
        {
            syncedCount = entities.Count,
            alertsCreated,
            basins = updated.Select(FloodRiskDto.FromEntity).ToList()
        });
    }
}
