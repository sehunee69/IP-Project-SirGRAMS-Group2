using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Typhoons.DTOs;

namespace SirGRAMS.Application.Features.Typhoons.Queries;

public sealed record GetTyphoonPositionQuery(Guid TyphoonId, DateTimeOffset At, bool IncludeSample)
    : IRequest<TyphoonPositionDto?>;

public sealed class GetTyphoonPositionQueryHandler(ITyphoonRepository repository)
    : IRequestHandler<GetTyphoonPositionQuery, TyphoonPositionDto?>
{
    public async Task<TyphoonPositionDto?> Handle(
        GetTyphoonPositionQuery request, CancellationToken cancellationToken)
    {
        var position = await repository.GetPositionAtAsync(
            request.TyphoonId, request.At, request.IncludeSample, cancellationToken);

        return position is null ? null : TyphoonPositionDto.FromPosition(position);
    }
}
