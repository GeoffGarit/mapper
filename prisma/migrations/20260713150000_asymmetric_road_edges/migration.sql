ALTER TABLE "RoadPreset" RENAME COLUMN "sidewalks" TO "sidewalkLeft";
ALTER TABLE "RoadPreset" RENAME COLUMN "cycleTracks" TO "cycleTrackLeft";
ALTER TABLE "RoadPreset" ADD COLUMN "sidewalkRight" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "RoadPreset" ADD COLUMN "cycleTrackRight" BOOLEAN NOT NULL DEFAULT false;

UPDATE "RoadPreset"
SET "sidewalkRight" = "sidewalkLeft",
    "cycleTrackRight" = "cycleTrackLeft";
