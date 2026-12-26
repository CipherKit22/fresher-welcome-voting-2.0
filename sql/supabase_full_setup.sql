-- ============================================================================
-- TU Hmawbi Fresher Welcome King & Queen Voting
-- Complete Idempotent Supabase Schema, Config Seed, Indexes & RLS Policies
-- Run this entire script once in Supabase -> SQL Editor.
-- (No sample student rows are inserted.)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. STUDENTS TABLE (Eligible Engineering Students)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  year text NOT NULL,
  major text NOT NULL,
  roll_number text NOT NULL,
  passcode text NOT NULL DEFAULT 'VOTE2026',
  type text NOT NULL DEFAULT 'Student',
  has_voted boolean NOT NULL DEFAULT false,
  telegram_user_id text,
  telegram_username text,
  telegram_name text,
  voted_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Upgrade columns safely if table already existed
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS passcode text NOT NULL DEFAULT 'VOTE2026';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'Student';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS has_voted boolean NOT NULL DEFAULT false;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS telegram_user_id text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS telegram_username text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS telegram_name text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS voted_at timestamp with time zone;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now());

-- Clean up legacy Teacher rows & normalize Mechanical -> Mech
DELETE FROM public.students WHERE type = 'Teacher';
UPDATE public.students SET major = 'Mech' WHERE lower(trim(major)) = 'mechanical';
UPDATE public.students SET major = trim(major), year = trim(year);

-- Enforce valid engineering majors & years for new/updated rows
ALTER TABLE public.students DROP CONSTRAINT IF EXISTS students_valid_major_check;
ALTER TABLE public.students
  ADD CONSTRAINT students_valid_major_check
  CHECK (major IN ('CEIT', 'Civil', 'Archi', 'EP', 'EC', 'Mech', 'MC')) NOT VALID;

ALTER TABLE public.students DROP CONSTRAINT IF EXISTS students_valid_year_check;
ALTER TABLE public.students
  ADD CONSTRAINT students_valid_year_check
  CHECK (year IN (
    '1st year',
    '2nd year',
    '3rd year',
    '4th year',
    '5th year 1st sem',
    '5th year 2nd sem',
    '6th year',
    'Master 1st Year',
    'Master 2nd Year'
  )) NOT VALID;

-- Prevent duplicate (Year, Major, Roll Number) & speed up lookups
CREATE UNIQUE INDEX IF NOT EXISTS students_year_major_roll_unique
  ON public.students (lower(trim(year)), lower(trim(major)), lower(trim(roll_number)));

CREATE INDEX IF NOT EXISTS students_telegram_user_id_idx
  ON public.students (telegram_user_id)
  WHERE telegram_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS students_major_year_idx
  ON public.students (major, year);

-- ----------------------------------------------------------------------------
-- 2. VOTES TABLE (1 Vote per Student & 1 Vote per Telegram Account)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  king_id text,
  queen_id text,
  telegram_user_id text,
  telegram_username text,
  telegram_name text,
  student_name text,
  student_year text,
  student_major text,
  student_roll_number text,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Upgrade columns safely if votes table existed from an older schema
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS telegram_user_id text;
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS telegram_username text;
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS telegram_name text;
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS student_name text;
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS student_year text;
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS student_major text;
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS student_roll_number text;
ALTER TABLE public.votes ADD COLUMN IF NOT EXISTS created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now());

