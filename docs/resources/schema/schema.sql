-- ============================================
-- MAMAMED PRENATAL COMPANION
-- DATABASE SCHEMA - POSTGRESQL
-- ============================================


-- ============================================
-- 1. ROLES
-- ============================================

CREATE TABLE roles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ============================================
-- 2. CLINICS
-- ============================================

CREATE TABLE clinics (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    city VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ============================================
-- 3. USERS
-- ============================================

CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_id BIGINT NOT NULL,
    clinic_id BIGINT,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id),

    CONSTRAINT fk_users_clinic
        FOREIGN KEY (clinic_id)
        REFERENCES clinics(id),

    CONSTRAINT chk_users_failed_logins
        CHECK (failed_logins >= 0)
);


-- ============================================
-- 4. SYSTEM SETTINGS
-- ============================================

CREATE TABLE system_settings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    setting_key VARCHAR(60) NOT NULL UNIQUE,
    setting_value VARCHAR(255),
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_settings_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES users(id)
);


-- ============================================
-- 5. AUDIT LOGS
-- ============================================

CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT,
    action VARCHAR(60) NOT NULL,
    entity VARCHAR(60) NOT NULL,
    entity_id BIGINT,
    old_value JSONB,
    new_value JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
);


-- ============================================
-- 6. MOTHERS
-- ============================================

CREATE TABLE mothers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    clinic_id BIGINT NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    expected_due_date DATE,
    status VARCHAR(15) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_mothers_clinic
        FOREIGN KEY (clinic_id)
        REFERENCES clinics(id)
);


-- ============================================
-- 7. CONSENTS
-- ============================================

CREATE TABLE consents (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mother_id BIGINT NOT NULL,
    channel VARCHAR(10) NOT NULL,
    given_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    given_by BIGINT NOT NULL,
    withdrawn_at TIMESTAMPTZ,
    withdrawn_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_consents_mother
        FOREIGN KEY (mother_id)
        REFERENCES mothers(id),

    CONSTRAINT fk_consents_given_by
        FOREIGN KEY (given_by)
        REFERENCES users(id),

    CONSTRAINT fk_consents_withdrawn_by
        FOREIGN KEY (withdrawn_by)
        REFERENCES users(id)
);


-- ============================================
-- 8. CALENDAR RULES
-- ============================================

CREATE TABLE calendar_rules (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    visit_type VARCHAR(15) NOT NULL,
    label VARCHAR(80) NOT NULL,
    anchor VARCHAR(10) NOT NULL,
    offset_days INTEGER NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ============================================
-- 9. CHILDREN
-- ============================================

CREATE TABLE children (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mother_id BIGINT NOT NULL,
    birth_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_children_mother
        FOREIGN KEY (mother_id)
        REFERENCES mothers(id)
);


-- ============================================
-- 10. VISITS
-- ============================================

CREATE TABLE visits (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mother_id BIGINT NOT NULL,
    child_id BIGINT,
    rule_id BIGINT NOT NULL,
    visit_type VARCHAR(15) NOT NULL,
    scheduled_date DATE NOT NULL,
    original_date DATE,
    status VARCHAR(10) NOT NULL,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_visits_mother
        FOREIGN KEY (mother_id)
        REFERENCES mothers(id),

    CONSTRAINT fk_visits_child
        FOREIGN KEY (child_id)
        REFERENCES children(id),

    CONSTRAINT fk_visits_rule
        FOREIGN KEY (rule_id)
        REFERENCES calendar_rules(id),

    CONSTRAINT fk_visits_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES users(id),

    CONSTRAINT chk_visits_status
        CHECK (status IN ('PLANNED', 'ATTENDED', 'ABSENT', 'POSTPONED', 'CLOSED'))
);


-- ============================================
-- 11. REMINDERS
-- ============================================

CREATE TABLE reminders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    visit_id BIGINT NOT NULL,
    offset_days SMALLINT NOT NULL,
    scheduled_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(10) NOT NULL,
    attempts SMALLINT NOT NULL DEFAULT 0,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_reminders_visit
        FOREIGN KEY (visit_id)
        REFERENCES visits(id),

    CONSTRAINT uq_reminders_visit_offset
        UNIQUE (visit_id, offset_days),

    CONSTRAINT chk_reminders_attempts
        CHECK (attempts >= 0)
);


-- ============================================
-- 12. FOLLOW-UP CASES
-- ============================================

CREATE TABLE follow_up_cases (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    visit_id BIGINT NOT NULL UNIQUE,
    status VARCHAR(12) NOT NULL,
    attempts_count SMALLINT NOT NULL DEFAULT 0,
    opened_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_follow_up_cases_visit
        FOREIGN KEY (visit_id)
        REFERENCES visits(id),

    CONSTRAINT chk_follow_up_attempts_count
        CHECK (attempts_count >= 0)
);


-- ============================================
-- 13. FOLLOW-UP ATTEMPTS
-- ============================================

CREATE TABLE follow_up_attempts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    follow_up_case_id BIGINT NOT NULL,
    outcome VARCHAR(30) NOT NULL,
    level VARCHAR(25) NOT NULL,
    note TEXT,
    attempted_by BIGINT NOT NULL,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_attempts_follow_up_case
        FOREIGN KEY (follow_up_case_id)
        REFERENCES follow_up_cases(id),

    CONSTRAINT fk_attempts_user
        FOREIGN KEY (attempted_by)
        REFERENCES users(id)
);


-- ============================================

-- ============================================