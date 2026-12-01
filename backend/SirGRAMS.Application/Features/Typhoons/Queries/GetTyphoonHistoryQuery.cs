using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Typhoons.DTOs;

namespace SirGRAMS.Application.Features.Typhoons.Queries;

public sealed record GetTyphoonHistoryQuery(
    DateOnly Date, Guid? TyphoonId, bool IncludeSample, int Limit)
    : IRequest<List<TyphoonPositionDto>>;

public sealed class GetTyphoonHistoryQueryHandler(ITyphoonRepository repository)
    : IRequestHandler<GetTyphoonHistoryQuery, List<TyphoonPositionDto>>
{
    public async Task<List<TyphoonPositionDto>> Handle(
        GetTyphoonHistoryQuery request, CancellationToken cancellationToken)
    {
        var philippineMidnight = new DateTimeOffset(
            request.Date.ToDateTime(TimeOnly.MinValue), TimeSpan.FromHours(8));
        var start = philippineMidnight.ToUniversalTime();
        var history = await repository.GetPositionsAsync(
            start, start.AddDays(1), request.TyphoonId, request.IncludeSample, request.Limit,
            cancellationToken);

        return history.Select(TyphoonPositionDto.FromPosition).ToList();
    }
}
