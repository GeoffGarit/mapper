ALTER TYPE "MapTheme" RENAME TO "MapThemeMode";

CREATE TABLE "MapThemeDefinition" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "mode" "MapThemeMode" NOT NULL,
  "manifest" JSONB NOT NULL,
  "builtIn" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "MapThemeDefinition_pkey" PRIMARY KEY ("id")
);

INSERT INTO "MapThemeDefinition"
  ("id", "name", "description", "mode", "manifest", "builtIn", "createdAt", "updatedAt")
VALUES
  ('mapper-light', 'Mapper clair', 'Le rendu clair historique de Mapper.', 'LIGHT', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('mapper-dark', 'Mapper sombre', 'Le rendu sombre historique de Mapper.', 'DARK', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('interstate-light', 'Interstate clair', 'Signalétique et marquages inspirés du réseau routier nord-américain.', 'LIGHT', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('interstate-dark', 'Interstate sombre', 'Interstate sur fond nocturne à fort contraste.', 'DARK', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('continental-50-light', 'Continental 50 clair', 'Cartographie routière européenne du milieu du XXe siècle.', 'LIGHT', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('continental-50-dark', 'Continental 50 sombre', 'Continental 50 dans une palette d’atlas nocturne.', 'DARK', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('heritage-light', 'Héritage clair', 'Routes européennes d’avant-guerre, tons papier et chaussées minérales.', 'LIGHT', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('heritage-dark', 'Héritage sombre', 'Héritage dans une palette sépia sombre.', 'DARK', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('navigator-light', 'Navigator clair', 'Rendu numérique lisible inspiré des applications de guidage.', 'LIGHT', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('navigator-dark', 'Navigator sombre', 'Guidage numérique optimisé pour la conduite nocturne.', 'DARK', '{}'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

ALTER TABLE "MapDocument"
ADD COLUMN "defaultThemeId" TEXT;

UPDATE "MapDocument"
SET "defaultThemeId" = CASE
  WHEN "defaultTheme" = 'DARK' THEN 'mapper-dark'
  ELSE 'mapper-light'
END;

ALTER TABLE "MapDocument"
ALTER COLUMN "defaultThemeId" SET NOT NULL,
ALTER COLUMN "defaultThemeId" SET DEFAULT 'mapper-light';

ALTER TABLE "MapThemePreference"
ADD COLUMN "themeId" TEXT;

UPDATE "MapThemePreference"
SET "themeId" = CASE
  WHEN "theme" = 'DARK' THEN 'mapper-dark'
  ELSE 'mapper-light'
END;

ALTER TABLE "MapThemePreference"
ALTER COLUMN "themeId" SET NOT NULL;

ALTER TABLE "MapDocument" DROP COLUMN "defaultTheme";
ALTER TABLE "MapThemePreference" DROP COLUMN "theme";

CREATE INDEX "MapDocument_defaultThemeId_idx"
ON "MapDocument"("defaultThemeId");

CREATE INDEX "MapThemeDefinition_builtIn_createdAt_idx"
ON "MapThemeDefinition"("builtIn", "createdAt");

CREATE INDEX "MapThemePreference_themeId_idx"
ON "MapThemePreference"("themeId");

ALTER TABLE "MapDocument"
ADD CONSTRAINT "MapDocument_defaultThemeId_fkey"
FOREIGN KEY ("defaultThemeId") REFERENCES "MapThemeDefinition"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "MapThemePreference"
ADD CONSTRAINT "MapThemePreference_themeId_fkey"
FOREIGN KEY ("themeId") REFERENCES "MapThemeDefinition"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
