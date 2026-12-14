-- ============================================================================
-- Migration 000008: Career Skills Catalog, Interview Prep & Readiness Helper
-- ============================================================================

ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS interview_prep jsonb NOT NULL DEFAULT '{}'::jsonb;

INSERT INTO public.skills (name, category, description) VALUES
  ('TypeScript', 'Programming', 'Typed JavaScript for scalable frontend and backend systems'),
  ('React', 'Frontend', 'Component-based modern web interfaces'),
  ('Node.js', 'Backend', 'Event-driven JavaScript runtime for APIs and services'),
  ('PostgreSQL', 'Database', 'Relational database design, indexing, and SQL optimization'),
  ('Data Structures & Algorithms', 'Core CS', 'Arrays, trees, graphs, dynamic programming, and complexity'),
  ('System Design', 'Architecture', 'Scalable distributed architectures, caching, and load balancing'),
  ('Python', 'Programming', 'General purpose, automation, backend, and ML engineering'),
  ('Docker', 'DevOps', 'Containerization and reproducible deployment workflows'),
  ('Operating Systems', 'Core CS', 'Processes, threads, scheduling, deadlocks, and memory'),
  ('Computer Networks', 'Core CS', 'TCP/IP, HTTP/HTTPS, DNS, routing, and security'),
  ('REST & GraphQL APIs', 'Backend', 'API contracts, authentication, and rate limiting'),
  ('Git & CI/CD', 'Tooling', 'Version control branching and automated testing pipelines')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.skill_requirements (role_name, skill_id, required_level, priority)
SELECT 'Full-Stack Engineer', id, 4, 'must_have' FROM public.skills WHERE name IN ('TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Data Structures & Algorithms', 'Git & CI/CD')
ON CONFLICT (role_name, skill_id) DO NOTHING;

INSERT INTO public.skill_requirements (role_name, skill_id, required_level, priority)
SELECT 'Full-Stack Engineer', id, 3, 'good_to_have' FROM public.skills WHERE name IN ('Docker', 'System Design', 'REST & GraphQL APIs')
ON CONFLICT (role_name, skill_id) DO NOTHING;

INSERT INTO public.skill_requirements (role_name, skill_id, required_level, priority)
SELECT 'Backend / Cloud Engineer', id, 4, 'must_have' FROM public.skills WHERE name IN ('Node.js', 'PostgreSQL', 'REST & GraphQL APIs', 'Docker', 'System Design', 'Operating Systems')
ON CONFLICT (role_name, skill_id) DO NOTHING;

INSERT INTO public.skill_requirements (role_name, skill_id, required_level, priority)
SELECT 'Backend / Cloud Engineer', id, 3, 'good_to_have' FROM public.skills WHERE name IN ('Python', 'Computer Networks', 'Git & CI/CD')
ON CONFLICT (role_name, skill_id) DO NOTHING;

INSERT INTO public.skill_requirements (role_name, skill_id, required_level, priority)
SELECT 'SDE Intern', id, 4, 'must_have' FROM public.skills WHERE name IN ('Data Structures & Algorithms', 'Python', 'Operating Systems', 'PostgreSQL', 'Git & CI/CD')
ON CONFLICT (role_name, skill_id) DO NOTHING;

INSERT INTO public.skill_requirements (role_name, skill_id, required_level, priority)
SELECT 'SDE Intern', id, 3, 'good_to_have' FROM public.skills WHERE name IN ('TypeScript', 'React', 'Computer Networks')
ON CONFLICT (role_name, skill_id) DO NOTHING;
