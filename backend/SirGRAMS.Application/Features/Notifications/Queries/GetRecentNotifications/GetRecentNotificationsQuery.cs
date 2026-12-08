using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Notifications.DTOs;

namespace SirGRAMS.Application.Features.Notifications.Queries.GetRecentNotifications;

public sealed record GetRecentNotificationsQuery(
    bool UnreadOnly = false,
    string? Severity = null,
    int Limit = 50) : IRequest<List<AlertNotificationDto>>;

public sealed class GetRecentNotificationsQueryHandler(
    IAlertNotificationRepository notificationRepository)
    : IRequestHandler<GetRecentNotificationsQuery, List<AlertNotificationDto>>
{
    public async Task<List<AlertNotificationDto>> Handle(
        GetRecentNotificationsQuery request,
        CancellationToken cancellationToken)
    {
        var items = await notificationRepository.GetRecentAsync(
            request.UnreadOnly,
            request.Severity,
            Math.Clamp(request.Limit, 1, 200),
            cancellationToken);

        return items.Select(AlertNotificationDto.FromEntity).ToList();
    }
}
