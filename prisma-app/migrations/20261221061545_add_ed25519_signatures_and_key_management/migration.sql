-- CreateEnum
CREATE TYPE "UserKeyStatus" AS ENUM ('ACTIVE', 'RETIRED', 'REVOKED');

-- AlterTable
ALTER TABLE "Note" ADD COLUMN     "signature" TEXT,
ADD COLUMN     "signatureAlgorithm" TEXT,
ADD COLUMN     "signingKeyId" TEXT;

-- CreateTable
CREATE TABLE "UserKey" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "algorithm" TEXT NOT NULL DEFAULT 'Ed25519',
    "publicKey" TEXT NOT NULL,
    "encryptedPrivateKey" TEXT NOT NULL,
    "status" "UserKeyStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "UserKey_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserKey_userId_status_idx" ON "UserKey"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "UserKey_userId_version_key" ON "UserKey"("userId", "version");

-- CreateIndex
CREATE INDEX "Note_signingKeyId_idx" ON "Note"("signingKeyId");

-- AddForeignKey
ALTER TABLE "UserKey" ADD CONSTRAINT "UserKey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_signingKeyId_fkey" FOREIGN KEY ("signingKeyId") REFERENCES "UserKey"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
