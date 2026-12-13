-- InkSpace security hardening.
-- Role helpers are referenced by RLS policies, so keep them executable by
-- API roles, but bind their checks to the caller's JWT identity rather than
-- trusting a caller-supplied user UUID.
CREATE OR REPLACE FUNCTION public.has_role(check_user_id uuid, check_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
      AND role = check_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_editor_or_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
      AND role IN ('editor', 'admin')
  );
$$;

-- This is an Auth trigger function, not an API/RPC endpoint.
REVOKE EXECUTE ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated;
