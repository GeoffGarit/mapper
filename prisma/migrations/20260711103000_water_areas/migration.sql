CREATE TYPE "BrushShape" AS ENUM ('ROUND', 'SQUARE');

CREATE TABLE "WaterArea" (
    "id" TEXT NOT NULL,
    "mapId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Étendue d''eau',
    "description" TEXT NOT NULL DEFAULT '',
    "brushShape" "BrushShape" NOT NULL DEFAULT 'ROUND',
    "brushWidth" DOUBLE PRECISION NOT NULL,
    "points" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WaterArea_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WaterArea_mapId_idx" ON "WaterArea"("mapId");

ALTER TABLE "WaterArea" ADD CONSTRAINT "WaterArea_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
