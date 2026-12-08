using System.Text.Json;
using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.GoBag.DTOs;

namespace SirGRAMS.Application.Features.GoBag.Queries.GetUserGoBag;

public sealed record GetUserGoBagQuery(Guid UserId) : IRequest<GoBagStateDto>;

public sealed class GetUserGoBagQueryHandler(IUserGoBagRepository goBagRepository)
    : IRequestHandler<GetUserGoBagQuery, GoBagStateDto>
{
    public async Task<GoBagStateDto> Handle(
        GetUserGoBagQuery request,
        CancellationToken cancellationToken)
    {
        var record = await goBagRepository.GetByUserIdAsync(request.UserId, cancellationToken);
        if (record is null)
            return new GoBagStateDto([], DateTimeOffset.UtcNow);

        var items = JsonSerializer.Deserialize<List<string>>(record.CheckedItemIdsJson) ?? [];
        return new GoBagStateDto(items, record.UpdatedAt);
    }
}
