using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Common.Interfaces;

public interface IAlertNotificationRepository
{
    Task<IReadOnlyList<AlertNotification>> GetRecentAsync(
        bool unreadOnly = false,
        string? severity = null,
        int limit = 50,
        CancellationToken cancellationToken = default);

    Task<AlertNotification?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<bool> ExistsByExternalKeyAsync(
        string externalKey,
        CancellationToken cancellationToken = default);

    Task AddAsync(
        AlertNotification notification,
        CancellationToken cancellationToken = default);

    Task<int> AddIfNotExistsRangeAsync(
        IEnumerable<AlertNotification> notifications,
        CancellationToken cancellationToken = default);

    Task<bool> MarkAsReadAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<int> MarkAllAsReadAsync(
        CancellationToken cancellationToken = default);

    Task<bool> DeleteAsync(
        Guid id,
        CancellationToken cancellationToken = default);
}
