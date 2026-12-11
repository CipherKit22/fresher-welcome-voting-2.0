-- ============================================================================
-- TU Hmawbi Fresher Welcome Voting
-- Student Import Templates by Major & Year (Run in Supabase -> SQL Editor)
-- ============================================================================
--
-- VALID MAJORS (exact spelling):
--   'CEIT', 'Civil', 'Archi', 'EP', 'EC', 'Mech', 'MC'
--
-- VALID YEARS (exact spelling):
--   '1st year'
--   '2nd year'
--   '3rd year'
--   '4th year'
--   '5th year 1st sem'
--   '5th year 2nd sem'
--   '6th year'
--   'Master 1st Year'
--   'Master 2nd Year'
--
-- NOTE: Passcodes are verified dynamically from app_config ('major_passcodes'),
-- and each inserted row below automatically copies that major's passcode.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- OPTION 1: Add specific students for one Year & Major
-- Replace the VALUES (...) list with your real students, then run.
-- Duplicate (year, major, roll_number) rows are safely skipped.
-- ----------------------------------------------------------------------------
WITH input_rows (name, year, major, roll_number) AS (
  VALUES
    -- ('Mg Mg', '1st year', 'CEIT', '1'),
    -- ('Su Su', '1st year', 'CEIT', '2'),
    -- ('Kyaw Kyaw', '5th year 1st sem', 'CEIT', '3')
    ('REPLACE_WITH_STUDENT_NAME', '1st year', 'CEIT', '1')
),
passcodes AS (
  SELECT value::jsonb AS map
  FROM public.app_config
  WHERE key = 'major_passcodes'
)
INSERT INTO public.students (name, year, major, roll_number, passcode, type, has_voted)
SELECT
  trim(r.name),
  trim(r.year),
  trim(r.major),
  trim(r.roll_number),
  COALESCE(
    (SELECT p.map ->> trim(r.major) FROM passcodes p),
    CASE trim(r.major)
      WHEN 'CEIT' THEN 'QWES'
      WHEN 'Civil' THEN 'MAKW'
      WHEN 'Archi' THEN 'OPES'
      WHEN 'EP' THEN 'RKDH'
      WHEN 'EC' THEN 'POED'
      WHEN 'Mech' THEN 'UYWX'
      WHEN 'MC' THEN 'YWOS'
      ELSE 'VOTE2026'
    END
  ),
  'Student',
  false
FROM input_rows r
WHERE r.name <> 'REPLACE_WITH_STUDENT_NAME'
ON CONFLICT DO NOTHING;


-- ----------------------------------------------------------------------------
-- OPTION 2: Add students for EVERY Major / Year using separate blocks
-- Uncomment the block(s) you want to run and edit the names/roll numbers.
-- ----------------------------------------------------------------------------

/*
-- Example: CEIT (1st year)
INSERT INTO public.students (name, year, major, roll_number, passcode)
VALUES
  ('Student Name 1', '1st year', 'CEIT', '1', COALESCE((SELECT value::jsonb ->> 'CEIT' FROM public.app_config WHERE key = 'major_passcodes'), 'QWES')),
  ('Student Name 2', '1st year', 'CEIT', '2', COALESCE((SELECT value::jsonb ->> 'CEIT' FROM public.app_config WHERE key = 'major_passcodes'), 'QWES'))
ON CONFLICT DO NOTHING;

-- Example: Civil (2nd year)
INSERT INTO public.students (name, year, major, roll_number, passcode)
VALUES
  ('Student Name 1', '2nd year', 'Civil', '1', COALESCE((SELECT value::jsonb ->> 'Civil' FROM public.app_config WHERE key = 'major_passcodes'), 'MAKW'))
ON CONFLICT DO NOTHING;

-- Example: Archi (3rd year)
INSERT INTO public.students (name, year, major, roll_number, passcode)
VALUES
  ('Student Name 1', '3rd year', 'Archi', '1', COALESCE((SELECT value::jsonb ->> 'Archi' FROM public.app_config WHERE key = 'major_passcodes'), 'OPES'))
ON CONFLICT DO NOTHING;

-- Example: EP (4th year)
INSERT INTO public.students (name, year, major, roll_number, passcode)
VALUES
  ('Student Name 1', '4th year', 'EP', '1', COALESCE((SELECT value::jsonb ->> 'EP' FROM public.app_config WHERE key = 'major_passcodes'), 'RKDH'))
ON CONFLICT DO NOTHING;

-- Example: EC (5th year 1st sem & 5th year 2nd sem)
INSERT INTO public.students (name, year, major, roll_number, passcode)
VALUES
  ('Student Name 1', '5th year 1st sem', 'EC', '1', COALESCE((SELECT value::jsonb ->> 'EC' FROM public.app_config WHERE key = 'major_passcodes'), 'POED')),
  ('Student Name 2', '5th year 2nd sem', 'EC', '2', COALESCE((SELECT value::jsonb ->> 'EC' FROM public.app_config WHERE key = 'major_passcodes'), 'POED'))
ON CONFLICT DO NOTHING;

-- Example: Mech (6th year)
INSERT INTO public.students (name, year, major, roll_number, passcode)
VALUES
  ('Student Name 1', '6th year', 'Mech', '1', COALESCE((SELECT value::jsonb ->> 'Mech' FROM public.app_config WHERE key = 'major_passcodes'), 'UYWX'))
ON CONFLICT DO NOTHING;

-- Example: MC (Master 1st Year & Master 2nd Year)
INSERT INTO public.students (name, year, major, roll_number, passcode)
VALUES
  ('Student Name 1', 'Master 1st Year', 'MC', '1', COALESCE((SELECT value::jsonb ->> 'MC' FROM public.app_config WHERE key = 'major_passcodes'), 'YWOS')),
  ('Student Name 2', 'Master 2nd Year', 'MC', '2', COALESCE((SELECT value::jsonb ->> 'MC' FROM public.app_config WHERE key = 'major_passcodes'), 'YWOS'))
ON CONFLICT DO NOTHING;
*/


-- ----------------------------------------------------------------------------
-- OPTION 3: Helper Queries (Check counts or update existing student names)
-- ----------------------------------------------------------------------------

-- Check student count grouped by Major & Year:
SELECT major, year, count(*) AS total_students, count(*) FILTER (WHERE has_voted) AS voted_count
FROM public.students
GROUP BY major, year
ORDER BY major, year;