-- Drop legacy UUID foreign keys on king_id / queen_id (candidates use 'king-1'..'king-7', 'queen-1'..'queen-7')
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN (
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.votes'::regclass
      AND contype = 'f'
      AND (
        conname ILIKE '%king%'
        OR conname ILIKE '%queen%'
        OR conname ILIKE '%prince%'
        OR conname ILIKE '%princess%'
      )
  ) LOOP
    EXECUTE format('ALTER TABLE public.votes DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
EXCEPTION WHEN undefined_table THEN
  NULL;
END $$;

ALTER TABLE public.votes ALTER COLUMN king_id TYPE text USING king_id::text;
ALTER TABLE public.votes ALTER COLUMN queen_id TYPE text USING queen_id::text;

CREATE UNIQUE INDEX IF NOT EXISTS votes_voter_id_unique
  ON public.votes (voter_id);

CREATE UNIQUE INDEX IF NOT EXISTS votes_telegram_user_id_unique
  ON public.votes (telegram_user_id)
  WHERE telegram_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS votes_king_queen_idx
  ON public.votes (king_id, queen_id);

-- ----------------------------------------------------------------------------
-- 3. APP CONFIG TABLE (Passcodes, Voting Schedule, Winners, Bot Messages)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_config (
  key text PRIMARY KEY,
  value text NOT NULL
);

-- Seed default app_config values only if missing (preserves existing admin edits)
INSERT INTO public.app_config (key, value)
VALUES
  (
    'major_passcodes',
    '{"Civil":"MAKW","Archi":"OPES","EP":"RKDH","EC":"POED","CEIT":"QWES","Mech":"UYWX","MC":"YWOS"}'
  ),
  (
    'event_start_time',
    to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  ),
  (
    'winner_config',
    '{"isAnnounced":false,"kingId":null,"queenId":null}'
  ),
  (
    'bot_config',
    '{"welcomeMessage":"မင်္ဂလာပါ! TU Hmawbi Fresher Welcome King & Queen Voting Bot မှ ကြိုဆိုပါတယ်။ အောက်ပါခလုတ်ကိုနှိပ်ပြီး နှစ်သက်ရာ King & Queen များကို ရွေးချယ်မဲပေးနိုင်ပါပြီ။","openAppButtonText":"Open Voting Web App","voteConfirmationMessage":"Vote ပေးခြင်း အောင်မြင်ပါသည်။\n\nအမည်: {name}\nအတန်း: {year} ({major})\nခုံနံပါတ်: {roll}\n\nKing: {king}\nQueen: {queen}\n\nပါဝင်မဲပေးမှုအတွက် ကျေးဇူးတင်ပါသည်။","alreadyVotedMessage":"ဤ Telegram Account ဖြင့် Vote ပေးပြီးသားဖြစ်ပါသည်။ တစ်ဦးလျှင် တစ်ကြိမ်သာ Vote ပေးခွင့်ရှိပါသည်။","rulesNotice":"Student voting 50% နှင့် ပါမောက္ခချုပ်ဆရာမကြီး၊ ဒုတိယပါမောက္ခချုပ်ဆရာမကြီးနှင့်တကွ ဌာနမှူးများပါဝင်သော ဒိုင်အဖွဲ့၏ အမှတ်ပေးရွေးချယ်မှု 50% ဖြင့် ရွေးချယ်သွားပါမည်။ Voting result များကို ကော်မတီအဖွဲ့ဝင်များ နှင့် Voting Head ၁ ဦးက မျှတစွာ ဆောင်ရွက်သွားပါမည်။"}'
  )
ON CONFLICT (key) DO NOTHING;

UPDATE public.app_config
SET value = replace(value, 'ကော်မတီအဖွဲ့ဝင် ၇ ဦးက', 'ကော်မတီအဖွဲ့ဝင်များ နှင့် Voting Head ၁ ဦးက')
WHERE key = 'bot_config'
  AND value LIKE '%ကော်မတီအဖွဲ့ဝင် ၇ ဦးက%'
  AND value NOT LIKE '%Voting Head%';

-- Reset stale legacy UUID winner_config or far-future lock if left over from older versions
UPDATE public.app_config
SET value = '{"isAnnounced":false,"kingId":null,"queenId":null}'
WHERE key = 'winner_config'
  AND value NOT LIKE '%"king-%'
  AND value LIKE '%"isAnnounced":true%';

UPDATE public.app_config
SET value = to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
WHERE key = 'event_start_time'
  AND value ~ '^2[1-9][0-9]{2}-';

-- ----------------------------------------------------------------------------
-- 4. TELEGRAM USERS TABLE (Bot Subscribers for Interactive Bot & Broadcasts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.telegram_users (
  telegram_user_id text PRIMARY KEY,
  telegram_username text DEFAULT '',
  telegram_name text DEFAULT '',
  last_seen_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  has_voted boolean NOT NULL DEFAULT false
);

ALTER TABLE public.telegram_users ADD COLUMN IF NOT EXISTS telegram_username text DEFAULT '';
ALTER TABLE public.telegram_users ADD COLUMN IF NOT EXISTS telegram_name text DEFAULT '';
ALTER TABLE public.telegram_users ADD COLUMN IF NOT EXISTS last_seen_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now());
ALTER TABLE public.telegram_users ADD COLUMN IF NOT EXISTS has_voted boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS telegram_users_last_seen_idx
  ON public.telegram_users (last_seen_at DESC);

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) & STRICT BACKEND-ONLY POLICIES
-- Your Express backend uses SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS.
-- Browser anon/authenticated clients are completely blocked from direct access.
-- ----------------------------------------------------------------------------
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.students FROM anon, authenticated;
REVOKE ALL ON TABLE public.votes FROM anon, authenticated;
REVOKE ALL ON TABLE public.app_config FROM anon, authenticated;
REVOKE ALL ON TABLE public.telegram_users FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO postgres, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON TABLE public.students TO service_role;
GRANT ALL ON TABLE public.votes TO service_role;
GRANT ALL ON TABLE public.app_config TO service_role;
GRANT ALL ON TABLE public.telegram_users TO service_role;

DROP POLICY IF EXISTS "service_role_full_access_students" ON public.students;
CREATE POLICY "service_role_full_access_students"
  ON public.students
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_full_access_votes" ON public.votes;
CREATE POLICY "service_role_full_access_votes"
  ON public.votes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_full_access_app_config" ON public.app_config;
CREATE POLICY "service_role_full_access_app_config"
  ON public.app_config
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_full_access_telegram_users" ON public.telegram_users;
CREATE POLICY "service_role_full_access_telegram_users"
  ON public.telegram_users
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
