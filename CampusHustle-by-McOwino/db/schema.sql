CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 name VARCHAR(120) NOT NULL,
 email VARCHAR(254) NOT NULL UNIQUE,
 phone VARCHAR(25),
 password_hash TEXT NOT NULL,
 role VARCHAR(16) NOT NULL CHECK (role IN ('student','client','admin')),
 institution VARCHAR(180),
 course VARCHAR(180),
 bio TEXT,
 skills TEXT[] NOT NULL DEFAULT '{}',
 location VARCHAR(120),
 avatar_url TEXT,
 email_verified BOOLEAN NOT NULL DEFAULT FALSE,
 is_active BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS email_tokens (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL UNIQUE,
 purpose VARCHAR(20) NOT NULL CHECK (purpose IN ('verify','reset')),
 expires_at TIMESTAMPTZ NOT NULL,
 used_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS jobs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 client_id UUID NOT NULL REFERENCES users(id),
 title VARCHAR(180) NOT NULL,
 description TEXT NOT NULL,
 category VARCHAR(80) NOT NULL,
 job_type VARCHAR(20) NOT NULL CHECK (job_type IN ('gig','part_time')),
 location VARCHAR(140),
 remote BOOLEAN NOT NULL DEFAULT FALSE,
 pay_min NUMERIC(12,2),
 pay_max NUMERIC(12,2),
 currency VARCHAR(3) NOT NULL DEFAULT 'KES',
 deadline DATE,
 status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','paused','closed','rejected')),
 moderation_note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS applications (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
 student_id UUID NOT NULL REFERENCES users(id),
 cover_note TEXT NOT NULL,
 proposed_amount NUMERIC(12,2),
 status VARCHAR(20) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','shortlisted','accepted','rejected','withdrawn')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(job_id, student_id)
);
CREATE TABLE IF NOT EXISTS contracts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 job_id UUID NOT NULL REFERENCES jobs(id),
 client_id UUID NOT NULL REFERENCES users(id),
 student_id UUID NOT NULL REFERENCES users(id),
 application_id UUID REFERENCES applications(id),
 amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
 commission_rate NUMERIC(5,4) NOT NULL DEFAULT 0.1000,
 status VARCHAR(24) NOT NULL DEFAULT 'awaiting_payment' CHECK (status IN ('awaiting_payment','funded','in_progress','submitted','completed','cancelled','disputed')),
 deliverable_note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS payments (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 contract_id UUID NOT NULL REFERENCES contracts(id),
 client_id UUID NOT NULL REFERENCES users(id),
 student_id UUID NOT NULL REFERENCES users(id),
 amount NUMERIC(12,2) NOT NULL,
 currency VARCHAR(3) NOT NULL DEFAULT 'KES',
 provider VARCHAR(30) NOT NULL DEFAULT 'intasend',
 provider_invoice_id VARCHAR(180) UNIQUE,
 provider_checkout_id VARCHAR(180),
 status VARCHAR(20) NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated','pending','paid','failed','refunded')),
 raw_response JSONB,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS ledger (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES users(id),
 contract_id UUID REFERENCES contracts(id),
 payment_id UUID REFERENCES payments(id),
 entry_type VARCHAR(24) NOT NULL CHECK (entry_type IN ('earning','commission','withdrawal','adjustment')),
 amount NUMERIC(12,2) NOT NULL,
 description TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS withdrawal_requests (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 student_id UUID NOT NULL REFERENCES users(id),
 amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
 phone VARCHAR(25) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','paid')),
 admin_note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS reviews (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 contract_id UUID NOT NULL REFERENCES contracts(id),
 reviewer_id UUID NOT NULL REFERENCES users(id),
 reviewee_id UUID NOT NULL REFERENCES users(id),
 rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
 comment TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(contract_id, reviewer_id)
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id BIGSERIAL PRIMARY KEY,
 actor_id UUID REFERENCES users(id),
 action VARCHAR(100) NOT NULL,
 target_type VARCHAR(60),
 target_id TEXT,
 ip_hash TEXT,
 details JSONB NOT NULL DEFAULT '{}',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS jobs_status_created_idx ON jobs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS jobs_client_idx ON jobs(client_id);
CREATE INDEX IF NOT EXISTS applications_student_idx ON applications(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS applications_job_idx ON applications(job_id);
CREATE INDEX IF NOT EXISTS contracts_student_idx ON contracts(student_id, status);
CREATE INDEX IF NOT EXISTS payments_invoice_idx ON payments(provider_invoice_id);
CREATE INDEX IF NOT EXISTS ledger_user_idx ON ledger(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS tokens_expiry_idx ON email_tokens(expires_at);
