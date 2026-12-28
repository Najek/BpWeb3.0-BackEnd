-- DropForeignKey
ALTER TABLE `session` DROP FOREIGN KEY `Session_usuarioId_fkey`;

-- DropIndex
DROP INDEX `Session_usuarioId_key` ON `session`;

-- AlterTable
ALTER TABLE `session` ADD COLUMN `plataforma` VARCHAR(191) NULL,
    MODIFY `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVA';

-- CreateIndex
CREATE UNIQUE INDEX `Session_refreshTokenHash_key` ON `Session`(`refreshTokenHash`);

-- CreateIndex
CREATE UNIQUE INDEX `Session_jti_key` ON `Session`(`jti`);

-- CreateIndex
CREATE INDEX `Session_usuarioId_idx` ON `Session`(`usuarioId`);

-- CreateIndex
CREATE INDEX `Session_familyId_idx` ON `Session`(`familyId`);

-- CreateIndex
CREATE INDEX `Session_expiresAt_idx` ON `Session`(`expiresAt`);

-- AddForeignKey
ALTER TABLE `Session` ADD CONSTRAINT `Session_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;