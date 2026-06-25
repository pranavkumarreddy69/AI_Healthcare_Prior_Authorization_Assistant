-- Create types if they do not exist
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('PROVIDER', 'REVIEWER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE request_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'PROVIDER',
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    npi_number VARCHAR(10) UNIQUE,
    organization VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Prior Authorization Requests Table
CREATE TABLE IF NOT EXISTS prior_auth_requests (
    id SERIAL PRIMARY KEY,
    provider_id INT REFERENCES users(id) ON DELETE RESTRICT,
    patient_name VARCHAR(255) NOT NULL,
    patient_dob DATE NOT NULL,
    patient_policy_number VARCHAR(50) NOT NULL,
    diagnosis_code VARCHAR(15) NOT NULL,
    treatment_code VARCHAR(15) NOT NULL,
    clinical_notes TEXT,
    status request_status NOT NULL DEFAULT 'PENDING',
    supabase_file_url TEXT NOT NULL,
    raw_text TEXT,
    ai_summary JSONB,
    assigned_reviewer_id INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    request_id INT REFERENCES prior_auth_requests(id) ON DELETE CASCADE,
    reviewer_id INT REFERENCES users(id) ON DELETE RESTRICT,
    decision request_status NOT NULL,
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Status Logs Table
CREATE TABLE IF NOT EXISTS status_logs (
    id SERIAL PRIMARY KEY,
    request_id INT REFERENCES prior_auth_requests(id) ON DELETE CASCADE,
    status request_status NOT NULL,
    updated_by INT REFERENCES users(id) ON DELETE SET NULL,
    comments TEXT,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
