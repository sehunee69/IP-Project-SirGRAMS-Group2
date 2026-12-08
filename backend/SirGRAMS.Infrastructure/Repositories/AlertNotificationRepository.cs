using Microsoft.EntityFrameworkCore;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.Persistence.Context;

namespace SirGRAMS.Infrastructure.Repositories;

public sealed class AlertNotificationRepository(AppDbContext dbContext) : IAlertNotificationRepository
{
    public async Task<IReadOnlyList<AlertNotification>> GetRecentAsync(
        bool unreadOnly = false,
        string? severity = null,
        int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.AlertNotifications.AsNoTracking();

        if (unreadOnly)
        {
            query = query.Where(x => !x.IsRead);
        }

        if (!string.IsNullOrWhiteSpace(severity))
        {
            var normalized = severity.Trim().ToUpperInvariant();
            query = query.Where(x => x.Severity == normalized);
        }

        return await query
            .OrderByDescending(x => x.IsNdrrmcAlert && !x.IsRead)
            .ThenByDescending(x => x.CreatedAt)
            .Take(Math.Clamp(limit, 1, 200))
            .ToListAsync(cancellationToken);
    }

    public Task<AlertNotification?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        return dbContext.AlertNotifications
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
    }

    public Task<bool> ExistsByExternalKeyAsync(
        string externalKey,
        CancellationToken cancellationToken = default)
    {
        return dbContext.AlertNotifications
            .AsNoTracking()
            .AnyAsync(x => x.ExternalKey == externalKey, cancellationToken);
    }

    public async Task AddAsync(
        AlertNotification notification,
        CancellationToken cancellationToken = default)
    {
        await dbContext.AlertNotifications.AddAsync(notification, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<int> AddIfNotExistsRangeAsync(
        IEnumerable<AlertNotification> notifications,
        CancellationToken cancellationToken = default)
    {
        var candidates = notifications.ToList();
        if (candidates.Count == 0) return 0;

        var keys = candidates.Select(x => x.ExternalKey).Distinct().ToList();
        var existingKeys = await dbContext.AlertNotifications
            .AsNoTracking()
            .Where(x => keys.Contains(x.ExternalKey))
            .Select(x => x.ExternalKey)
            .ToHashSetAsync(cancellationToken);

        var added = 0;
        foreach (var item in candidates)
        {
            if (existingKeys.Add(item.ExternalKey))
            {
                await dbContext.AlertNotifications.AddAsync(item, cancellationToken);
                added++;
            }
        }

        if (added > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        return added;
    }

    public async Task<bool> MarkAsReadAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var entity = await dbContext.AlertNotifications
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (entity is null) return false;

        entity.MarkAsRead();
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<int> MarkAllAsReadAsync(
        CancellationToken cancellationToken = default)
    {
        var unread = await dbContext.AlertNotifications
            .Where(x => !x.IsRead)
            .ToListAsync(cancellationToken);

        foreach (var item in unread)
        {
            item.MarkAsRead();
        }

        if (unread.Count > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        return unread.Count;
    }

    public async Task<bool> DeleteAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var entity = await dbContext.AlertNotifications
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (entity is null) return false;

        dbContext.AlertNotifications.Remove(entity);
        await dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }
}
