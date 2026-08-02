CREATE TYPE "MapTheme" AS ENUM ('LIGHT', 'DARK');

ALTER TABLE "MapDocument"
ADD COLUMN "defaultTheme" "MapTheme" NOT NULL DEFAULT 'LIGHT';

UPDATE "MapDocument" AS map
SET "defaultTheme" = CASE
  WHEN creator."theme" = 'DARK' THEN 'DARK'::"MapTheme"
  ELSE 'LIGHT'::"MapTheme"
END
FROM "User" AS creator
WHERE creator."id" = map."creatorId";

CREATE TABLE "MapThemePreference" (
  "mapId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "theme" "MapTheme" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "MapThemePreference_pkey" PRIMARY KEY ("mapId", "userId")
);

INSERT INTO "MapThemePreference" ("mapId", "userId", "theme", "createdAt", "updatedAt")
SELECT "id", "creatorId", "defaultTheme", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "MapDocument";

CREATE INDEX "MapThemePreference_userId_idx"
ON "MapThemePreference"("userId");

ALTER TABLE "MapThemePreference"
ADD CONSTRAINT "MapThemePreference_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MapThemePreference"
ADD CONSTRAINT "MapThemePreference_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
