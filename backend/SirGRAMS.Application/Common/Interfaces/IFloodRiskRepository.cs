using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Common.Interfaces;

public interface IFloodRiskRepository
{
    Task<IReadOnlyList<FloodRisk>> GetAllAsync(
        string? riskLevel = null,
        CancellationToken cancellationToken = default);

    Task<FloodRisk?> GetByBasinCodeAsync(
        string basinCode,
        CancellationToken cancellationToken = default);

    Task UpsertRangeAsync(
        IEnumerable<FloodRisk> incoming,
        CancellationToken cancellationToken = default);
}
