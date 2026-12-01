using MediatR;
using SirGRAMS.Application.Features.Typhoons.DTOs;

namespace SirGRAMS.Application.Features.Typhoons.Queries.GetActiveTyphoons;

public sealed record GetActiveTyphoonsQuery(int Limit) : IRequest<List<TyphoonDto>>;
