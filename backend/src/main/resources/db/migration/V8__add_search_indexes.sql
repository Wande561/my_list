-- Trigram indexes make the existing ILIKE '%term%' search indexed instead of
-- a sequential scan, and keep working for partial words ("mee" -> meeting).
-- The extension is installed in `public` explicitly so per-schema migrations
-- (the integration-test schema) all share one copy.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

CREATE INDEX IF NOT EXISTS idx_tasks_title_trgm
    ON tasks USING gin (lower(title) public.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_tasks_description_trgm
    ON tasks USING gin (lower(coalesce(description, '')) public.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_categories_name_trgm
    ON categories USING gin (lower(name) public.gin_trgm_ops);
