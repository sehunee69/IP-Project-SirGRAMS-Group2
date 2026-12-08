using SirGRAMS.Infrastructure.ExternalServices.Pagasa.Models;

namespace SirGRAMS.Infrastructure.ExternalServices.Pagasa;

public interface IPagasaFloodClient
{
    Task<IReadOnlyList<PagasaFloodBasinResponse>> GetFloodBasinsAsync(
        CancellationToken cancellationToken = default);
}
