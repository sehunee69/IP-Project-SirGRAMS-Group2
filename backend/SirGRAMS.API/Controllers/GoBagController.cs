using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.Persistence.Context;

namespace SirGRAMS.API.Controllers;

public sealed record GoBagStateDto(List<string> CheckedItemIds, DateTimeOffset UpdatedAt);
public sealed record UpdateGoBagRequest(List<string> CheckedItemIds);

[ApiController]
[Route("api/gobag")]
[Authorize(Roles = "registered,admin")]
public sealed class GoBagController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<GoBagStateDto>> GetMyGoBag(
        CancellationToken cancellationToken = default)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        var record = await dbContext.UserGoBagStates
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId.Value, cancellationToken);

        if (record is null)
        {
            return Ok(new GoBagStateDto([], DateTimeOffset.UtcNow));
        }

        var items = JsonSerializer.Deserialize<List<string>>(record.CheckedItemIdsJson) ?? [];
        return Ok(new GoBagStateDto(items, record.UpdatedAt));
    }

    [HttpPut]
    public async Task<ActionResult<GoBagStateDto>> UpdateMyGoBag(
        [FromBody] UpdateGoBagRequest request,
        CancellationToken cancellationToken = default)
    {
        var userId = GetCurrentUserId();
        if (userId is null) return Unauthorized();

        var sanitized = (request.CheckedItemIds ?? [])
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Select(id => id.Trim())
            .Distinct()
            .Take(50)
            .ToList();

        var json = JsonSerializer.Serialize(sanitized);

        var record = await dbContext.UserGoBagStates
            .FirstOrDefaultAsync(x => x.UserId == userId.Value, cancellationToken);

        if (record is null)
        {
            record = UserGoBagState.Create(userId.Value, json);
            await dbContext.UserGoBagStates.AddAsync(record, cancellationToken);
        }
        else
        {
            record.UpdateItems(json);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(new GoBagStateDto(sanitized, record.UpdatedAt));
    }

    private Guid? GetCurrentUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(raw, out var id) ? id : null;
    }
}
