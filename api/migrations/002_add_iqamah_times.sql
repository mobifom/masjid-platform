-- NSIA Mobile App Database Migration
-- Version: 002
-- Description: Add Iqamah (congregation) times and Jumu'ah details to prayer times cache

-- Add iqamah time columns
ALTER TABLE nsia_prayer_times_cache ADD COLUMN iqamah_fajr TIME;
ALTER TABLE nsia_prayer_times_cache ADD COLUMN iqamah_dhuhr TIME;
ALTER TABLE nsia_prayer_times_cache ADD COLUMN iqamah_asr TIME;
ALTER TABLE nsia_prayer_times_cache ADD COLUMN iqamah_maghrib TIME;
ALTER TABLE nsia_prayer_times_cache ADD COLUMN iqamah_isha TIME;
ALTER TABLE nsia_prayer_times_cache ADD COLUMN jumuah_time TIME;
ALTER TABLE nsia_prayer_times_cache ADD COLUMN jumuah_iqamah TIME;

-- Record this migration
INSERT INTO nsia_migrations (migration) VALUES ('002_add_iqamah_times')
ON DUPLICATE KEY UPDATE executed_at = CURRENT_TIMESTAMP;
