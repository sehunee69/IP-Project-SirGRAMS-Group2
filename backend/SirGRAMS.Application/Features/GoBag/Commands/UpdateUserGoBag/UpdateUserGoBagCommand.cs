using System.Text.Json;
using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.GoBag.DTOs;

namespace SirGRAMS.Application.Features.GoBag.Commands.UpdateUserGoBag;

public sealed record UpdateUserGoBagCommand(Guid UserId, List<string> CheckedItemIds)
    : IRequest<GoBagStateDto>;

public sealed class UpdateUserGoBagCommandHandler(IUserGoBagRepository goBagRepository)
    : IRequestHandler<UpdateUserGoBagCommand, GoBagStateDto>
{
    public async Task<GoBagStateDto> Handle(
        UpdateUserGoBagCommand request,
        CancellationToken cancellationToken)
    {
        var sanitized = (request.CheckedItemIds ?? [])
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Select(id => id.Trim())
            .Distinct()
            .Take(50)
            .ToList();

        var json = JsonSerializer.Serialize(sanitized);
        var record = await goBagRepository.UpsertAsync(request.UserId, json, cancellationToken);
        return new GoBagStateDto(sanitized, record.UpdatedAt);
    }
}
