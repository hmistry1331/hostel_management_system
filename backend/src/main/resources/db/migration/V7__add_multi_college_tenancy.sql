CREATE TABLE IF NOT EXISTS colleges (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(160) NOT NULL UNIQUE,
    wing_count INTEGER NOT NULL DEFAULT 0,
    subwing_count INTEGER NOT NULL DEFAULT 0,
    floor_count INTEGER NOT NULL DEFAULT 0,
    room_count INTEGER NOT NULL DEFAULT 0,
    registered BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_colleges_name_ci ON colleges (LOWER(name));
ALTER TABLE colleges ADD COLUMN IF NOT EXISTS registered BOOLEAN NOT NULL DEFAULT FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS uk_app_users_single_system_head
    ON app_users (role) WHERE role = 'SYSTEM_HEAD';

INSERT INTO colleges (name, wing_count, subwing_count, floor_count, room_count)
VALUES ('DAIICT', 0, 0, 0, 0)
ON CONFLICT DO NOTHING;

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS college_id BIGINT REFERENCES colleges(id);
ALTER TABLE workers ADD COLUMN IF NOT EXISTS college_id BIGINT REFERENCES colleges(id);
ALTER TABLE job_requests ADD COLUMN IF NOT EXISTS college_id BIGINT REFERENCES colleges(id);
ALTER TABLE job_requests ADD COLUMN IF NOT EXISTS location_id BIGINT;

CREATE TABLE IF NOT EXISTS hostel_locations (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    code VARCHAR(100) NOT NULL,
    name VARCHAR(120) NOT NULL,
    level_name VARCHAR(30) NOT NULL,
    parent_id BIGINT REFERENCES hostel_locations(id),
    CONSTRAINT uk_location_college_code UNIQUE (college_id, code)
);

DO $$
DECLARE
    code_column SMALLINT;
    college_column SMALLINT;
    constraint_name TEXT;
BEGIN
    SELECT attnum INTO code_column
    FROM pg_attribute
    WHERE attrelid = 'hostel_locations'::regclass
      AND attname = 'code'
      AND NOT attisdropped;

    SELECT attnum INTO college_column
    FROM pg_attribute
    WHERE attrelid = 'hostel_locations'::regclass
      AND attname = 'college_id'
      AND NOT attisdropped;

    FOR constraint_name IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'hostel_locations'::regclass
          AND contype = 'u'
          AND cardinality(conkey) = 1
          AND conkey[1] = code_column
    LOOP
        EXECUTE format('ALTER TABLE hostel_locations DROP CONSTRAINT %I', constraint_name);
    END LOOP;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'hostel_locations'::regclass
          AND contype = 'u'
          AND cardinality(conkey) = 2
          AND conkey @> ARRAY[college_column, code_column]::SMALLINT[]
    ) THEN
        ALTER TABLE hostel_locations
            ADD CONSTRAINT uk_location_college_code UNIQUE (college_id, code);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_job_request_location'
          AND conrelid = 'job_requests'::regclass
    ) THEN
        ALTER TABLE job_requests
            ADD CONSTRAINT fk_job_request_location
            FOREIGN KEY (location_id) REFERENCES hostel_locations(id);
    END IF;
END $$;

UPDATE app_users
SET college_id = (SELECT id FROM colleges WHERE LOWER(name) = LOWER('DAIICT'))
WHERE college_id IS NULL AND role <> 'SYSTEM_HEAD';

UPDATE workers
SET college_id = (SELECT id FROM colleges WHERE LOWER(name) = LOWER('DAIICT'))
WHERE college_id IS NULL;

UPDATE job_requests
SET college_id = (SELECT id FROM colleges WHERE LOWER(name) = LOWER('DAIICT'))
WHERE college_id IS NULL;
