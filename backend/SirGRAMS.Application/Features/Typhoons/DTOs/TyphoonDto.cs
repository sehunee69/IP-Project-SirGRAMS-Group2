namespace SirGRAMS.Application.Features.Typhoons.DTOs;

public sealed record TyphoonDto(
    Guid Id,
    string ExternalId,
    string Name,
    double Latitude,
    double Longitude,
    double MaximumSustainedWindKph,
    double GustinessKph,
    double MovementSpeedKph,
    string MovementDirection,
    DateTimeOffset ObservedAt,
    bool IsSample);
