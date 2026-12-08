using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Features.Notifications.DTOs;

public sealed record AlertNotificationDto(
    Guid Id,
    string ExternalKey,
    string Title,
    string Message,
    string HazardType,
    string Severity,
    string Region,
    bool IsNdrrmcAlert,
    bool IsRead,
    DateTimeOffset? AcknowledgedAt,
    DateTimeOffset CreatedAt)
{
    public static AlertNotificationDto FromEntity(AlertNotification entity) =>
        new(
            entity.Id,
            entity.ExternalKey,
            entity.Title,
            entity.Message,
            entity.HazardType,
            entity.Severity,
            entity.Region,
            entity.IsNdrrmcAlert,
            entity.IsRead,
            entity.AcknowledgedAt,
            entity.CreatedAt);
}
