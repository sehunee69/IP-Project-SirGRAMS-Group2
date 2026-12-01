using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Common.Interfaces;

public interface ITyphoonRepository
{
    Task<List<Typhoon>> GetActiveAsync(
        int limit,
        CancellationToken cancellationToken);

    Task<List<TyphoonPosition>> GetPositionsAsync(
        DateTimeOffset from,
        DateTimeOffset until,
        Guid? typhoonId,
        bool includeSample,
        int limit,
        CancellationToken cancellationToken);

    Task<TyphoonPosition?> GetPositionAtAsync(
        Guid typhoonId,
        DateTimeOffset at,
        bool includeSample,
        CancellationToken cancellationToken);

    Task SaveActiveAdvisoriesAsync(
        IReadOnlyCollection<Typhoon> advisories,
        CancellationToken cancellationToken);
}
