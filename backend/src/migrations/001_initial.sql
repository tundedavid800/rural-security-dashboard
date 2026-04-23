-- Rural Community Security Intelligence Dashboard
-- Initial Database Schema
-- NDPR Compliant | Defensive Civilian Protection System

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================
-- ROLES ENUM
-- =============================================
CREATE TYPE user_role AS ENUM ('admin', 'security_commander', 'community_reporter', 'observer');
CREATE TYPE threat_status AS ENUM ('green', 'yellow', 'red');
CREATE TYPE incident_type AS ENUM (
  'armed_attack', 'armed_group_sighting', 'kidnapping', 'cattle_rustling',
  'banditry', 'suspicious_movement', 'ied_found', 'ambush', 'village_raid', 'other'
);
CREATE TYPE alert_status AS ENUM ('sent', 'acknowledged', 'escalated', 'resolved');
CREATE TYPE escalation_level AS ENUM ('1_community', '2_police', '3_army', '4_dss', '5_federal');

-- =============================================
-- USERS TABLE
-- =============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'observer',
  assigned_community_id UUID,
  is_active BOOLEAN DEFAULT true,
  two_factor_secret VARCHAR(64),
  two_factor_enabled BOOLEAN DEFAULT true,
  last_login TIMESTAMPTZ,
  failed_login_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- =============================================
-- COMMUNITIES TABLE
-- =============================================
CREATE TABLE communities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(10) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  state VARCHAR(100) NOT NULL,
  lga VARCHAR(150) NOT NULL,
  ward VARCHAR(150),
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  population INTEGER,
  threat_status threat_status DEFAULT 'green',
  security_contact_name VARCHAR(150),
  security_contact_phone VARCHAR(20),
  security_contact_unit VARCHAR(200),
  assigned_force VARCHAR(200),
  notes TEXT,
  last_incident_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_communities_state ON communities(state);
CREATE INDEX idx_communities_status ON communities(threat_status);

-- =============================================
-- INCIDENTS TABLE
-- =============================================
CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reference_number VARCHAR(30) UNIQUE NOT NULL,
  community_id UUID NOT NULL REFERENCES communities(id) ON DELETE RESTRICT,
  reported_by UUID NOT NULL REFERENCES users(id),
  incident_type incident_type NOT NULL,
  description TEXT NOT NULL,

  -- Location data
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),
  location_description VARCHAR(500),

  -- Attacker description
  group_name VARCHAR(200),
  estimated_persons INTEGER,
  weapons_observed TEXT[],
  vehicle_types TEXT[],
  approach_direction VARCHAR(100),
  approach_coordinates JSONB,

  -- Severity & status
  threat_level INTEGER CHECK (threat_level BETWEEN 1 AND 5) DEFAULT 3,
  casualties_reported INTEGER DEFAULT 0,
  is_ongoing BOOLEAN DEFAULT false,

  -- Verification
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES users(id),
  verified_at TIMESTAMPTZ,

  -- Media
  evidence_files TEXT[],

  -- Timestamps
  incident_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_incidents_community ON incidents(community_id);
CREATE INDEX idx_incidents_type ON incidents(incident_type);
CREATE INDEX idx_incidents_at ON incidents(incident_at DESC);
CREATE INDEX idx_incidents_level ON incidents(threat_level);

-- =============================================
-- ALERTS TABLE
-- =============================================
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  community_id UUID NOT NULL REFERENCES communities(id),
  status alert_status DEFAULT 'sent',
  escalation_level escalation_level DEFAULT '1_community',

  recipients JSONB NOT NULL DEFAULT '[]',
  message_body TEXT NOT NULL,

  sent_at TIMESTAMPTZ DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by UUID REFERENCES users(id),
  escalated_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,

  sms_count INTEGER DEFAULT 0,
  whatsapp_count INTEGER DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_alerts_incident ON alerts(incident_id);
CREATE INDEX idx_alerts_status ON alerts(status);
CREATE INDEX idx_alerts_sent_at ON alerts(sent_at DESC);

-- =============================================
-- ALERT ACKNOWLEDGMENTS TABLE
-- =============================================
CREATE TABLE alert_acknowledgments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  alert_id UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  acknowledged_by_name VARCHAR(150),
  acknowledged_by_role VARCHAR(100),
  acknowledged_by_phone VARCHAR(20),
  message TEXT,
  acknowledged_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- AUDIT LOGS TABLE
-- =============================================
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50),
  resource_id UUID,
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);

-- =============================================
-- ALERT RECIPIENTS (contact directory)
-- =============================================
CREATE TABLE alert_recipients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(150) NOT NULL,
  organization VARCHAR(200) NOT NULL,
  role_category VARCHAR(100) NOT NULL, -- army, police, dss, ngo, lga, community_leader
  phone VARCHAR(20) NOT NULL,
  whatsapp_number VARCHAR(20),
  email VARCHAR(255),
  state VARCHAR(100),
  lga VARCHAR(150),
  escalation_order INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- REFRESH TOKENS
-- =============================================
CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);

