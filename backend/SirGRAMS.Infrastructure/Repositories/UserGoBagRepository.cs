using Microsoft.EntityFrameworkCore;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.Persistence.Context;

namespace SirGRAMS.Infrastructure.Repositories;

public sealed class UserGoBagRepository(AppDbContext dbContext) : IUserGoBagRepository
{
    public Task<UserGoBagState?> GetByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        dbContext.UserGoBagStates
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId, cancellationToken);

    public async Task<UserGoBagState> UpsertAsync(
        Guid userId,
        string checkedItemIdsJson,
        CancellationToken cancellationToken = default)
    {
        var record = await dbContext.UserGoBagStates
            .FirstOrDefaultAsync(x => x.UserId == userId, cancellationToken);

        if (record is null)
        {
            record = UserGoBagState.Create(userId, checkedItemIdsJson);
            await dbContext.UserGoBagStates.AddAsync(record, cancellationToken);
        }
        else
        {
            record.UpdateItems(checkedItemIdsJson);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return record;
    }
}
