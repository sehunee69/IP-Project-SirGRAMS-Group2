using SirGRAMS.Application.Common.Interfaces;

namespace SirGRAMS.Infrastructure.ExternalServices.Pagasa;

public sealed class PagasaFloodServiceAdapter(IPagasaFloodClient pagasaFloodClient) : IPagasaFloodService
{
    public async Task<IReadOnlyList<PagasaFloodBasinData>> GetFloodBasinsAsync(
        CancellationToken cancellationToken = default)
    {
        var scraped = await pagasaFloodClient.GetFloodBasinsAsync(cancellationToken);
        return scraped.Select(item => new PagasaFloodBasinData(
            item.BasinCode,
            item.BasinName,
            item.Status,
            item.RiskLevel,
            item.RainfallAdvisoryLevel,
            item.RainfallMmPerHr,
            item.SourceUrl,
            item.ObservedAt)).ToList();
    }
}
