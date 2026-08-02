CREATE TABLE "DefaultRoadPreset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "RoadPresetCategory" NOT NULL,
    "lanesForward" INTEGER NOT NULL,
    "lanesBackward" INTEGER NOT NULL,
    "divided" BOOLEAN NOT NULL DEFAULT false,
    "medianWidth" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "medianType" "RoadMedianType" NOT NULL DEFAULT 'NONE',
    "sidewalkLeft" BOOLEAN NOT NULL DEFAULT false,
    "sidewalkRight" BOOLEAN NOT NULL DEFAULT false,
    "cycleTrackLeft" BOOLEAN NOT NULL DEFAULT false,
    "cycleTrackRight" BOOLEAN NOT NULL DEFAULT false,
    "motorway" BOOLEAN NOT NULL DEFAULT false,
    "defaultSpeed" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DefaultRoadPreset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DefaultRoadPreset_category_name_key" ON "DefaultRoadPreset"("category", "name");
CREATE INDEX "DefaultRoadPreset_category_createdAt_idx" ON "DefaultRoadPreset"("category", "createdAt");

INSERT INTO "DefaultRoadPreset" (
    "id", "name", "category", "lanesForward", "lanesBackward", "divided",
    "medianWidth", "medianType", "sidewalkLeft", "sidewalkRight",
    "cycleTrackLeft", "cycleTrackRight", "motorway", "defaultSpeed", "updatedAt"
) VALUES
    ('pedestrian-path', 'Voie piétonne fine', 'PEDESTRIAN', 1, 0, false, 0, 'NONE', false, false, false, false, false, 6, CURRENT_TIMESTAMP),
    ('shared-walk-cycle', 'Voie piétonne et cycliste', 'PEDESTRIAN', 1, 0, false, 0, 'NONE', false, false, true, true, false, 20, CURRENT_TIMESTAMP),
    ('greenway', 'Voie verte', 'PEDESTRIAN', 1, 1, false, 0, 'NONE', false, false, true, true, false, 20, CURRENT_TIMESTAMP),
    ('urban-promenade', 'Promenade piétonne', 'PEDESTRIAN', 2, 0, false, 0, 'NONE', true, true, false, false, false, 6, CURRENT_TIMESTAMP),
    ('urban-one-way-1', '1 voie · sens unique', 'URBAN', 1, 0, false, 0, 'NONE', true, true, false, false, false, 30, CURRENT_TIMESTAMP),
    ('urban-one-way-2', '2 voies · sens unique', 'URBAN', 2, 0, false, 0, 'NONE', true, true, false, false, false, 50, CURRENT_TIMESTAMP),
    ('urban-two-way-2', '2 × 1 voie · double sens', 'URBAN', 1, 1, false, 0, 'NONE', true, true, false, false, false, 50, CURRENT_TIMESTAMP),
    ('urban-two-way-4', '2 × 2 voies · chaussée unique', 'URBAN', 2, 2, false, 0, 'NONE', true, true, false, false, false, 50, CURRENT_TIMESTAMP),
    ('urban-divided-4', '2 × 2 voies · chaussées séparées', 'URBAN', 2, 2, true, 3, 'PLANTED', true, true, false, false, false, 50, CURRENT_TIMESTAMP),
    ('meeting-zone', 'Zone de rencontre', 'URBAN', 1, 1, false, 0, 'NONE', true, true, true, true, false, 20, CURRENT_TIMESTAMP),
    ('rural-one-way-1', '1 voie · sens unique', 'RURAL', 1, 0, false, 0, 'NONE', false, false, false, false, false, 80, CURRENT_TIMESTAMP),
    ('rural-one-way-2', '2 voies · sens unique', 'RURAL', 2, 0, false, 0, 'NONE', false, false, false, false, false, 80, CURRENT_TIMESTAMP),
    ('rural-two-way-2', '2 × 1 voie · double sens', 'RURAL', 1, 1, false, 0, 'NONE', false, false, false, false, false, 80, CURRENT_TIMESTAMP),
    ('rural-two-way-4', '2 × 2 voies · chaussée unique', 'RURAL', 2, 2, false, 0, 'NONE', false, false, false, false, false, 90, CURRENT_TIMESTAMP),
    ('rural-divided-4', '2 × 2 voies · chaussées séparées', 'RURAL', 2, 2, true, 4, 'NONE', false, false, false, false, false, 110, CURRENT_TIMESTAMP),
    ('rural-divided-6', '2 × 3 voies · chaussées séparées', 'RURAL', 3, 3, true, 5, 'NONE', false, false, false, false, false, 110, CURRENT_TIMESTAMP),
    ('motorway-4', 'Autoroute · 2 × 2 voies', 'RURAL', 2, 2, true, 5, 'NONE', false, false, false, false, true, 130, CURRENT_TIMESTAMP),
    ('motorway-6', 'Autoroute · 2 × 3 voies', 'RURAL', 3, 3, true, 6, 'NONE', false, false, false, false, true, 130, CURRENT_TIMESTAMP);
