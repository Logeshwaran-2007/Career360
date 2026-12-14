-- ============================================================================
-- Migration 000007: Isolated SQL Practice Sandbox Schema (DBMS Module)
-- Strictly separated from public schema; executes read-only SELECT queries only.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS sql_sandbox;

CREATE TABLE IF NOT EXISTS sql_sandbox.departments (
  dept_id integer PRIMARY KEY,
  dept_name text NOT NULL,
  location text NOT NULL
);

CREATE TABLE IF NOT EXISTS sql_sandbox.employees (
  emp_id integer PRIMARY KEY,
  full_name text NOT NULL,
  dept_id integer REFERENCES sql_sandbox.departments(dept_id),
  job_title text NOT NULL,
  salary numeric(10,2) NOT NULL,
  hire_date date NOT NULL,
  manager_id integer
);

CREATE TABLE IF NOT EXISTS sql_sandbox.customers (
  customer_id integer PRIMARY KEY,
  name text NOT NULL,
  city text NOT NULL
);

CREATE TABLE IF NOT EXISTS sql_sandbox.orders (
  order_id integer PRIMARY KEY,
  customer_id integer REFERENCES sql_sandbox.customers(customer_id),
  amount numeric(10,2) NOT NULL,
  order_date date NOT NULL,
  status text NOT NULL
);

INSERT INTO sql_sandbox.departments VALUES
  (10, 'Engineering', 'Bengaluru'),
  (20, 'Product', 'Hyderabad'),
  (30, 'Data Science', 'Pune'),
  (40, 'Security', 'Chennai')
ON CONFLICT DO NOTHING;

INSERT INTO sql_sandbox.employees VALUES
  (1, 'Aarav Sharma', 10, 'Principal Engineer', 240000, '2021-03-15', NULL),
  (2, 'Priya Nair', 10, 'Senior Backend Dev', 180000, '2022-07-01', 1),
  (3, 'Rohan Verma', 20, 'Product Manager', 195000, '2021-11-10', NULL),
  (4, 'Sneha Iyer', 30, 'ML Engineer', 210000, '2023-01-20', 1),
  (5, 'Vikram Patel', 30, 'Data Analyst', 135000, '2024-02-05', 4),
  (6, 'Ananya Rao', 40, 'Security Architect', 225000, '2022-09-12', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO sql_sandbox.customers VALUES
  (101, 'Meera Krishnan', 'Bengaluru'),
  (102, 'Karthik Reddy', 'Hyderabad'),
  (103, 'Divya Menon', 'Mumbai'),
  (104, 'Arjun Mehta', 'Pune')
ON CONFLICT DO NOTHING;

INSERT INTO sql_sandbox.orders VALUES
  (1001, 101, 12500.00, '2026-10-01', 'completed'),
  (1002, 101, 4500.00, '2026-10-15', 'completed'),
  (1003, 102, 8900.00, '2026-10-20', 'pending'),
  (1004, 103, 19200.00, '2026-11-02', 'completed'),
  (1005, 104, 3100.00, '2026-11-18', 'cancelled')
ON CONFLICT DO NOTHING;

-- Read-only query executor scoped strictly to sql_sandbox schema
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

  -- Block semicolons, DDL/DML keywords, and cross-schema access
  IF v_clean LIKE '%;%'
     OR v_lower ~ '\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|execute|call|do|pg_|information_schema|public\.|auth\.|storage\.)\b' THEN
    RAISE EXCEPTION 'Disallowed SQL keyword or schema reference detected';
  END IF;

  SET LOCAL statement_timeout = '2000';
  EXECUTE format('SELECT COALESCE(jsonb_agg(t), ''[]''::jsonb) FROM (SELECT * FROM (%s) sub LIMIT 100) t', v_clean)
  INTO v_rows;

  RETURN v_rows;
END;
$$;
