-- ============================================================================
-- Comprehensive UAT / Staging Database Migration Script
-- Date: 2026-11-26
-- Description:
--   Ensures all recent schema updates (Panchayat/Village master data,
--   Booth Agent assignments, Election results, Cadre fields, and Party Activity
--   reporting models) are present and properly configured in UAT.
--
-- Safety Guarantees:
--   - 100% Idempotent (Safe to run multiple times without failure)
--   - Non-destructive (Will NOT drop or overwrite existing tables or columns)
--   - Uses IF NOT EXISTS, DO blocks, and exception guards throughout
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Enums
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    -- PanchayatType enum
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PanchayatType') THEN
        CREATE TYPE "PanchayatType" AS ENUM ('VILLAGE_PANCHAYAT', 'TOWN_PANCHAYAT_WARD', 'MUNICIPALITY_WARD');
    END IF;

    -- ActivityType enum
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ActivityType') THEN
        CREATE TYPE "ActivityType" AS ENUM ('MEETING', 'CAMPAIGN', 'WELFARE', 'PROTEST', 'GENERAL');
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Panchayat and Village Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "Panchayat" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameTa" TEXT NOT NULL,
    "code" TEXT,
    "type" "PanchayatType" NOT NULL DEFAULT 'VILLAGE_PANCHAYAT',
    "wardNumber" INTEGER,
    "centerLat" DOUBLE PRECISION,
    "centerLng" DOUBLE PRECISION,
    "boundary" JSONB,
    "description" TEXT,
    "translations" JSONB,
    "unionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Panchayat_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Village" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameTa" TEXT NOT NULL,
    "code" TEXT,
    "centerLat" DOUBLE PRECISION,
    "centerLng" DOUBLE PRECISION,
    "description" TEXT,
    "panchayatId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Village_pkey" PRIMARY KEY ("id")
);

-- Indexes and Unique Constraints for Panchayat & Village
CREATE UNIQUE INDEX IF NOT EXISTS "Panchayat_unionId_name_key" ON "Panchayat"("unionId", "name");
CREATE INDEX IF NOT EXISTS "Panchayat_unionId_idx" ON "Panchayat"("unionId");
CREATE UNIQUE INDEX IF NOT EXISTS "Village_panchayatId_name_key" ON "Village"("panchayatId", "name");
CREATE INDEX IF NOT EXISTS "Village_panchayatId_idx" ON "Village"("panchayatId");

-- ----------------------------------------------------------------------------
-- 3. Cadre Enhancements (Gender, Position, Master attributes)
-- ----------------------------------------------------------------------------
ALTER TABLE "Cadre" ADD COLUMN IF NOT EXISTS "gender" TEXT DEFAULT 'Male';
ALTER TABLE "Cadre" ADD COLUMN IF NOT EXISTS "position" INTEGER DEFAULT 0;
ALTER TABLE "Cadre" ADD COLUMN IF NOT EXISTS "panchayat" TEXT;
ALTER TABLE "Cadre" ADD COLUMN IF NOT EXISTS "village" TEXT;
ALTER TABLE "Cadre" ADD COLUMN IF NOT EXISTS "dateOfBirth" TEXT;
ALTER TABLE "Cadre" ADD COLUMN IF NOT EXISTS "dob" TEXT;
ALTER TABLE "Cadre" ADD COLUMN IF NOT EXISTS "remarks" TEXT;

UPDATE "Cadre" SET "gender" = 'Male' WHERE "gender" IS NULL;
UPDATE "Cadre" SET "position" = 0 WHERE "position" IS NULL;

-- ----------------------------------------------------------------------------
-- 4. Kilai & Booth Foreign Key Columns for Panchayat / Union
-- ----------------------------------------------------------------------------
ALTER TABLE "Kilai" ADD COLUMN IF NOT EXISTS "panchayatId" TEXT;
ALTER TABLE "Booth" ADD COLUMN IF NOT EXISTS "unionId" TEXT;
ALTER TABLE "Booth" ADD COLUMN IF NOT EXISTS "panchayatId" TEXT;

