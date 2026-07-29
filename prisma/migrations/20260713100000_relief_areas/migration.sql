ALTER TYPE "EraserScope" ADD VALUE 'RELIEF';

CREATE TABLE "ReliefArea" (
    "id" TEXT NOT NULL,
    "mapId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Relief',
    "description" TEXT NOT NULL DEFAULT '',
    "brushShape" "BrushShape" NOT NULL DEFAULT 'ROUND',
    "brushWidth" DOUBLE PRECISION NOT NULL,
    "points" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ReliefArea_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ReliefArea_mapId_idx" ON "ReliefArea"("mapId");

ALTER TABLE "ReliefArea" ADD CONSTRAINT "ReliefArea_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EraserStroke"
ADD COLUMN "reliefAreaIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
