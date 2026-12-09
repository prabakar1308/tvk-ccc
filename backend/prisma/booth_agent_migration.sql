-- ============================================================================
-- Migration: Add BoothAgent table and support BoothAgent in BoothAgentAssignment
-- Safe & Idempotent (Uses IF NOT EXISTS and conditional checks)
-- ============================================================================

-- 1. Create BoothAgent table
CREATE TABLE IF NOT EXISTS "BoothAgent" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tamilName" TEXT,
    "phone" TEXT NOT NULL,
    "panchayat" TEXT,
    "village" TEXT,
    "unionId" TEXT,
    "panchayatId" TEXT,
    "villageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BoothAgent_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "BoothAgent" ADD COLUMN IF NOT EXISTS "unionId" TEXT;

CREATE INDEX IF NOT EXISTS "BoothAgent_name_idx" ON "BoothAgent"("name");
CREATE INDEX IF NOT EXISTS "BoothAgent_phone_idx" ON "BoothAgent"("phone");
CREATE INDEX IF NOT EXISTS "BoothAgent_unionId_idx" ON "BoothAgent"("unionId");
CREATE INDEX IF NOT EXISTS "BoothAgent_panchayatId_idx" ON "BoothAgent"("panchayatId");
CREATE INDEX IF NOT EXISTS "BoothAgent_villageId_idx" ON "BoothAgent"("villageId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothAgent_unionId_fkey') THEN
        ALTER TABLE "BoothAgent" ADD CONSTRAINT "BoothAgent_unionId_fkey"
            FOREIGN KEY ("unionId") REFERENCES "Union"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothAgent_panchayatId_fkey') THEN
        ALTER TABLE "BoothAgent" ADD CONSTRAINT "BoothAgent_panchayatId_fkey"
            FOREIGN KEY ("panchayatId") REFERENCES "Panchayat"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothAgent_villageId_fkey') THEN
        ALTER TABLE "BoothAgent" ADD CONSTRAINT "BoothAgent_villageId_fkey"
            FOREIGN KEY ("villageId") REFERENCES "Village"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- 2. Update BoothAgentAssignment to allow either cadreId or boothAgentId
ALTER TABLE "BoothAgentAssignment" ALTER COLUMN "cadreId" DROP NOT NULL;
ALTER TABLE "BoothAgentAssignment" ADD COLUMN IF NOT EXISTS "boothAgentId" TEXT;

CREATE INDEX IF NOT EXISTS "BoothAgentAssignment_boothAgentId_idx" ON "BoothAgentAssignment"("boothAgentId");
CREATE UNIQUE INDEX IF NOT EXISTS "BoothAgentAssignment_boothId_boothAgentId_electionId_key"
    ON "BoothAgentAssignment"("boothId", "boothAgentId", "electionId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BoothAgentAssignment_boothAgentId_fkey') THEN
        ALTER TABLE "BoothAgentAssignment" ADD CONSTRAINT "BoothAgentAssignment_boothAgentId_fkey"
            FOREIGN KEY ("boothAgentId") REFERENCES "BoothAgent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
