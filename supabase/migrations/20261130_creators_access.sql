-- CleanStream: allow public catalog reads and authenticated owners to create/update their creator profile.
-- Safe to run more than once. RLS remains enabled.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.creators TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.creators TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creators'
      AND policyname = 'creators_select_published_or_own'
  ) THEN
    CREATE POLICY creators_select_published_or_own ON public.creators
      FOR SELECT TO anon, authenticated
      USING (status = 'published' OR user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creators'
      AND policyname = 'creators_insert_own'
  ) THEN
    CREATE POLICY creators_insert_own ON public.creators
      FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'creators'
      AND policyname = 'creators_update_own'
  ) THEN
    CREATE POLICY creators_update_own ON public.creators
      FOR UPDATE TO authenticated
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());
  END IF;
END $$;
