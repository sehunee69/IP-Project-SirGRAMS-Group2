namespace SirGRAMS.Infrastructure.ExternalServices.Pagasa.Models;

public sealed record PagasaFloodBasinResponse(
    string BasinCode,
    string BasinName,
    string Status,
    string RiskLevel,
    string RainfallAdvisoryLevel,
    double? RainfallMmPerHr,
    string? SourceUrl,
    DateTimeOffset ObservedAt);
