DROP TABLE IF EXISTS "_DefaultRoadPresetSelection";
DROP TABLE IF EXISTS "MapRoadPreset";

CREATE TABLE "MapRoadPreset" (
    "mapId" TEXT NOT NULL,
    "presetId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MapRoadPreset_pkey" PRIMARY KEY ("mapId", "presetId")
);

INSERT INTO "MapRoadPreset" ("mapId", "presetId", "createdAt")
SELECT "mapId", "id", "createdAt"
FROM "RoadPreset";

CREATE TABLE "_DefaultRoadPresetSelection" (
    "presetId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "_DefaultRoadPresetSelection_pkey" PRIMARY KEY ("presetId")
);

INSERT INTO "_DefaultRoadPresetSelection" ("presetId", "createdAt")
SELECT "id", "createdAt"
FROM "DefaultRoadPreset";

ALTER TABLE "RoadPreset" DROP CONSTRAINT IF EXISTS "RoadPreset_mapId_fkey";
DROP INDEX IF EXISTS "RoadPreset_mapId_category_idx";
DROP INDEX IF EXISTS "RoadPreset_mapId_name_key";

INSERT INTO "RoadPreset" (
    "id", "mapId", "name", "category", "lanesForward", "lanesBackward",
    "divided", "medianWidth", "medianType", "sidewalkLeft", "sidewalkRight",
    "cycleTrackLeft", "cycleTrackRight", "motorway", "defaultSpeed",
    "createdAt", "updatedAt"
)
SELECT
    "id", '__default_catalog__', "name", "category", "lanesForward", "lanesBackward",
    "divided", "medianWidth", "medianType", "sidewalkLeft", "sidewalkRight",
    "cycleTrackLeft", "cycleTrackRight", "motorway", "defaultSpeed",
    "createdAt", "updatedAt"
FROM "DefaultRoadPreset"
ON CONFLICT ("id") DO NOTHING;

DROP TABLE "DefaultRoadPreset";

ALTER TABLE "RoadPreset" DROP COLUMN "mapId";

ALTER TABLE "_DefaultRoadPresetSelection" RENAME TO "DefaultRoadPreset";
ALTER TABLE "DefaultRoadPreset" RENAME CONSTRAINT "_DefaultRoadPresetSelection_pkey" TO "DefaultRoadPreset_pkey";

CREATE INDEX "RoadPreset_category_createdAt_idx" ON "RoadPreset"("category", "createdAt");
CREATE INDEX "DefaultRoadPreset_createdAt_idx" ON "DefaultRoadPreset"("createdAt");
CREATE INDEX "MapRoadPreset_mapId_createdAt_idx" ON "MapRoadPreset"("mapId", "createdAt");
CREATE INDEX "MapRoadPreset_presetId_idx" ON "MapRoadPreset"("presetId");

ALTER TABLE "DefaultRoadPreset"
ADD CONSTRAINT "DefaultRoadPreset_presetId_fkey"
FOREIGN KEY ("presetId") REFERENCES "RoadPreset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MapRoadPreset"
ADD CONSTRAINT "MapRoadPreset_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MapRoadPreset"
ADD CONSTRAINT "MapRoadPreset_presetId_fkey"
FOREIGN KEY ("presetId") REFERENCES "RoadPreset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
