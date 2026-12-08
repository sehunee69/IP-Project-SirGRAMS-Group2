using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SirGRAMS.Application.Features.Notifications.Commands.CreateNotification;
using SirGRAMS.Application.Features.Notifications.Commands.NotificationState;
using SirGRAMS.Application.Features.Notifications.Commands.SyncHighRiskNotifications;
using SirGRAMS.Application.Features.Notifications.DTOs;
using SirGRAMS.Application.Features.Notifications.Queries.GetRecentNotifications;

namespace SirGRAMS.API.Controllers;

public sealed record CreateAlertNotificationRequest(
    string Title,
    string Message,
    string HazardType,
    string Severity,
    string Region,
    bool IsNdrrmcAlert = true);

[ApiController]
[Route("api/notifications")]
public sealed class NotificationsController(ISender mediator) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<AlertNotificationDto>>> GetRecent(
        [FromQuery] bool unreadOnly = false,
        [FromQuery] string? severity = null,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(
            new GetRecentNotificationsQuery(unreadOnly, severity, limit),
            cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = "registered,admin")]
    public async Task<ActionResult<AlertNotificationDto>> Create(
        [FromBody] CreateAlertNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(
            new CreateNotificationCommand(
                request.Title,
                request.Message,
                request.HazardType,
                request.Severity,
                request.Region,
                request.IsNdrrmcAlert),
            cancellationToken);

        if (!result.Succeeded || result.Notification is null)
            return BadRequest(result.Error);

        return CreatedAtAction(nameof(GetRecent), new { id = result.Notification.Id }, result.Notification);
    }

    [HttpPost("sync-high-risk")]
    [Authorize(Roles = "registered,admin")]
    public async Task<ActionResult<SyncHighRiskNotificationsResultDto>> SyncHighRiskAlerts(
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(new SyncHighRiskNotificationsCommand(), cancellationToken);
        return Ok(result);
    }

    [HttpPatch("{id:guid}/read")]
    [Authorize(Roles = "registered,admin")]
    public async Task<IActionResult> MarkRead(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var updated = await mediator.Send(new MarkNotificationReadCommand(id), cancellationToken);
        return updated ? Ok(new { id, isRead = true }) : NotFound();
    }

    [HttpPatch("read-all")]
    [Authorize(Roles = "registered,admin")]
    public async Task<IActionResult> MarkAllRead(
        CancellationToken cancellationToken = default)
    {
        var updatedCount = await mediator.Send(new MarkAllNotificationsReadCommand(), cancellationToken);
        return Ok(new { updatedCount });
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "registered,admin")]
    public async Task<IActionResult> Delete(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var deleted = await mediator.Send(new DeleteNotificationCommand(id), cancellationToken);
        return deleted ? NoContent() : NotFound();
    }
}
