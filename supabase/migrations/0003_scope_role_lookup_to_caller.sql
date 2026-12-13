-- Keep has_role's original contract while preventing callers from
-- checking another account's role through the exposed RPC endpoint.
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
    WHERE user_id = check_user_id
      AND check_user_id = (SELECT auth.uid())
      AND role = check_role
  );
$$;
