-- ============================================================================
-- Migration 000011: Harden SQL Sandbox with Restricted Read-Only Role & \y Regex
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sql_sandbox_reader') THEN
    CREATE ROLE sql_sandbox_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END;
$$;

REVOKE ALL ON SCHEMA public FROM sql_sandbox_reader;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM sql_sandbox_reader;
GRANT USAGE ON SCHEMA sql_sandbox TO sql_sandbox_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA sql_sandbox TO sql_sandbox_reader;

CREATE OR REPLACE FUNCTION public.run_sql_sandbox_query(p_query text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = sql_sandbox
AS $$
DECLARE
  v_clean text := trim(both ' ;' from coalesce(p_query, ''));
  v_lower text;
  v_rows jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_clean = '' THEN
    RAISE EXCEPTION 'Query cannot be empty';
  END IF;

  v_lower := lower(v_clean);

  -- Allow strictly single SELECT or WITH ... SELECT statements
  IF NOT (v_lower ~ '^(select|with)\s') THEN
    RAISE EXCEPTION 'Only read-only SELECT queries are allowed in the SQL sandbox';
  END IF;

  -- Block semicolons, DDL/DML keywords, and cross-schema access (PostgreSQL \y word boundaries)
  IF v_clean LIKE '%;%'
     OR v_lower ~ '\y(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|execute|call|do|information_schema)\y'
     OR v_lower ~ '\y(public|auth|storage|extensions|pg_catalog)\s*\.'
     OR v_lower ~ '\ypg_' THEN
    RAISE EXCEPTION 'Disallowed SQL keyword or schema reference detected';
  END IF;

  SET LOCAL statement_timeout = '2000';
  SET LOCAL ROLE sql_sandbox_reader;
  EXECUTE format('SELECT COALESCE(jsonb_agg(t), ''[]''::jsonb) FROM (SELECT * FROM (%s) sub LIMIT 100) t', v_clean)
  INTO v_rows;

  RETURN v_rows;
END;
$$;
