using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SirGRAMS.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTyphoonPositionHistory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsPollTimestamp",
                table: "typhoons",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "typhoon_positions",
                columns: table => new
                {
                    TyphoonId = table.Column<Guid>(type: "uuid", nullable: false),
                    ObservedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Latitude = table.Column<double>(type: "double precision", nullable: false),
                    Longitude = table.Column<double>(type: "double precision", nullable: false),
                    MaximumSustainedWindKph = table.Column<double>(type: "double precision", nullable: false),
                    GustinessKph = table.Column<double>(type: "double precision", nullable: false),
                    MovementSpeedKph = table.Column<double>(type: "double precision", nullable: false),
                    MovementDirection = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    IsSample = table.Column<bool>(type: "boolean", nullable: false),
                    IsPollTimestamp = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_typhoon_positions", x => new { x.TyphoonId, x.ObservedAt });
                    table.ForeignKey(
                        name: "FK_typhoon_positions_typhoons_TyphoonId",
                        column: x => x.TyphoonId,
                        principalTable: "typhoons",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_typhoon_positions_ObservedAt_TyphoonId",
                table: "typhoon_positions",
                columns: new[] { "ObservedAt", "TyphoonId" });

            migrationBuilder.Sql(
                """
                INSERT INTO typhoon_positions (
                    "TyphoonId", "ObservedAt", "Name", "Latitude", "Longitude",
                    "MaximumSustainedWindKph", "GustinessKph", "MovementSpeedKph",
                    "MovementDirection", "IsSample", "IsPollTimestamp"
                )
                SELECT "Id", "ObservedAt", "Name", "Latitude", "Longitude",
                    "MaximumSustainedWindKph", "GustinessKph", "MovementSpeedKph",
                    "MovementDirection", "IsSample", "IsPollTimestamp"
                FROM typhoons;
                """);

            migrationBuilder.Sql("ALTER TABLE typhoon_positions ENABLE ROW LEVEL SECURITY;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "typhoon_positions");

            migrationBuilder.DropColumn(
                name: "IsPollTimestamp",
                table: "typhoons");
        }
    }
}
