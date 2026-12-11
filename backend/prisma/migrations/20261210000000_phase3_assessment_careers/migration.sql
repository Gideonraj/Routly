-- CreateTable
CREATE TABLE IF NOT EXISTS `assessment_attempts` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `assessmentVersion` VARCHAR(32) NOT NULL,
    `status` ENUM('IN_PROGRESS', 'COMPLETED') NOT NULL DEFAULT 'IN_PROGRESS',
    `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `completedAt` DATETIME(3) NULL,
    `summaryData` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `assessment_attempts_userId_status_idx`(`userId`, `status`),
    INDEX `assessment_attempts_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `assessment_responses` (
    `id` VARCHAR(191) NOT NULL,
    `attemptId` VARCHAR(191) NOT NULL,
    `questionId` VARCHAR(64) NOT NULL,
    `answerData` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `assessment_responses_attemptId_idx`(`attemptId`),
    UNIQUE INDEX `assessment_responses_attemptId_questionId_key`(`attemptId`, `questionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `career_paths` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `title` VARCHAR(140) NOT NULL,
    `domain` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `responsibilities` JSON NOT NULL,
    `requiredSkills` JSON NOT NULL,
    `preferredSkills` JSON NOT NULL,
    `typicalRoles` JSON NOT NULL,
    `learningFocus` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `career_paths_slug_key`(`slug`),
    INDEX `career_paths_domain_idx`(`domain`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE IF NOT EXISTS `career_recommendations` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `attemptId` VARCHAR(191) NOT NULL,
    `careerPathId` VARCHAR(191) NOT NULL,
    `matchScore` INTEGER NOT NULL,
    `interestScore` INTEGER NOT NULL,
    `skillReadinessScore` INTEGER NOT NULL,
    `reasons` JSON NOT NULL,
    `skillHighlights` JSON NOT NULL,
    `rank` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `career_recommendations_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `career_recommendations_attemptId_rank_idx`(`attemptId`, `rank`),
    UNIQUE INDEX `career_recommendations_attemptId_careerPathId_key`(`attemptId`, `careerPathId`),
    UNIQUE INDEX `career_recommendations_attemptId_rank_key`(`attemptId`, `rank`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `assessment_attempts` ADD CONSTRAINT `assessment_attempts_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assessment_responses` ADD CONSTRAINT `assessment_responses_attemptId_fkey` FOREIGN KEY (`attemptId`) REFERENCES `assessment_attempts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `career_recommendations` ADD CONSTRAINT `career_recommendations_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `career_recommendations` ADD CONSTRAINT `career_recommendations_attemptId_fkey` FOREIGN KEY (`attemptId`) REFERENCES `assessment_attempts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `career_recommendations` ADD CONSTRAINT `career_recommendations_careerPathId_fkey` FOREIGN KEY (`careerPathId`) REFERENCES `career_paths`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

