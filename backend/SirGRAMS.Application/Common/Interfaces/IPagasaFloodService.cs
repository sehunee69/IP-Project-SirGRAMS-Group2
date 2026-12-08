namespace SirGRAMS.Application.Common.Interfaces;

public sealed record PagasaFloodBasinData(
    string BasinCode,
    string BasinName,
    string Status,
    string RiskLevel,
    string RainfallAdvisoryLevel,
    double? RainfallMmPerHr,
    string? SourceUrl,
    DateTimeOffset ObservedAt);

public interface IPagasaFloodService
{
    Task<IReadOnlyList<PagasaFloodBasinData>> GetFloodBasinsAsync(
        CancellationToken cancellationToken = default);
}
