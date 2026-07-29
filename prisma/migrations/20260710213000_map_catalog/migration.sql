CREATE TYPE "MapVisibility" AS ENUM ('PRIVATE', 'PUBLIC');
CREATE TYPE "MapRole" AS ENUM ('VIEWER', 'EDITOR');

CREATE TABLE "MapDocument" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "visibility" "MapVisibility" NOT NULL DEFAULT 'PRIVATE',
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MapDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MapInvitation" (
    "id" TEXT NOT NULL,
    "mapId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "role" "MapRole" NOT NULL DEFAULT 'VIEWER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MapInvitation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MapDocument_creatorId_idx" ON "MapDocument"("creatorId");
CREATE INDEX "MapDocument_visibility_updatedAt_idx" ON "MapDocument"("visibility", "updatedAt");
CREATE UNIQUE INDEX "MapInvitation_mapId_userId_key" ON "MapInvitation"("mapId", "userId");
CREATE INDEX "MapInvitation_userId_idx" ON "MapInvitation"("userId");

ALTER TABLE "MapDocument" ADD CONSTRAINT "MapDocument_creatorId_fkey"
FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MapInvitation" ADD CONSTRAINT "MapInvitation_mapId_fkey"
FOREIGN KEY ("mapId") REFERENCES "MapDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MapInvitation" ADD CONSTRAINT "MapInvitation_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MapInvitation" ADD CONSTRAINT "MapInvitation_invitedById_fkey"
FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
