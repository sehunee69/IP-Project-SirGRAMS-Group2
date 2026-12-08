using MediatR;
using SirGRAMS.Application.Common.Interfaces;

namespace SirGRAMS.Application.Features.Notifications.Commands.NotificationState;

public sealed record MarkNotificationReadCommand(Guid Id) : IRequest<bool>;

public sealed class MarkNotificationReadCommandHandler(
    IAlertNotificationRepository notificationRepository)
    : IRequestHandler<MarkNotificationReadCommand, bool>
{
    public Task<bool> Handle(MarkNotificationReadCommand request, CancellationToken cancellationToken) =>
        notificationRepository.MarkAsReadAsync(request.Id, cancellationToken);
}

public sealed record MarkAllNotificationsReadCommand : IRequest<int>;

public sealed class MarkAllNotificationsReadCommandHandler(
    IAlertNotificationRepository notificationRepository)
    : IRequestHandler<MarkAllNotificationsReadCommand, int>
{
    public Task<int> Handle(MarkAllNotificationsReadCommand request, CancellationToken cancellationToken) =>
        notificationRepository.MarkAllAsReadAsync(cancellationToken);
}

public sealed record DeleteNotificationCommand(Guid Id) : IRequest<bool>;

public sealed class DeleteNotificationCommandHandler(
    IAlertNotificationRepository notificationRepository)
    : IRequestHandler<DeleteNotificationCommand, bool>
{
    public Task<bool> Handle(DeleteNotificationCommand request, CancellationToken cancellationToken) =>
        notificationRepository.DeleteAsync(request.Id, cancellationToken);
}
