-- ============================================================================
-- Migration 000014: Execute SQL Sandbox via sql_sandbox_reader-owned SECURITY DEFINER
-- ============================================================================

GRANT sql_sandbox_reader TO postgres;
GRANT CREATE ON SCHEMA sql_sandbox TO sql_sandbox_reader;

CREATE OR REPLACE FUNCTION sql_sandbox.exec_inner(p_clean_query text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = sql_sandbox
AS $$
DECLARE
  v_rows jsonb;
BEGIN
  SET LOCAL statement_timeout = '2000';
  EXECUTE format('SELECT COALESCE(jsonb_agg(t), ''[]''::jsonb) FROM (SELECT * FROM (%s) sub LIMIT 100) t', p_clean_query)
  INTO v_rows;
  RETURN v_rows;
END;
$$;

ALTER FUNCTION sql_sandbox.exec_inner(text) OWNER TO sql_sandbox_reader;
REVOKE CREATE ON SCHEMA sql_sandbox FROM sql_sandbox_reader;
REVOKE ALL ON FUNCTION sql_sandbox.exec_inner(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sql_sandbox.exec_inner(text) TO postgres;

CREATE OR REPLACE FUNCTION public.run_sql_sandbox_query(p_query text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean text := trim(both ' ;' from coalesce(p_query, ''));
  v_lower text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_clean = '' THEN
    RAISE EXCEPTION 'Query cannot be empty';
  END IF;

  v_lower := lower(v_clean);

  IF NOT (v_lower ~ '^(select|with)\s') THEN
    RAISE EXCEPTION 'Only read-only SELECT queries are allowed in the SQL sandbox';
  END IF;

  IF v_clean LIKE '%;%'
     OR v_lower ~ '\y(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|execute|call|do|information_schema)\y'
     OR v_lower ~ '\y(public|auth|storage|extensions|pg_catalog)\s*\.'
     OR v_lower ~ '\ypg_' THEN
    RAISE EXCEPTION 'Disallowed SQL keyword or schema reference detected';
  END IF;

  RETURN sql_sandbox.exec_inner(v_clean);
END;
$$;
