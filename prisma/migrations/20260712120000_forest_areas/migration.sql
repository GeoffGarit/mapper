CREATE TABLE "ForestArea" (
    "id" TEXT NOT NULL,
    "mapId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Forêt',
    "description" TEXT NOT NULL DEFAULT '',
    "brushShape" "BrushShape" NOT NULL DEFAULT 'ROUND',
    "brushWidth" DOUBLE PRECISION NOT NULL,
    "points" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ForestArea_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ForestArea_mapId_idx" ON "ForestArea"("mapId");

ALTER TABLE "ForestArea" ADD CONSTRAINT "ForestArea_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
