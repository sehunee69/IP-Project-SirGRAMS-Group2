using System.Globalization;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using SirGRAMS.Application.Features.Typhoons.DTOs;
using SirGRAMS.Application.Features.Typhoons.Queries;
using SirGRAMS.Application.Features.Typhoons.Queries.GetActiveTyphoons;

namespace SirGRAMS.API.Controllers;

[ApiController]
[Route("api/typhoons")]
public sealed class TyphoonsController(ISender mediator) : ControllerBase
{
    private static readonly string[] PositionTimestampFormats =
    [
        "yyyy-MM-dd'T'HH:mm:ss.FFFFFFF'Z'",
        "yyyy-MM-dd'T'HH:mm:ss.FFFFFFFzzz",
        "yyyy-MM-dd'T'HH:mm'Z'",
        "yyyy-MM-dd'T'HH:mmzzz"
    ];

    [HttpGet]
    public async Task<ActionResult<List<TyphoonDto>>> GetActive(
        [FromQuery] int limit = 10,
        CancellationToken cancellationToken = default)
    {
        var result = await mediator.Send(
            new GetActiveTyphoonsQuery(Math.Clamp(limit, 1, 100)), cancellationToken);

        return Ok(result);
    }

    [HttpGet("history")]
    public async Task<ActionResult<List<TyphoonPositionDto>>> GetHistory(
        [FromQuery] DateOnly? date,
        [FromQuery] Guid? typhoonId,
        [FromQuery] bool includeSample = false,
        [FromQuery] int limit = 100,
        CancellationToken cancellationToken = default)
    {
        if (date is null || date == DateOnly.MinValue || date == DateOnly.MaxValue)
            return BadRequest("Provide a date in YYYY-MM-DD format.");

        var positions = await mediator.Send(
            new GetTyphoonHistoryQuery(date.Value, typhoonId, includeSample, Math.Clamp(limit, 1, 500)),
            cancellationToken);
        return Ok(positions);
    }

    [HttpGet("{typhoonId:guid}/position")]
    public async Task<ActionResult<TyphoonPositionDto>> GetPosition(
        Guid typhoonId,
        [FromQuery] string? at,
        [FromQuery] bool includeSample = false,
        CancellationToken cancellationToken = default)
    {
        if (!DateTimeOffset.TryParseExact(at, PositionTimestampFormats, CultureInfo.InvariantCulture,
                DateTimeStyles.AssumeUniversal, out var timestamp))
            return BadRequest("Provide a timestamp such as 2026-12-01T06:00:00Z.");

        var position = await mediator.Send(
            new GetTyphoonPositionQuery(typhoonId, timestamp, includeSample), cancellationToken);
        return position is null ? NotFound() : Ok(position);
    }
}
