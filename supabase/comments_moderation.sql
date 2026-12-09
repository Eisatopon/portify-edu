-- Portify · Έλεγχος σχολίων πριν τη δημοσίευση (moderation)
-- Τρέξε το ΜΙΑ φορά στο Supabase → SQL Editor, ΜΕΤΑ το supabase/comments.sql.
-- Είναι idempotent: αν το ξανατρέξεις δεν αλλάζει τίποτα και δεν εγκρίνει
-- σχόλια που περιμένουν.
--
-- Τι κάνει:
--   1. Κάθε νέο σχόλιο μπαίνει ως «σε αναμονή» (approved = false) και δεν
--      φαίνεται στη σελίδα μέχρι να το εγκρίνεις.
--   2. Όσα σχόλια υπάρχουν ήδη μένουν ορατά.
--   3. Οι επισκέπτες δεν μπορούν πια να διαβάσουν τη στήλη session_id.
--   4. Απορρίπτονται σχόλια με συνδέσμους (συνηθισμένο spam).
--
-- Πώς εγκρίνεις ένα σχόλιο:
--   Supabase → Table Editor → comments → άλλαξε το approved σε true.
--   Για να το απορρίψεις, διάγραψε τη γραμμή.
--   Ή με SQL:  UPDATE public.comments SET approved = true WHERE id = '...';

-- 1. Στήλη approved. Τα υπάρχοντα σχόλια εγκρίνονται μόνο την πρώτη φορά.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'comments' AND column_name = 'approved'
  ) THEN
    ALTER TABLE public.comments ADD COLUMN approved boolean NOT NULL DEFAULT false;
    UPDATE public.comments SET approved = true;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS comments_pending_idx
  ON public.comments (created_at DESC) WHERE NOT approved;

-- 2. Ανάγνωση: μόνο εγκεκριμένα σχόλια.
DROP POLICY IF EXISTS "comments_select_all"      ON public.comments;
DROP POLICY IF EXISTS "comments_select_approved" ON public.comments;
CREATE POLICY "comments_select_approved" ON public.comments
  FOR SELECT USING (approved);

-- 3. Δικαιώματα ανά στήλη: οι επισκέπτες διαβάζουν μόνο ό,τι δείχνει η σελίδα
--    και γράφουν μόνο τα δικά τους πεδία (όχι το approved).
REVOKE ALL ON public.comments FROM anon, authenticated;
GRANT SELECT (id, book_id, nickname, body, created_at) ON public.comments TO anon, authenticated;
GRANT INSERT (book_id, nickname, body, session_id)     ON public.comments TO anon, authenticated;

-- 4. Το όριο «3 σχόλια ανά 60 δευτερόλεπτα» πρέπει να μετρά και τα σχόλια σε
--    αναμονή, που ο επισκέπτης δεν βλέπει πια· γι' αυτό τρέχει με τα δικαιώματα
--    του ιδιοκτήτη της συνάρτησης.
CREATE OR REPLACE FUNCTION public.comments_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (
    SELECT count(*) FROM public.comments
    WHERE session_id = NEW.session_id
      AND created_at > now() - interval '60 seconds'
  ) >= 3 THEN
    RAISE EXCEPTION 'Πολλά σχόλια σε σύντομο διάστημα. Δοκίμασε ξανά σε λίγο.';
  END IF;
  RETURN NEW;
END $$;

-- 5. Όχι σύνδεσμοι στα σχόλια. NOT VALID: ισχύει για τα νέα, δεν ελέγχει τα παλιά.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'comments_no_links') THEN
    ALTER TABLE public.comments
      ADD CONSTRAINT comments_no_links
      CHECK (body !~* '(https?://|www\.)') NOT VALID;
  END IF;
END $$;