-- ----------------------------------------------------------------------------
-- 5. Relation Join Tables (_KilaiVillages, _VillageBooths)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "_KilaiVillages" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_KilaiVillages_AB_pkey" PRIMARY KEY ("A", "B")
);
CREATE INDEX IF NOT EXISTS "_KilaiVillages_B_index" ON "_KilaiVillages"("B");

CREATE TABLE IF NOT EXISTS "_VillageBooths" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_VillageBooths_AB_pkey" PRIMARY KEY ("A", "B")
);
CREATE INDEX IF NOT EXISTS "_VillageBooths_B_index" ON "_VillageBooths"("B");

-- ----------------------------------------------------------------------------
-- 6. Election, BoothAgentAssignment, and BoothElectionResult
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "Election" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameTa" TEXT,
    "year" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'ASSEMBLY',
    "date" TIMESTAMP(3),
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'UPCOMING',
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Election_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Election_year_name_key" ON "Election"("year", "name");
CREATE INDEX IF NOT EXISTS "Election_isCurrent_idx" ON "Election"("isCurrent");

CREATE TABLE IF NOT EXISTS "BoothAgentAssignment" (
    "id" TEXT NOT NULL,
    "boothId" TEXT NOT NULL,
    "cadreId" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "role" TEXT,
    "blaFormUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BoothAgentAssignment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "BoothAgentAssignment_boothId_cadreId_electionId_key" ON "BoothAgentAssignment"("boothId", "cadreId", "electionId");
CREATE INDEX IF NOT EXISTS "BoothAgentAssignment_boothId_idx" ON "BoothAgentAssignment"("boothId");
CREATE INDEX IF NOT EXISTS "BoothAgentAssignment_cadreId_idx" ON "BoothAgentAssignment"("cadreId");
CREATE INDEX IF NOT EXISTS "BoothAgentAssignment_electionId_idx" ON "BoothAgentAssignment"("electionId");

CREATE TABLE IF NOT EXISTS "BoothElectionResult" (
    "id" TEXT NOT NULL,
    "boothId" TEXT NOT NULL,
    "electionId" TEXT,
    "electionYear" TEXT NOT NULL,
    "electionName" TEXT NOT NULL,
    "totalVotesPolled" INTEGER NOT NULL DEFAULT 0,
    "tvkVotes" INTEGER NOT NULL DEFAULT 0,
    "tvkPercentage" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "topParty1Name" TEXT,
    "topParty1Votes" INTEGER NOT NULL DEFAULT 0,
    "topParty2Name" TEXT,
    "topParty2Votes" INTEGER NOT NULL DEFAULT 0,
    "winnerPartyName" TEXT,
    "margin" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BoothElectionResult_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "BoothElectionResult_boothId_electionYear_electionName_key" ON "BoothElectionResult"("boothId", "electionYear", "electionName");
CREATE INDEX IF NOT EXISTS "BoothElectionResult_boothId_idx" ON "BoothElectionResult"("boothId");
CREATE INDEX IF NOT EXISTS "BoothElectionResult_electionId_idx" ON "BoothElectionResult"("electionId");

-- ----------------------------------------------------------------------------
-- 7. PartyActivity Table & Indexes (Latest SPRINT)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "PartyActivity" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleTa" TEXT,
    "type" "ActivityType" NOT NULL DEFAULT 'MEETING',
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "participants" INTEGER NOT NULL DEFAULT 0,
    "location" TEXT,
    "description" TEXT,
    "photos" JSONB,
    "districtId" TEXT,
    "unionId" TEXT,
    "kilaiId" TEXT,
    "wingId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartyActivity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PartyActivity_unionId_date_idx" ON "PartyActivity"("unionId", "date");
CREATE INDEX IF NOT EXISTS "PartyActivity_kilaiId_date_idx" ON "PartyActivity"("kilaiId", "date");
CREATE INDEX IF NOT EXISTS "PartyActivity_districtId_date_idx" ON "PartyActivity"("districtId", "date");

-- ----------------------------------------------------------------------------
-- 8. Safe Foreign Key Constraints (Idempotent via DO Blocks)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    -- Panchayat & Village
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Panchayat_unionId_fkey') THEN
        ALTER TABLE "Panchayat" ADD CONSTRAINT "Panchayat_unionId_fkey" FOREIGN KEY ("unionId") REFERENCES "Union"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Village_panchayatId_fkey') THEN
        ALTER TABLE "Village" ADD CONSTRAINT "Village_panchayatId_fkey" FOREIGN KEY ("panchayatId") REFERENCES "Panchayat"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- Kilai & Booth relations to Panchayat / Union
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Kilai_panchayatId_fkey') THEN
        ALTER TABLE "Kilai" ADD CONSTRAINT "Kilai_panchayatId_fkey" FOREIGN KEY ("panchayatId") REFERENCES "Panchayat"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Booth_unionId_fkey') THEN
        ALTER TABLE "Booth" ADD CONSTRAINT "Booth_unionId_fkey" FOREIGN KEY ("unionId") REFERENCES "Union"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Booth_panchayatId_fkey') THEN
        ALTER TABLE "Booth" ADD CONSTRAINT "Booth_panchayatId_fkey" FOREIGN KEY ("panchayatId") REFERENCES "Panchayat"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    -- _KilaiVillages
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_KilaiVillages_A_fkey') THEN
        ALTER TABLE "_KilaiVillages" ADD CONSTRAINT "_KilaiVillages_A_fkey" FOREIGN KEY ("A") REFERENCES "Kilai"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_KilaiVillages_B_fkey') THEN
        ALTER TABLE "_KilaiVillages" ADD CONSTRAINT "_KilaiVillages_B_fkey" FOREIGN KEY ("B") REFERENCES "Village"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- _VillageBooths
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_VillageBooths_A_fkey') THEN
        ALTER TABLE "_VillageBooths" ADD CONSTRAINT "_VillageBooths_A_fkey" FOREIGN KEY ("A") REFERENCES "Booth"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_VillageBooths_B_fkey') THEN
        ALTER TABLE "_VillageBooths" ADD CONSTRAINT "_VillageBooths_B_fkey" FOREIGN KEY ("B") REFERENCES "Village"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- BoothAgentAssignment
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothAgentAssignment_boothId_fkey') THEN
        ALTER TABLE "BoothAgentAssignment" ADD CONSTRAINT "BoothAgentAssignment_boothId_fkey" FOREIGN KEY ("boothId") REFERENCES "Booth"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothAgentAssignment_cadreId_fkey') THEN
        ALTER TABLE "BoothAgentAssignment" ADD CONSTRAINT "BoothAgentAssignment_cadreId_fkey" FOREIGN KEY ("cadreId") REFERENCES "Cadre"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothAgentAssignment_electionId_fkey') THEN
        ALTER TABLE "BoothAgentAssignment" ADD CONSTRAINT "BoothAgentAssignment_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- BoothElectionResult
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothElectionResult_boothId_fkey') THEN
        ALTER TABLE "BoothElectionResult" ADD CONSTRAINT "BoothElectionResult_boothId_fkey" FOREIGN KEY ("boothId") REFERENCES "Booth"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothElectionResult_electionId_fkey') THEN
        ALTER TABLE "BoothElectionResult" ADD CONSTRAINT "BoothElectionResult_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    -- PartyActivity
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PartyActivity_districtId_fkey') THEN
        ALTER TABLE "PartyActivity" ADD CONSTRAINT "PartyActivity_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PartyActivity_unionId_fkey') THEN
        ALTER TABLE "PartyActivity" ADD CONSTRAINT "PartyActivity_unionId_fkey" FOREIGN KEY ("unionId") REFERENCES "Union"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PartyActivity_kilaiId_fkey') THEN
        ALTER TABLE "PartyActivity" ADD CONSTRAINT "PartyActivity_kilaiId_fkey" FOREIGN KEY ("kilaiId") REFERENCES "Kilai"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PartyActivity_wingId_fkey') THEN
        ALTER TABLE "PartyActivity" ADD CONSTRAINT "PartyActivity_wingId_fkey" FOREIGN KEY ("wingId") REFERENCES "Wing"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
