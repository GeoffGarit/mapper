CREATE TYPE "EraserScope" AS ENUM ('ALL', 'WATER', 'FORESTS');

CREATE TABLE "EraserStroke" (
    "id" TEXT NOT NULL,
    "mapId" TEXT NOT NULL,
    "scope" "EraserScope" NOT NULL,
    "brushShape" "BrushShape" NOT NULL DEFAULT 'ROUND',
    "brushWidth" DOUBLE PRECISION NOT NULL,
    "points" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EraserStroke_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EraserStroke_mapId_idx" ON "EraserStroke"("mapId");

ALTER TABLE "EraserStroke" ADD CONSTRAINT "EraserStroke_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
