CREATE TYPE "RoadPresetCategory" AS ENUM ('PEDESTRIAN', 'URBAN', 'RURAL');
CREATE TYPE "RoadMedianType" AS ENUM ('NONE', 'GRASS', 'PLANTED', 'PAVED');

CREATE TABLE "RoadPreset" (
    "id" TEXT NOT NULL,
    "mapId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "RoadPresetCategory" NOT NULL,
    "lanesForward" INTEGER NOT NULL,
    "lanesBackward" INTEGER NOT NULL,
    "divided" BOOLEAN NOT NULL DEFAULT false,
    "medianWidth" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "medianType" "RoadMedianType" NOT NULL DEFAULT 'NONE',
    "sidewalks" BOOLEAN NOT NULL DEFAULT false,
    "cycleTracks" BOOLEAN NOT NULL DEFAULT false,
    "defaultSpeed" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RoadPreset_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RoadPreset_mapId_category_idx" ON "RoadPreset"("mapId", "category");
CREATE UNIQUE INDEX "RoadPreset_mapId_name_key" ON "RoadPreset"("mapId", "name");
ALTER TABLE "RoadPreset" ADD CONSTRAINT "RoadPreset_mapId_fkey" FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
