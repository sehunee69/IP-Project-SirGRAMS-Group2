using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Notifications.DTOs;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Features.Notifications.Commands.CreateNotification;

public sealed record CreateNotificationResult(
    bool Succeeded,
    string? Error,
    AlertNotificationDto? Notification);

public sealed record CreateNotificationCommand(
    string Title,
    string Message,
    string HazardType,
    string Severity,
    string Region,
    bool IsNdrrmcAlert = true) : IRequest<CreateNotificationResult>;

public sealed class CreateNotificationCommandHandler(
    IAlertNotificationRepository notificationRepository)
    : IRequestHandler<CreateNotificationCommand, CreateNotificationResult>
{
    private static readonly HashSet<string> AllowedSeverities = ["CRITICAL", "WARNING", "ADVISORY"];
    private static readonly HashSet<string> AllowedHazards = ["Earthquake", "Volcano", "Typhoon", "Flood", "General"];

    public async Task<CreateNotificationResult> Handle(
        CreateNotificationCommand request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Trim().Length < 3)
            return new CreateNotificationResult(false, "Title must be at least 3 characters.", null);

        if (string.IsNullOrWhiteSpace(request.Message) || request.Message.Trim().Length < 5)
            return new CreateNotificationResult(false, "Message must be at least 5 characters.", null);

        var severity = (request.Severity ?? string.Empty).Trim().ToUpperInvariant();
        if (!AllowedSeverities.Contains(severity))
            return new CreateNotificationResult(false, "Severity must be CRITICAL, WARNING, or ADVISORY.", null);

        var hazardType = (request.HazardType ?? "General").Trim();
        if (!AllowedHazards.Contains(hazardType))
            return new CreateNotificationResult(false, "HazardType must be Earthquake, Volcano, Typhoon, Flood, or General.", null);

        var entity = AlertNotification.Create(
            externalKey: $"manual:{Guid.NewGuid():N}",
            title: request.Title,
            message: request.Message,
            hazardType: hazardType,
            severity: severity,
            region: request.Region,
            isNdrrmcAlert: request.IsNdrrmcAlert || severity == "CRITICAL");

        await notificationRepository.AddAsync(entity, cancellationToken);
        return new CreateNotificationResult(true, null, AlertNotificationDto.FromEntity(entity));
    }
}
