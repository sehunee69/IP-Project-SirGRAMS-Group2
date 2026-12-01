BEGIN;
SET LOCAL search_path TO public, extensions;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL,
    CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId")
);

LOCK TABLE "__EFMigrationsHistory" IN ACCESS EXCLUSIVE MODE;

DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM "__EFMigrationsHistory"
        WHERE "MigrationId" = '20261113105929_AddEarthquakesAndVolcanoes'
    ) THEN
        CREATE TABLE "Earthquakes" (
            "Id" uuid NOT NULL,
            "ExternalId" text NOT NULL,
            "Magnitude" double precision NOT NULL,
            "DepthKm" double precision NOT NULL,
            "Latitude" double precision NOT NULL,
            "Longitude" double precision NOT NULL,
            "LocationDescription" text NOT NULL,
            "OccurredAt" timestamp with time zone NOT NULL,
            CONSTRAINT "PK_Earthquakes" PRIMARY KEY ("Id")
        );

        CREATE TABLE "VolcanoBulletins" (
            "Id" uuid NOT NULL,
            "VolcanoId" uuid NOT NULL,
            "ExternalId" text NOT NULL,
            "BulletinDate" date NOT NULL,
            "AlertLevel" integer NOT NULL,
            "AlertDescription" text NOT NULL,
            "VolcanicEarthquakeCount" integer,
            "SulfurDioxideTonnesPerDay" double precision,
            "Plume" text,
            "GroundDeformation" text,
            "SourceUrl" text NOT NULL,
            CONSTRAINT "PK_VolcanoBulletins" PRIMARY KEY ("Id")
        );

        CREATE TABLE "Volcanoes" (
            "Id" uuid NOT NULL,
            "Code" text NOT NULL,
            "Name" text NOT NULL,
            "Latitude" double precision NOT NULL,
            "Longitude" double precision NOT NULL,
            "Province" text NOT NULL,
            CONSTRAINT "PK_Volcanoes" PRIMARY KEY ("Id")
        );

        INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
        VALUES ('20261113105929_AddEarthquakesAndVolcanoes', '10.0.14');
    END IF;
END;
$migration$;

DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM "__EFMigrationsHistory"
        WHERE "MigrationId" = '20261118051848_AddTyphoons'
    ) THEN
        CREATE TABLE typhoons (
            "Id" uuid NOT NULL,
            "ExternalId" character varying(100) NOT NULL,
            "Name" character varying(100) NOT NULL,
            "Latitude" double precision NOT NULL,
            "Longitude" double precision NOT NULL,
            "MaximumSustainedWindKph" double precision NOT NULL,
            "GustinessKph" double precision NOT NULL,
            "MovementSpeedKph" double precision NOT NULL,
            "MovementDirection" character varying(50) NOT NULL,
            "ObservedAt" timestamp with time zone NOT NULL,
            "IsActive" boolean NOT NULL,
            "IsSample" boolean NOT NULL,
            CONSTRAINT "PK_typhoons" PRIMARY KEY ("Id")
        );

        CREATE UNIQUE INDEX "IX_typhoons_ExternalId" ON typhoons ("ExternalId");

        INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
        VALUES ('20261118051848_AddTyphoons', '10.0.14');
    END IF;
END;
$migration$;

DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM "__EFMigrationsHistory"
        WHERE "MigrationId" = '20261201045552_AddTyphoonPositionHistory'
    ) THEN
        ALTER TABLE typhoons ADD COLUMN "IsPollTimestamp" boolean NOT NULL DEFAULT TRUE;

        CREATE TABLE typhoon_positions (
            "TyphoonId" uuid NOT NULL,
            "ObservedAt" timestamp with time zone NOT NULL,
            "Name" character varying(100) NOT NULL,
            "Latitude" double precision NOT NULL,
            "Longitude" double precision NOT NULL,
            "MaximumSustainedWindKph" double precision NOT NULL,
            "GustinessKph" double precision NOT NULL,
            "MovementSpeedKph" double precision NOT NULL,
            "MovementDirection" character varying(50) NOT NULL,
            "IsSample" boolean NOT NULL,
            "IsPollTimestamp" boolean NOT NULL,
            CONSTRAINT "PK_typhoon_positions" PRIMARY KEY ("TyphoonId", "ObservedAt"),
            CONSTRAINT "FK_typhoon_positions_typhoons_TyphoonId"
                FOREIGN KEY ("TyphoonId") REFERENCES typhoons ("Id") ON DELETE CASCADE
        );

        CREATE INDEX "IX_typhoon_positions_ObservedAt_TyphoonId"
            ON typhoon_positions ("ObservedAt", "TyphoonId");

        INSERT INTO typhoon_positions (
            "TyphoonId", "ObservedAt", "Name", "Latitude", "Longitude",
            "MaximumSustainedWindKph", "GustinessKph", "MovementSpeedKph",
            "MovementDirection", "IsSample", "IsPollTimestamp"
        )
        SELECT "Id", "ObservedAt", "Name", "Latitude", "Longitude",
            "MaximumSustainedWindKph", "GustinessKph", "MovementSpeedKph",
            "MovementDirection", "IsSample", "IsPollTimestamp"
        FROM typhoons;

        INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
        VALUES ('20261201045552_AddTyphoonPositionHistory', '10.0.14');
    END IF;
END;
$migration$;

-- The ASP.NET API and workers connect directly to PostgreSQL.
-- Keep these tables closed to Supabase Data API clients.
ALTER TABLE public."__EFMigrationsHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Earthquakes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Volcanoes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."VolcanoBulletins" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.typhoons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.typhoon_positions ENABLE ROW LEVEL SECURITY;

COMMIT;
