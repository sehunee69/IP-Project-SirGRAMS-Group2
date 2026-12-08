namespace SirGRAMS.Application.Features.GoBag.DTOs;

public sealed record GoBagStateDto(List<string> CheckedItemIds, DateTimeOffset UpdatedAt);
