using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Common.Interfaces;

public interface IUserGoBagRepository
{
    Task<UserGoBagState?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<UserGoBagState> UpsertAsync(Guid userId, string checkedItemIdsJson, CancellationToken cancellationToken = default);
}
