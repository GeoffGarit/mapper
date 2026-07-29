CREATE TYPE "RoadDrawingMethod" AS ENUM ('STRAIGHT', 'CURVE', 'MIXED');

CREATE TABLE "RoadSegment" (
    "id" TEXT NOT NULL,
    "mapId" TEXT NOT NULL,
    "preset" JSONB NOT NULL,
    "speed" INTEGER NOT NULL,
    "method" "RoadDrawingMethod" NOT NULL DEFAULT 'STRAIGHT',
    "points" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RoadSegment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RoadSegment_mapId_createdAt_idx" ON "RoadSegment"("mapId", "createdAt");

ALTER TABLE "RoadSegment"
ADD CONSTRAINT "RoadSegment_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