-- =============================================
-- SEED: Default Admin User
-- Password: Admin@Secure2024! (bcrypt)
-- CHANGE IMMEDIATELY IN PRODUCTION
-- =============================================
INSERT INTO users (full_name, email, phone, password_hash, role, two_factor_enabled)
VALUES (
  'System Administrator',
  'admin@ruralsecu.ng',
  '+2348000000000',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeAoOSGKRNvWFyQO2', -- Admin@Secure2024!
  'admin',
  false
);

-- =============================================
-- SEED: Sample Nigerian Communities
-- =============================================
INSERT INTO communities (code, name, state, lga, ward, latitude, longitude, population, threat_status, security_contact_name, security_contact_phone, security_contact_unit, assigned_force) VALUES
('C001', 'Chibok', 'Borno', 'Chibok', 'Chibok Central', 10.8667, 12.8500, 66481, 'yellow', 'Col. Abubakar Musa', '+2348034567890', '7 Division Nigerian Army', 'Operation Hadin Kai'),
('C002', 'Gwoza', 'Borno', 'Gwoza', 'Gwoza Town', 11.0500, 13.6833, 271111, 'red', 'Supt. Ibrahim Yusuf', '+2348067890123', 'Borno State Police Command', 'JTF Operation Hadin Kai'),
('C003', 'Damboa', 'Borno', 'Damboa', 'Damboa Central', 11.1667, 12.6833, 62000, 'yellow', 'ASP Halima Garba', '+2348023456789', 'Damboa Divisional Police', 'Nigerian Army 7 Division'),
('C004', 'Birnin Gwari', 'Kaduna', 'Birnin Gwari', 'Birnin Gwari Ward', 11.0000, 6.5333, 95000, 'red', 'CSP Usman Aliyu', '+2348056781234', 'Kaduna State Police Command', 'Operation Safe Haven'),
('C005', 'Shiroro', 'Niger', 'Shiroro', 'Shiroro Central', 10.4000, 6.0500, 320000, 'red', 'DCP Mohammed Tanko', '+2348078902345', 'Niger State Police Command', 'Operation Whirl Stroke'),
('C006', 'Anka', 'Zamfara', 'Anka', 'Anka Central', 12.0833, 5.9333, 112000, 'yellow', 'SP Lawal Sani', '+2348089013456', 'Zamfara State Police', 'Operation Hadarin Daji'),
('C007', 'Kankara', 'Katsina', 'Kankara', 'Kankara Town', 12.7500, 7.4667, 83000, 'green', 'Insp. Fatima Bello', '+2348012345678', 'Katsina State Police', 'Operation Sahel Sanity'),
('C008', 'Barkin Ladi', 'Plateau', 'Barkin Ladi', 'Barkin Ladi Central', 9.5167, 8.9167, 145000, 'yellow', 'AIG Emmanuel Dogo', '+2348045678901', 'Plateau State Police', 'STF Operation Safe Haven'),
('C009', 'Mangu', 'Plateau', 'Mangu', 'Mangu Central', 9.7167, 9.0500, 320000, 'green', 'CSP Peter Audu', '+2348056789012', 'Plateau State CID', 'STF Plateau State'),
('C010', 'Dandume', 'Katsina', 'Dandume', 'Dandume Ward', 12.7167, 7.0000, 67000, 'green', 'SP Aminu Maigari', '+2348034890123', 'Katsina State Police', 'Operation Sahel Sanity'),
('C011', 'Rafi', 'Niger', 'Rafi', 'Tegina Ward', 10.8500, 5.7000, 184000, 'yellow', 'DSP Isah Abdullahi', '+2348023901234', 'Niger State Police', 'Operation Whirl Stroke'),
('C012', 'Munya', 'Niger', 'Munya', 'Munya Central', 10.9667, 6.3333, 98000, 'green', 'Insp. Grace Ladan', '+2348090123456', 'Niger State Police Command', 'Operation Whirl Stroke');

-- Sample Alert Recipients
INSERT INTO alert_recipients (name, organization, role_category, phone, whatsapp_number, state, escalation_order) VALUES
('GOC 7 Division', 'Nigerian Army 7 Division', 'army', '+2348000000001', '+2348000000001', 'Borno', 1),
('Commissioner of Police Borno', 'Borno State Police Command', 'police', '+2348000000002', '+2348000000002', 'Borno', 1),
('DSS Borno State', 'Department of State Services', 'dss', '+2348000000003', NULL, 'Borno', 2),
('Borno LGA Emergency', 'Borno Local Government', 'lga', '+2348000000004', '+2348000000004', 'Borno', 1),
('UNICEF Nigeria Security', 'UNICEF Nigeria', 'ngo', '+2348000000005', '+2348000000005', NULL, 3),
('Commissioner of Police Kaduna', 'Kaduna State Police Command', 'police', '+2348000000006', '+2348000000006', 'Kaduna', 1),
('GOC 1 Division Army', 'Nigerian Army 1 Division', 'army', '+2348000000007', '+2348000000007', 'Kaduna', 1);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_communities_updated_at BEFORE UPDATE ON communities FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_incidents_updated_at BEFORE UPDATE ON incidents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
