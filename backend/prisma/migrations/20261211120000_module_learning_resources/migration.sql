-- AlterTable learning_resources: add video, difficulty, language, and module matching metadata
ALTER TABLE `learning_resources`
    ADD COLUMN `difficulty` VARCHAR(32) NOT NULL DEFAULT 'Beginner',
    ADD COLUMN `language` VARCHAR(40) NOT NULL DEFAULT 'English',
    ADD COLUMN `youtubeVideoId` VARCHAR(32) NULL,
    ADD COLUMN `channelName` VARCHAR(120) NULL,
    ADD COLUMN `thumbnailUrl` VARCHAR(500) NULL,
    ADD COLUMN `duration` VARCHAR(32) NULL,
    ADD COLUMN `embeddable` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `moduleKeywords` JSON NULL;

-- CreateIndex
CREATE INDEX `learning_resources_youtubeVideoId_idx` ON `learning_resources`(`youtubeVideoId`);

-- CreateTable milestone_learning_progress
CREATE TABLE `milestone_learning_progress` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `milestoneId` VARCHAR(191) NOT NULL,
    `watchedVideos` JSON NOT NULL,
    `completedResourceIds` JSON NOT NULL,
    `completedExercises` JSON NOT NULL,
    `quizResult` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `milestone_learning_progress_userId_idx`(`userId`),
    UNIQUE INDEX `milestone_learning_progress_userId_milestoneId_key`(`userId`, `milestoneId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `milestone_learning_progress` ADD CONSTRAINT `milestone_learning_progress_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milestone_learning_progress` ADD CONSTRAINT `milestone_learning_progress_milestoneId_fkey` FOREIGN KEY (`milestoneId`) REFERENCES `roadmap_milestones`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
