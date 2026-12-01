using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SirGRAMS.Domain.Entities;

namespace SirGRAMS.Infrastructure.Persistence.Configurations;

public sealed class TyphoonConfiguration : IEntityTypeConfiguration<Typhoon>
{
    public void Configure(EntityTypeBuilder<Typhoon> builder)
    {
        builder.ToTable("typhoons");
        builder.HasKey(typhoon => typhoon.Id);
        builder.HasIndex(typhoon => typhoon.ExternalId).IsUnique();
        builder.Property(typhoon => typhoon.ExternalId).HasMaxLength(100);
        builder.Property(typhoon => typhoon.Name).HasMaxLength(100);
        builder.Property(typhoon => typhoon.MovementDirection).HasMaxLength(50);
        builder.Property(typhoon => typhoon.IsPollTimestamp)
            .HasDefaultValue(true)
            .ValueGeneratedNever();
    }
}
