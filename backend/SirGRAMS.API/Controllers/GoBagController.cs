using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SirGRAMS.Application.Features.GoBag.Commands.UpdateUserGoBag;
using SirGRAMS.Application.Features.GoBag.DTOs;
using SirGRAMS.Application.Features.GoBag.Queries.GetUserGoBag;

namespace SirGRAMS.API.Controllers;

public sealed record UpdateGoBagRequest(List<string> CheckedItemIds);

[ApiController]
[Route("api/gobag")]
[Authorize(Roles = "registered,admin")]
public sealed class GoBagController(ISender mediator) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<GoBagStateDto>> GetMyGoBag(
        CancellationToken cancellationToken = default)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        var result = await mediator.Send(new GetUserGoBagQuery(userId.Value), cancellationToken);
        return Ok(result);
    }

    [HttpPut]
    public async Task<ActionResult<GoBagStateDto>> UpdateMyGoBag(
        [FromBody] UpdateGoBagRequest request,
        CancellationToken cancellationToken = default)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        var result = await mediator.Send(
            new UpdateUserGoBagCommand(userId.Value, request.CheckedItemIds),
            cancellationToken);
        return Ok(result);
    }

    private Guid? GetCurrentUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(raw, out var id) ? id : null;
    }
}
