namespace SirGRAMS.Domain.Entities;

public sealed class TyphoonPosition
{
    public Guid TyphoonId { get; private set; }
    public DateTimeOffset ObservedAt { get; private set; }
    public string Name { get; private set; } = null!;
    public double Latitude { get; private set; }
    public double Longitude { get; private set; }
    public double MaximumSustainedWindKph { get; private set; }
    public double GustinessKph { get; private set; }
    public double MovementSpeedKph { get; private set; }
    public string MovementDirection { get; private set; } = null!;
    public bool IsSample { get; private set; }
    public bool IsPollTimestamp { get; private set; }

    private TyphoonPosition()
    {
    }

    public TyphoonPosition(Guid typhoonId, Typhoon advisory)
    {
        TyphoonId = typhoonId;
        ObservedAt = advisory.ObservedAt;
        UpdateDetails(advisory);
    }

    public void UpdateDetails(Typhoon advisory)
    {
        Name = advisory.Name;
        Latitude = advisory.Latitude;
        Longitude = advisory.Longitude;
        MaximumSustainedWindKph = advisory.MaximumSustainedWindKph;
        GustinessKph = advisory.GustinessKph;
        MovementSpeedKph = advisory.MovementSpeedKph;
        MovementDirection = advisory.MovementDirection;
        IsSample = advisory.IsSample;
        IsPollTimestamp = advisory.IsPollTimestamp;
    }
}
