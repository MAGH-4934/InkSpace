-- Cache auth identity and role checks once per statement rather than once
-- per candidate row. Preserve each policy's existing roles and boolean logic.
DO $$
DECLARE
  p record;
  using_expr text;
  check_expr text;
  alter_sql text;
BEGIN
  FOR p IN
    SELECT c.relname AS table_name,
           pol.polname AS policy_name,
           pg_get_expr(pol.polqual, pol.polrelid) AS using_expression,
           pg_get_expr(pol.polwithcheck, pol.polrelid) AS check_expression
    FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND (
        COALESCE(pg_get_expr(pol.polqual, pol.polrelid), '') LIKE '%auth.uid()%'
        OR COALESCE(pg_get_expr(pol.polwithcheck, pol.polrelid), '') LIKE '%auth.uid()%'
      )
  LOOP
    using_expr := p.using_expression;
    check_expr := p.check_expression;

    IF using_expr IS NOT NULL THEN
      using_expr := replace(using_expr, 'auth.uid()', '(select auth.uid())');
      using_expr := replace(
        using_expr,
        'is_editor_or_admin((select auth.uid()))',
        '(select public.is_editor_or_admin((select auth.uid())))'
      );
    END IF;

    IF check_expr IS NOT NULL THEN
      check_expr := replace(check_expr, 'auth.uid()', '(select auth.uid())');
      check_expr := replace(
        check_expr,
        'is_editor_or_admin((select auth.uid()))',
        '(select public.is_editor_or_admin((select auth.uid())))'
      );
    END IF;

    alter_sql := format(
      'ALTER POLICY %I ON public.%I',
      p.policy_name,
      p.table_name
    );

    IF using_expr IS NOT NULL THEN
      alter_sql := alter_sql || format(' USING (%s)', using_expr);
    END IF;

    IF check_expr IS NOT NULL THEN
      alter_sql := alter_sql || format(' WITH CHECK (%s)', check_expr);
    END IF;

    EXECUTE alter_sql;
  END LOOP;
END
$$;