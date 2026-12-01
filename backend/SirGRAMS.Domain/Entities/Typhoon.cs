namespace SirGRAMS.Domain.Entities;

public sealed class Typhoon
{
    public Guid Id { get; private set; }
    public string ExternalId { get; private set; } = null!;
    public string Name { get; private set; } = null!;
    public double Latitude { get; private set; }
    public double Longitude { get; private set; }
    public double MaximumSustainedWindKph { get; private set; }
    public double GustinessKph { get; private set; }
    public double MovementSpeedKph { get; private set; }
    public string MovementDirection { get; private set; } = null!;
    public DateTimeOffset ObservedAt { get; private set; }
    public bool IsPollTimestamp { get; private set; }
    public bool IsActive { get; private set; }
    public bool IsSample { get; private set; }

    private Typhoon()
    {
    }

    public Typhoon(
        string externalId,
        string name,
        double latitude,
        double longitude,
        double maximumSustainedWindKph,
        double gustinessKph,
        double movementSpeedKph,
        string movementDirection,
        DateTimeOffset observedAt,
        bool isSample = false,
        bool isPollTimestamp = false)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(externalId);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentException.ThrowIfNullOrWhiteSpace(movementDirection);

        if (!double.IsFinite(latitude) || latitude is < -90 or > 90)
            throw new ArgumentOutOfRangeException(nameof(latitude));

        if (!double.IsFinite(longitude) || longitude is < -180 or > 180)
            throw new ArgumentOutOfRangeException(nameof(longitude));

        ValidateSpeed(maximumSustainedWindKph, nameof(maximumSustainedWindKph));
        ValidateSpeed(gustinessKph, nameof(gustinessKph));
        ValidateSpeed(movementSpeedKph, nameof(movementSpeedKph));

        Id = Guid.NewGuid();
        ExternalId = externalId;
        Name = name;
        Latitude = latitude;
        Longitude = longitude;
        MaximumSustainedWindKph = maximumSustainedWindKph;
        GustinessKph = gustinessKph;
        MovementSpeedKph = movementSpeedKph;
        MovementDirection = movementDirection;
        ObservedAt = observedAt.ToUniversalTime();
        IsActive = true;
        IsSample = isSample;
        IsPollTimestamp = isPollTimestamp;
    }

    public void UpdateAdvisory(Typhoon advisory)
    {
        Name = advisory.Name;
        Latitude = advisory.Latitude;
        Longitude = advisory.Longitude;
        MaximumSustainedWindKph = advisory.MaximumSustainedWindKph;
        GustinessKph = advisory.GustinessKph;
        MovementSpeedKph = advisory.MovementSpeedKph;
        MovementDirection = advisory.MovementDirection;
        ObservedAt = advisory.ObservedAt;
        IsActive = true;
        IsSample = advisory.IsSample;
        IsPollTimestamp = advisory.IsPollTimestamp;
    }

    public bool HasSameDetails(Typhoon advisory) =>
        Name == advisory.Name &&
        Latitude == advisory.Latitude &&
        Longitude == advisory.Longitude &&
        MaximumSustainedWindKph == advisory.MaximumSustainedWindKph &&
        GustinessKph == advisory.GustinessKph &&
        MovementSpeedKph == advisory.MovementSpeedKph &&
        MovementDirection == advisory.MovementDirection &&
        IsSample == advisory.IsSample;

    public void MarkInactive() => IsActive = false;

    private static void ValidateSpeed(double speed, string parameterName)
    {
        if (!double.IsFinite(speed) || speed < 0)
            throw new ArgumentOutOfRangeException(parameterName);
    }
}
