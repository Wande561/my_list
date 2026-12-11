ALTER TABLE tasks
    ADD COLUMN recurrence VARCHAR(16) NOT NULL DEFAULT 'NONE';

ALTER TABLE tasks
    ADD COLUMN remind_at TIMESTAMPTZ;

ALTER TABLE tasks
    ADD COLUMN reminded_at TIMESTAMPTZ;

ALTER TABLE tasks
    ADD COLUMN spawned_at TIMESTAMPTZ;

ALTER TABLE tasks
    ADD CONSTRAINT ck_tasks_recurrence
        CHECK (recurrence IN ('NONE', 'DAILY', 'WEEKLY', 'MONTHLY'));

CREATE INDEX idx_tasks_remind_at ON tasks (remind_at) WHERE remind_at IS NOT NULL;
