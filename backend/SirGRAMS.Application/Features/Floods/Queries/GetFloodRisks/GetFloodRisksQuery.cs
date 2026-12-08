using MediatR;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Application.Features.Floods.DTOs;

namespace SirGRAMS.Application.Features.Floods.Queries.GetFloodRisks;

public sealed record GetFloodRisksQuery(string? RiskLevel = null) : IRequest<List<FloodRiskDto>>;

public sealed class GetFloodRisksQueryHandler(IFloodRiskRepository floodRiskRepository)
    : IRequestHandler<GetFloodRisksQuery, List<FloodRiskDto>>
{
    public async Task<List<FloodRiskDto>> Handle(
        GetFloodRisksQuery request,
        CancellationToken cancellationToken)
    {
        var basins = await floodRiskRepository.GetAllAsync(request.RiskLevel, cancellationToken);
        return basins.Select(FloodRiskDto.FromEntity).ToList();
    }
}
