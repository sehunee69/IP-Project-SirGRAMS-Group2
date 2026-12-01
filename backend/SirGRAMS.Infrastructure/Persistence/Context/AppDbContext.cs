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

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfiguration(new TyphoonConfiguration());
        modelBuilder.ApplyConfiguration(new TyphoonPositionConfiguration());
    }
}
