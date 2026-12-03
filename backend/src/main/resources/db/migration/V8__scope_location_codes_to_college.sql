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
