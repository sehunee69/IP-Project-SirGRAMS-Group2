using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SirGRAMS.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTyphoons : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "typhoons",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ExternalId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Latitude = table.Column<double>(type: "double precision", nullable: false),
                    Longitude = table.Column<double>(type: "double precision", nullable: false),
                    MaximumSustainedWindKph = table.Column<double>(type: "double precision", nullable: false),
                    GustinessKph = table.Column<double>(type: "double precision", nullable: false),
                    MovementSpeedKph = table.Column<double>(type: "double precision", nullable: false),
                    MovementDirection = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    ObservedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    IsSample = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_typhoons", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_typhoons_ExternalId",
                table: "typhoons",
                column: "ExternalId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "typhoons");
        }
    }
}
