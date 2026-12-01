using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Typhoons.DTOs;

namespace SirGRAMS.Application.Features.Typhoons.Queries.GetActiveTyphoons;

public sealed class GetActiveTyphoonsQueryHandler(ITyphoonRepository repository)
    : IRequestHandler<GetActiveTyphoonsQuery, List<TyphoonDto>>
{
    public async Task<List<TyphoonDto>> Handle(
        GetActiveTyphoonsQuery request,
        CancellationToken cancellationToken)
    {
        var typhoons = await repository.GetActiveAsync(request.Limit, cancellationToken);

        return typhoons.Select(typhoon => new TyphoonDto(
            typhoon.Id,
            typhoon.ExternalId,
            typhoon.Name,
            typhoon.Latitude,
            typhoon.Longitude,
            typhoon.MaximumSustainedWindKph,
            typhoon.GustinessKph,
            typhoon.MovementSpeedKph,
            typhoon.MovementDirection,
            typhoon.ObservedAt,
            typhoon.IsSample)).ToList();
    }
}
