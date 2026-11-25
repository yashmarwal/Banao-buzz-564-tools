-- ====================================================================
-- DELETE MY ACCOUNT
-- A person can erase their own account in one step: the sign-in record, the profile (and with it their star, which
-- comes out of the count), their landing page, and everything they made or joined. Every table that mentions a
-- person is linked to the sign-in record with "delete along with it", so nothing is left behind; the test for this
-- looks at every uuid column in the database, so a table added later is covered too.
--
-- It needs the exact words as confirmation, so it cannot happen by a stray call, and it only ever deletes the caller.
-- It runs with its owner's rights because only the owner may delete from auth.users (the sign-in table).
-- ====================================================================

CREATE OR REPLACE FUNCTION public.delete_my_account(p_confirm TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := cloud.uid();
BEGIN
  IF p_confirm IS DISTINCT FROM 'delete my account' THEN
    PERFORM cloud.fail('invalid', 'confirm');
  END IF;
  DELETE FROM auth.users WHERE id = v_uid;
  RETURN jsonb_build_object('ok', true);
END;
$$;
SELECT cloud.expose('public.delete_my_account(text)'::regprocedure);
