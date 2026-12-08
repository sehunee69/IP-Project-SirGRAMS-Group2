using Microsoft.EntityFrameworkCore;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.Persistence.Context;

namespace SirGRAMS.Infrastructure.Repositories;

public sealed class AppUserRepository(AppDbContext dbContext) : IAppUserRepository
{
    public Task<bool> ExistsByEmailAsync(
        string normalizedEmail,
        CancellationToken cancellationToken = default) =>
        dbContext.AppUsers
            .AsNoTracking()
            .AnyAsync(u => u.Email == normalizedEmail, cancellationToken);

    public Task<AppUser?> GetByEmailAsync(
        string normalizedEmail,
        CancellationToken cancellationToken = default) =>
        dbContext.AppUsers
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

    public Task<AppUser?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default) =>
        dbContext.AppUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == id, cancellationToken);

    public async Task AddAsync(
        AppUser user,
        CancellationToken cancellationToken = default)
    {
        await dbContext.AppUsers.AddAsync(user, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
