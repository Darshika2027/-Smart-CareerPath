-- Run only after applying the foundation SQL
-- to an approved development Supabase project.

SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN (
  'career_paths',
  'skills',
  'profiles',
  'student_skills'
);

SELECT tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
AND policyname LIKE 'scp25_%'
ORDER BY tablename, policyname;
