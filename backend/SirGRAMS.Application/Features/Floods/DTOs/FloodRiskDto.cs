using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Features.Floods.DTOs;

public sealed record FloodRiskDto(
    Guid Id,
    string BasinCode,
    string BasinName,
    string Status,
    string RiskLevel,
    string RainfallAdvisoryLevel,
    double? RainfallMmPerHr,
    string? SourceUrl,
    DateTimeOffset ObservedAt,
    DateTimeOffset UpdatedAt)
{
    public static FloodRiskDto FromEntity(FloodRisk entity) =>
        new(
            entity.Id,
            entity.BasinCode,
            entity.BasinName,
            entity.Status,
            entity.RiskLevel,
            entity.RainfallAdvisoryLevel,
            entity.RainfallMmPerHr,
            entity.SourceUrl,
            entity.ObservedAt,
            entity.UpdatedAt);
}
