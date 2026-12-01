namespace SirGRAMS.Infrastructure.ExternalServices.Pagasa.Models;

public sealed record PagasaTyphoonResponse(
    string ExternalId,
    string Name,
    double Latitude,
    double Longitude,
    double MaximumSustainedWindKph,
    double GustinessKph,
    double MovementSpeedKph,
    string MovementDirection,
    DateTimeOffset ObservedAt,
    bool IsSample = false,
    bool IsPollTimestamp = false);
