CREATE TABLE "ProofAsset" (
  "id" TEXT NOT NULL,
  "groupId" TEXT NOT NULL,
  "memberId" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "data" BYTEA NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProofAsset_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProofAsset_groupId_expiresAt_idx" ON "ProofAsset"("groupId", "expiresAt");
CREATE INDEX "ProofAsset_memberId_createdAt_idx" ON "ProofAsset"("memberId", "createdAt");
CREATE TABLE "ContributionDraft" (
  "id" TEXT NOT NULL,
  "memberId" TEXT NOT NULL,
  "groupId" TEXT NOT NULL,
  "data" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContributionDraft_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ContributionDraft_memberId_key" ON "ContributionDraft"("memberId");
CREATE INDEX "ContributionDraft_groupId_expiresAt_idx" ON "ContributionDraft"("groupId", "expiresAt");

-- Admin/treasurer is not a member and does not consume a member number.
UPDATE "Member" SET "memberNumber" = -"memberNumber" WHERE "role" = 'MEMBER';
UPDATE "Member" SET "memberNumber" = 0 WHERE "role" = 'ADMIN';
UPDATE "Member" SET "memberNumber" = -"memberNumber" - 1 WHERE "role" = 'MEMBER';

ALTER TABLE "ProofAsset" ADD CONSTRAINT "ProofAsset_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProofAsset" ADD CONSTRAINT "ProofAsset_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContributionDraft" ADD CONSTRAINT "ContributionDraft_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContributionDraft" ADD CONSTRAINT "ContributionDraft_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;
