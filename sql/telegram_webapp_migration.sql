-- Complete Idempotent Supabase Migration for TU Hmawbi Telegram Web App Voting
-- Run this script once in the Supabase SQL Editor.

-- 1. Ensure app_config table exists
CREATE TABLE IF NOT EXISTS app_config (
  key text PRIMARY KEY,
  value text NOT NULL
);

-- 2. Add Telegram tracking columns to students table
ALTER TABLE students ADD COLUMN IF NOT EXISTS telegram_user_id text;
ALTER TABLE students ADD COLUMN IF NOT EXISTS telegram_username text;
ALTER TABLE students ADD COLUMN IF NOT EXISTS telegram_name text;
ALTER TABLE students ADD COLUMN IF NOT EXISTS voted_at timestamp with time zone;

-- 3. Add Telegram & student audit snapshot columns to votes table
ALTER TABLE votes ADD COLUMN IF NOT EXISTS telegram_user_id text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS telegram_username text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS telegram_name text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS student_name text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS student_year text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS student_major text;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS student_roll_number text;

-- 4. Drop legacy UUID foreign keys on votes.king_id / votes.queen_id and convert to text
-- (Candidates are now managed directly in code via candidatesConfig.ts as 'king-1', 'queen-1', etc.)
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN (
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'votes'::regclass
      AND contype = 'f'
      AND (
        conname ILIKE '%king%'
        OR conname ILIKE '%queen%'
        OR conname ILIKE '%prince%'
        OR conname ILIKE '%princess%'
        OR confrelid = 'candidates'::regclass
      )
  ) LOOP
    EXECUTE format('ALTER TABLE votes DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
EXCEPTION WHEN undefined_table THEN
  NULL;
END $$;

ALTER TABLE votes ALTER COLUMN king_id TYPE text USING king_id::text;
ALTER TABLE votes ALTER COLUMN queen_id TYPE text USING queen_id::text;

-- 5. Enforce 1 vote per Telegram User ID at database level
CREATE UNIQUE INDEX IF NOT EXISTS votes_telegram_user_id_unique
  ON votes (telegram_user_id)
  WHERE telegram_user_id IS NOT NULL;

-- 6. Track Telegram Bot users for broadcasts & status
CREATE TABLE IF NOT EXISTS telegram_users (
  telegram_user_id text PRIMARY KEY,
  telegram_username text,
  telegram_name text,
  last_seen_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  has_voted boolean DEFAULT false
);

-- 7. Remove all Teacher records permanently & normalize Mechanical -> Mech
DELETE FROM votes WHERE voter_id IN (SELECT id FROM students WHERE type = 'Teacher');
DELETE FROM students WHERE type = 'Teacher';
UPDATE students SET major = 'Mech' WHERE lower(trim(major)) = 'mechanical';

-- 8. Reset stale legacy UUID winner_config and far-future event_start_time if left over from earlier schema
UPDATE app_config
SET value = '{"isAnnounced":false,"kingId":null,"queenId":null}'
WHERE key = 'winner_config'
  AND value NOT LIKE '%"king-%'
  AND value LIKE '%"isAnnounced":true%';

UPDATE app_config
SET value = to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
WHERE key = 'event_start_time'
  AND value ~ '^2[1-9][0-9]{2}-';

-- 9. Enable Row Level Security (Backend uses SUPABASE_SERVICE_ROLE_KEY, blocking direct anon browser tampering)
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE telegram_users ENABLE ROW LEVEL SECURITY;
