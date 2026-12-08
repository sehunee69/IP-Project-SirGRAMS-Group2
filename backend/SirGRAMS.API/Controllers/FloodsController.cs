using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SirGRAMS.Application.Features.Floods.Commands.SyncFloodRisks;
using SirGRAMS.Application.Features.Floods.DTOs;
using SirGRAMS.Application.Features.Floods.Queries.GetFloodRisks;

namespace SirGRAMS.API.Controllers;

[ApiController]
[Route("api/floods")]
public sealed class FloodsController(ISender mediator) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<FloodRiskDto>>> GetAll(
        [FromQuery] string? riskLevel = null,
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(new GetFloodRisksQuery(riskLevel), cancellationToken);
        return Ok(result);
    }

    [HttpPost("sync")]
    [Authorize(Roles = "registered,admin")]
    public async Task<ActionResult<FloodSyncResultDto>> SyncFromPagasa(
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(new SyncFloodRisksCommand(), cancellationToken);
        return Ok(result);
    }
}
