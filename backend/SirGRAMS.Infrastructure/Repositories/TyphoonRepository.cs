using System.Data;
using Microsoft.EntityFrameworkCore;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.Persistence.Context;

namespace SirGRAMS.Infrastructure.Repositories;

public sealed class TyphoonRepository(AppDbContext dbContext) : ITyphoonRepository
{
    public Task<List<Typhoon>> GetActiveAsync(
        int limit,
        CancellationToken cancellationToken)
    {
        return dbContext.Typhoons.AsNoTracking()
            .Where(typhoon => typhoon.IsActive)
            .OrderByDescending(typhoon => typhoon.ObservedAt)
            .ThenBy(typhoon => typhoon.ExternalId)
            .Take(limit)
            .ToListAsync(cancellationToken);
    }

    public Task<List<TyphoonPosition>> GetPositionsAsync(
        DateTimeOffset from,
        DateTimeOffset until,
        Guid? typhoonId,
        bool includeSample,
        int limit,
        CancellationToken cancellationToken)
    {
        return dbContext.TyphoonPositions.AsNoTracking()
            .Where(position => position.ObservedAt >= from && position.ObservedAt < until)
            .Where(position => typhoonId == null || position.TyphoonId == typhoonId)
            .Where(position => includeSample || !position.IsSample)
            .OrderBy(position => position.ObservedAt)
            .ThenBy(position => position.TyphoonId)
            .Take(limit)
            .ToListAsync(cancellationToken);
    }

    public Task<TyphoonPosition?> GetPositionAtAsync(
        Guid typhoonId,
        DateTimeOffset at,
        bool includeSample,
        CancellationToken cancellationToken)
    {
        var cutoff = at.ToUniversalTime();
        return dbContext.TyphoonPositions.AsNoTracking()
            .Where(position => position.TyphoonId == typhoonId && position.ObservedAt <= cutoff)
            .Where(position => includeSample || !position.IsSample)
            .OrderByDescending(position => position.ObservedAt)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task SaveActiveAdvisoriesAsync(
        IReadOnlyCollection<Typhoon> advisories,
        CancellationToken cancellationToken)
    {
        var pending = advisories.ToDictionary(advisory => advisory.ExternalId);
        var externalIds = pending.Keys.ToArray();

        await using var transaction = await dbContext.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);

        var stored = await dbContext.Typhoons
            .Where(typhoon => typhoon.IsActive || externalIds.Contains(typhoon.ExternalId))
            .ToListAsync(cancellationToken);

        foreach (var typhoon in stored)
        {
            if (pending.Remove(typhoon.ExternalId, out var advisory))
            {
                await SavePositionAsync(typhoon, advisory, cancellationToken);
            }
            else
            {
                typhoon.MarkInactive();
            }
        }

        foreach (var advisory in pending.Values)
        {
            dbContext.Typhoons.Add(advisory);
            dbContext.TyphoonPositions.Add(new TyphoonPosition(advisory.Id, advisory));
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private async Task SavePositionAsync(
        Typhoon current, Typhoon advisory, CancellationToken cancellationToken)
    {
        // Polls with no source timestamp would otherwise repeat the same position indefinitely.
        var sameObservation = advisory.ObservedAt == current.ObservedAt &&
            advisory.IsPollTimestamp == current.IsPollTimestamp;
        if (current.IsActive && current.HasSameDetails(advisory) &&
            (sameObservation || advisory.IsPollTimestamp))
            return;

        var position = await dbContext.TyphoonPositions.FindAsync(
            [current.Id, advisory.ObservedAt], cancellationToken);
        if (position is null)
            dbContext.TyphoonPositions.Add(new TyphoonPosition(current.Id, advisory));
        else
            position.UpdateDetails(advisory);

        if (!current.IsActive || current.IsPollTimestamp || advisory.ObservedAt >= current.ObservedAt)
            current.UpdateAdvisory(advisory);
    }
}
