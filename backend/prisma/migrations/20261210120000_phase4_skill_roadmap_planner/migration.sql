-- Phase 4 non-destructive migration: extend roadmaps, roadmap_milestones, study_schedules
-- and add study_tasks, study_schedule_preferences, skill_gap_snapshots

-- AlterTable: roadmaps
ALTER TABLE `roadmaps`
    MODIFY `status` ENUM('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
    ADD COLUMN `careerPathId` VARCHAR(191) NULL,
    ADD COLUMN `careerSlug` VARCHAR(100) NULL,
    ADD COLUMN `estimatedWeeks` INTEGER NOT NULL DEFAULT 12,
    ADD COLUMN `weeklyHours` INTEGER NOT NULL DEFAULT 10,
    ADD COLUMN `studyMode` ENUM('INTENSIVE', 'EXTENDED') NOT NULL DEFAULT 'EXTENDED',
    ADD COLUMN `aiGenerated` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `metadata` JSON NULL;

CREATE INDEX `roadmaps_careerPathId_idx` ON `roadmaps`(`careerPathId`);

-- AlterTable: roadmap_milestones
ALTER TABLE `roadmap_milestones`
    ADD COLUMN `phaseTitle` VARCHAR(140) NOT NULL DEFAULT 'Phase 1',
    ADD COLUMN `phaseOrder` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `estimatedHours` INTEGER NOT NULL DEFAULT 6,
    ADD COLUMN `skills` JSON NULL,
    ADD COLUMN `topics` JSON NULL,
    ADD COLUMN `assignments` JSON NULL,
    ADD COLUMN `miniProject` TEXT NULL,
    ADD COLUMN `completionCriteria` TEXT NULL,
    ADD COLUMN `completedAt` DATETIME(3) NULL;

-- AlterTable: study_schedules
ALTER TABLE `study_schedules`
    ADD COLUMN `roadmapId` VARCHAR(191) NULL,
    ADD COLUMN `studyMode` ENUM('INTENSIVE', 'EXTENDED') NOT NULL DEFAULT 'EXTENDED',
    ADD COLUMN `weekStartDate` DATETIME(3) NULL,
    ADD COLUMN `weeklyHours` INTEGER NOT NULL DEFAULT 10,
    ADD COLUMN `isActive` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `isManuallyEdited` BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX `study_schedules_userId_isActive_idx` ON `study_schedules`(`userId`, `isActive`);

-- CreateTable: study_tasks
CREATE TABLE `study_tasks` (
    `id` VARCHAR(191) NOT NULL,
    `scheduleId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `milestoneId` VARCHAR(191) NULL,
    `dayOfWeek` INTEGER NOT NULL,
    `scheduledDate` DATETIME(3) NULL,
    `startTime` VARCHAR(5) NOT NULL,
    `endTime` VARCHAR(5) NOT NULL,
    `durationMinutes` INTEGER NOT NULL,
    `topic` VARCHAR(180) NOT NULL,
    `relatedSkill` VARCHAR(120) NOT NULL,
    `taskType` ENUM('LEARNING', 'CODING_PRACTICE', 'PROJECT_WORK', 'REVISION', 'ASSESSMENT') NOT NULL DEFAULT 'LEARNING',
    `status` ENUM('PENDING', 'COMPLETED', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
    `completedAt` DATETIME(3) NULL,
    `isManuallyEdited` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `study_tasks_scheduleId_dayOfWeek_startTime_idx`(`scheduleId`, `dayOfWeek`, `startTime`),
    INDEX `study_tasks_userId_status_idx`(`userId`, `status`),
    INDEX `study_tasks_userId_completedAt_idx`(`userId`, `completedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable: study_schedule_preferences
CREATE TABLE `study_schedule_preferences` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `weeklyStudyHours` INTEGER NOT NULL DEFAULT 10,
    `preferredDays` JSON NOT NULL,
    `sessionDurationMinutes` INTEGER NOT NULL DEFAULT 60,
    `preferredStartTime` VARCHAR(5) NOT NULL DEFAULT '18:00',
    `studyMode` ENUM('INTENSIVE', 'EXTENDED') NOT NULL DEFAULT 'EXTENDED',
    `existingCommitments` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `study_schedule_preferences_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable: skill_gap_snapshots
CREATE TABLE `skill_gap_snapshots` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `careerPathId` VARCHAR(191) NOT NULL,
    `attemptId` VARCHAR(191) NULL,
    `coveragePercent` INTEGER NOT NULL,
    `gapPercent` INTEGER NOT NULL,
    `analysisData` JSON NOT NULL,
    `computedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `skill_gap_snapshots_userId_updatedAt_idx`(`userId`, `updatedAt`),
    UNIQUE INDEX `skill_gap_snapshots_userId_careerPathId_key`(`userId`, `careerPathId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `roadmaps` ADD CONSTRAINT `roadmaps_careerPathId_fkey` FOREIGN KEY (`careerPathId`) REFERENCES `career_paths`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `study_schedules` ADD CONSTRAINT `study_schedules_roadmapId_fkey` FOREIGN KEY (`roadmapId`) REFERENCES `roadmaps`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `study_tasks` ADD CONSTRAINT `study_tasks_scheduleId_fkey` FOREIGN KEY (`scheduleId`) REFERENCES `study_schedules`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `study_tasks` ADD CONSTRAINT `study_tasks_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `study_tasks` ADD CONSTRAINT `study_tasks_milestoneId_fkey` FOREIGN KEY (`milestoneId`) REFERENCES `roadmap_milestones`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `study_schedule_preferences` ADD CONSTRAINT `study_schedule_preferences_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `skill_gap_snapshots` ADD CONSTRAINT `skill_gap_snapshots_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `skill_gap_snapshots` ADD CONSTRAINT `skill_gap_snapshots_careerPathId_fkey` FOREIGN KEY (`careerPathId`) REFERENCES `career_paths`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `skill_gap_snapshots` ADD CONSTRAINT `skill_gap_snapshots_attemptId_fkey` FOREIGN KEY (`attemptId`) REFERENCES `assessment_attempts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
