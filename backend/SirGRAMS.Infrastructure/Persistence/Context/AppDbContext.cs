using Microsoft.EntityFrameworkCore;
using SirGRAMS.Domain.Entities;
using SirGRAMS.Infrastructure.Persistence.Configurations;

namespace SirGRAMS.Infrastructure.Persistence.Context;

public class AppDbContext : DbContext
{
    public AppDbContext(
        DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Earthquake> Earthquakes => Set<Earthquake>();
    public DbSet<Volcano> Volcanoes => Set<Volcano>();
    public DbSet<VolcanoBulletin> VolcanoBulletins => Set<VolcanoBulletin>();
    public DbSet<Typhoon> Typhoons => Set<Typhoon>();
    public DbSet<TyphoonPosition> TyphoonPositions => Set<TyphoonPosition>();
    public DbSet<FloodRisk> FloodRisks => Set<FloodRisk>();
    public DbSet<AlertNotification> AlertNotifications => Set<AlertNotification>();
    public DbSet<AppUser> AppUsers => Set<AppUser>();
    public DbSet<UserGoBagState> UserGoBagStates => Set<UserGoBagState>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfiguration(new TyphoonConfiguration());
        modelBuilder.ApplyConfiguration(new TyphoonPositionConfiguration());
        modelBuilder.ApplyConfiguration(new FloodRiskConfiguration());
        modelBuilder.ApplyConfiguration(new AlertNotificationConfiguration());
        modelBuilder.ApplyConfiguration(new AppUserConfiguration());
        modelBuilder.ApplyConfiguration(new UserGoBagStateConfiguration());
    }
}
