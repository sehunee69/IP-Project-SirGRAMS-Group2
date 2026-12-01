using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Infrastructure.Persistence.Configurations;

public sealed class TyphoonPositionConfiguration : IEntityTypeConfiguration<TyphoonPosition>
{
    public void Configure(EntityTypeBuilder<TyphoonPosition> builder)
    {
        builder.ToTable("typhoon_positions");
        builder.HasKey(position => new { position.TyphoonId, position.ObservedAt });
        builder.HasIndex(position => new { position.ObservedAt, position.TyphoonId });
        builder.HasOne<Typhoon>().WithMany().HasForeignKey(position => position.TyphoonId);
        builder.Property(position => position.Name).HasMaxLength(100);
        builder.Property(position => position.MovementDirection).HasMaxLength(50);
    }
}
