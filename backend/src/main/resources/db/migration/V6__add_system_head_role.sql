ALTER TABLE app_users DROP CONSTRAINT IF EXISTS app_users_role_check;
ALTER TABLE app_users DROP CONSTRAINT IF EXISTS chk_app_user_role;

ALTER TABLE app_users
    ADD CONSTRAINT chk_app_user_role
    CHECK (role IN ('STUDENT', 'WORKER', 'ADMIN', 'SYSTEM_HEAD'));
