using SirGRAMS.Infrastructure.ExternalServices.Pagasa.Models;

namespace SirGRAMS.Infrastructure.ExternalServices.Pagasa;

public interface IPagasaTyphoonClient
{
    Task<IReadOnlyList<PagasaTyphoonResponse>> GetActiveTyphoonsAsync(
        CancellationToken cancellationToken);
}
