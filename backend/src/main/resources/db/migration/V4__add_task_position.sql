ALTER TABLE tasks ADD COLUMN position INTEGER NOT NULL DEFAULT 0;

WITH ranked AS (
    SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY created_at, id) - 1 AS rn
    FROM tasks
)
UPDATE tasks
SET position = ranked.rn
FROM ranked
WHERE tasks.id = ranked.id;

CREATE INDEX idx_tasks_user_position ON tasks (user_id, position);
