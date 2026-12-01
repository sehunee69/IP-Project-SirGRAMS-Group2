using SirGRAMS.Infrastructure.ExternalServices.Pagasa;
using SirGRAMS.Infrastructure.ExternalServices.Pagasa.Models;

namespace SirGRAMS.Workers.Typhoon;

public sealed class FakePagasaTyphoonClient : IPagasaTyphoonClient
{
    public Task<IReadOnlyList<PagasaTyphoonResponse>> GetActiveTyphoonsAsync(
        CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        return Task.FromResult<IReadOnlyList<PagasaTyphoonResponse>>([new(
            ExternalId: "SIRGRAMS",
            Name: "SIRGRAMS",
            Latitude: 12.5,
            Longitude: 130.2,
            MaximumSustainedWindKph: 150,
            GustinessKph: 185,
            MovementSpeedKph: 15,
            MovementDirection: "west-northwest",
            ObservedAt: DateTimeOffset.UtcNow,
            IsSample: true,
            IsPollTimestamp: true)]);
    }
}
