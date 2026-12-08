using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SirGRAMS.Application.Common.Interfaces;
using SirGRAMS.Infrastructure.ExternalServices.Pagasa;
using SirGRAMS.Infrastructure.Persistence.Context;
using SirGRAMS.Infrastructure.Repositories;

namespace SirGRAMS.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString =
            configuration.GetConnectionString("DefaultConnection");

        services.AddDbContext<AppDbContext>(options =>
        {
            options.UseNpgsql(
                connectionString,
                npgsqlOptions =>
                {
                    npgsqlOptions.UseNetTopologySuite();
                }
            );
        });

        services.AddScoped<
            IEarthquakeRepository,
            EarthquakeRepository>();

        services.AddScoped<
            IVolcanoRepository,
            VolcanoRepository>();

        services.AddScoped<ITyphoonRepository, TyphoonRepository>();
        services.AddScoped<IFloodRiskRepository, FloodRiskRepository>();
        services.AddScoped<IAlertNotificationRepository, AlertNotificationRepository>();
        services.AddScoped<IAppUserRepository, AppUserRepository>();
        services.AddScoped<IUserGoBagRepository, UserGoBagRepository>();
        services.AddScoped<IPagasaFloodService, PagasaFloodServiceAdapter>();

        services.AddHttpClient<IPagasaFloodClient, PagasaFloodClient>(client =>
        {
            client.BaseAddress = new Uri("https://bagong.pagasa.dost.gov.ph/");
            client.Timeout = TimeSpan.FromSeconds(30);
            client.DefaultRequestHeaders.UserAgent.ParseAdd("SirGRAMS/1.0");
            client.DefaultRequestHeaders.Accept.ParseAdd("text/html");
        });

        return services;
    }
}
