-- Phase 5 non-destructive migration: extend chat_sessions and add
-- learning_resources, student_notifications, notification_preferences, study_commitments

-- AlterTable: chat_sessions
ALTER TABLE `chat_sessions`
    ADD COLUMN `mode` VARCHAR(32) NOT NULL DEFAULT 'tutor',
    ADD COLUMN `learningMode` VARCHAR(32) NULL;

CREATE INDEX `chat_sessions_userId_mode_updatedAt_idx` ON `chat_sessions`(`userId`, `mode`, `updatedAt`);

-- CreateTable: learning_resources
CREATE TABLE `learning_resources` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `source` VARCHAR(120) NOT NULL,
    `category` ENUM('DOCUMENTATION', 'TUTORIAL', 'VIDEO', 'PRACTICE', 'EXERCISES', 'PROJECT', 'OFFICIAL') NOT NULL,
    `url` VARCHAR(500) NOT NULL,
    `description` TEXT NOT NULL,
    `skills` JSON NOT NULL,
    `careerSlugs` JSON NOT NULL,
    `learningStyles` JSON NOT NULL,
    `verificationStatus` ENUM('VERIFIED', 'FORMAT_VALIDATED', 'UNVERIFIED') NOT NULL DEFAULT 'FORMAT_VALIDATED',
    `lastVerifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `learning_resources_slug_key`(`slug`),
    INDEX `learning_resources_category_idx`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable: student_notifications
CREATE TABLE `student_notifications` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `type` ENUM('UPCOMING_STUDY', 'MISSED_STUDY', 'MILESTONE_COMPLETED', 'NEW_MILESTONE', 'WEEKLY_SUMMARY', 'SCHEDULE_CHANGED', 'LEARNING_REMINDER') NOT NULL,
    `eventKey` VARCHAR(180) NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `message` TEXT NOT NULL,
    `actionPath` VARCHAR(180) NULL,
    `isRead` BOOLEAN NOT NULL DEFAULT false,
    `readAt` DATETIME(3) NULL,
    `dismissed` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `student_notifications_userId_eventKey_key`(`userId`, `eventKey`),
    INDEX `student_notifications_userId_dismissed_isRead_idx`(`userId`, `dismissed`, `isRead`),
    INDEX `student_notifications_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable: notification_preferences
CREATE TABLE `notification_preferences` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `remindersEnabled` BOOLEAN NOT NULL DEFAULT true,
    `preferredReminderTime` VARCHAR(5) NOT NULL DEFAULT '17:30',
    `preferredStudyDays` JSON NOT NULL,
    `categories` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notification_preferences_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable: study_commitments
CREATE TABLE `study_commitments` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `dayOfWeek` INTEGER NOT NULL,
    `startTime` VARCHAR(5) NOT NULL,
    `endTime` VARCHAR(5) NOT NULL,
    `label` VARCHAR(100) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `study_commitments_userId_dayOfWeek_startTime_idx`(`userId`, `dayOfWeek`, `startTime`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `student_notifications` ADD CONSTRAINT `student_notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification_preferences` ADD CONSTRAINT `notification_preferences_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `study_commitments` ADD CONSTRAINT `study_commitments_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
