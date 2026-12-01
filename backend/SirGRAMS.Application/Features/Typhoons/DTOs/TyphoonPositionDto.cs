using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Application.Features.Typhoons.DTOs;

public sealed record TyphoonPositionDto(
    Guid TyphoonId,
    string Name,
    double Latitude,
    double Longitude,
    double MaximumSustainedWindKph,
    double GustinessKph,
    double MovementSpeedKph,
    string MovementDirection,
    DateTimeOffset ObservedAt,
    bool IsSample,
    bool IsPollTimestamp)
{
    public static TyphoonPositionDto FromPosition(TyphoonPosition position) =>
        new(
            position.TyphoonId,
            position.Name,
            position.Latitude,
            position.Longitude,
            position.MaximumSustainedWindKph,
            position.GustinessKph,
            position.MovementSpeedKph,
            position.MovementDirection,
            position.ObservedAt,
            position.IsSample,
            position.IsPollTimestamp);
}
