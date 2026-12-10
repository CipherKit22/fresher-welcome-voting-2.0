-- Migration for Telegram Bot Web App Voting
-- Run in Supabase SQL Editor if using Supabase backend

ALTER TABLE students ADD COLUMN IF NOT EXISTS telegram_user_id text;
ALTER TABLE students ADD COLUMN IF NOT EXISTS telegram_username text;
ALTER TABLE students ADD COLUMN IF NOT EXISTS telegram_name text;
ALTER TABLE students ADD COLUMN IF NOT EXISTS voted_at timestamp with time zone;

ALTER TABLE votes ADD COLUMN IF NOT EXISTS telegram_user_id text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS telegram_username text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS telegram_name text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS student_name text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS student_year text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS student_major text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS student_roll_number text;

CREATE UNIQUE INDEX IF NOT EXISTS votes_telegram_user_id_unique
  ON votes (telegram_user_id)
  WHERE telegram_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS telegram_users (
  telegram_user_id text PRIMARY KEY,
  telegram_username text,
  telegram_name text,
  last_seen_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  has_voted boolean DEFAULT false
);

-- Remove all Teacher records permanently
DELETE FROM votes WHERE voter_id IN (SELECT id FROM students WHERE type = 'Teacher');
DELETE FROM students WHERE type = 'Teacher';
