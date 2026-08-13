CREATE TYPE "RoadRouteTravelMode" AS ENUM ('VEHICLE', 'PEDESTRIAN');

CREATE TABLE "SavedRoadRoute" (
    "id" TEXT NOT NULL,
    "mapId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#22C55E',
    "travelMode" "RoadRouteTravelMode" NOT NULL,
    "stops" JSONB NOT NULL,
    "vehicleProfile" JSONB,
    "pedestrianProfile" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavedRoadRoute_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SavedRoadRoute_mapId_createdAt_idx" ON "SavedRoadRoute"("mapId", "createdAt");

ALTER TABLE "SavedRoadRoute"
ADD CONSTRAINT "SavedRoadRoute_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
