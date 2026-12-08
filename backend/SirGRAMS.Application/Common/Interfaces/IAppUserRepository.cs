using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Common.Interfaces;

public interface IAppUserRepository
{
    Task<bool> ExistsByEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default);
    Task<AppUser?> GetByEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default);
    Task<AppUser?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task AddAsync(AppUser user, CancellationToken cancellationToken = default);
}
