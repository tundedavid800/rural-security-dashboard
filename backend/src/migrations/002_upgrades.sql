-- =============================================
-- UPGRADE 5–9: Hospitals, Schools, Routes,
-- Cascade Alerts, Recipient Registry
-- =============================================

-- Extend user roles
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'army_liaison';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'police_commander';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'dss_officer';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'medical_responder';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'school_safety_officer';

-- Security PIN for classified route access (hashed)
ALTER TABLE users ADD COLUMN IF NOT EXISTS security_pin_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS pin_verified_at TIMESTAMPTZ;

-- =============================================
-- HOSPITALS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS hospitals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(200) NOT NULL,
  type VARCHAR(100) NOT NULL, -- Teaching Hospital, Federal Medical Centre, General Hospital, Primary Health Centre
  state VARCHAR(100) NOT NULL,
  lga VARCHAR(150) NOT NULL,
  address TEXT,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  emergency_phone VARCHAR(20) NOT NULL,
  emergency_whatsapp VARCHAR(20),
  medical_director_email VARCHAR(255),
  bed_capacity INTEGER,
  has_surgery BOOLEAN DEFAULT false,
  has_blood_bank BOOLEAN DEFAULT false,
  has_icu BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_hospitals_state ON hospitals(state);

-- =============================================
-- HOSPITAL ALERT EVENTS
-- =============================================
CREATE TABLE IF NOT EXISTS hospital_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  hospital_id UUID NOT NULL REFERENCES hospitals(id),
  distance_km DECIMAL(8,2) NOT NULL,
  estimated_arrival_minutes INTEGER,
  injury_types TEXT[],
  estimated_casualties INTEGER,
  sms_sent BOOLEAN DEFAULT false,
  whatsapp_sent BOOLEAN DEFAULT false,
  email_sent BOOLEAN DEFAULT false,
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

-- Hospital updates (casualties received, blood needs, evac requests)
CREATE TABLE IF NOT EXISTS hospital_status_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  hospital_id UUID NOT NULL REFERENCES hospitals(id),
  updated_by UUID NOT NULL REFERENCES users(id),
  casualties_received INTEGER DEFAULT 0,
  blood_types_needed TEXT[],
  requesting_air_evacuation BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- SCHOOLS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS schools (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(200) NOT NULL,
  type VARCHAR(100) NOT NULL, -- Primary, Secondary, Federal Government College
  community_id UUID REFERENCES communities(id),
  state VARCHAR(100) NOT NULL,
  lga VARCHAR(150) NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  principal_phone VARCHAR(20) NOT NULL,
  vice_principal_phone VARCHAR(20),
  safety_officer_phone VARCHAR(20),
  parent_broadcast_list TEXT[], -- List of parent phone numbers
  student_population INTEGER,
  has_designated_safe_room BOOLEAN DEFAULT false,
  military_escort_contact VARCHAR(20),
  evacuation_route_notes TEXT,
  -- Evacuation route as ordered waypoints: [{lat, lon, label}]
  evacuation_route JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_schools_community ON schools(community_id);
CREATE INDEX IF NOT EXISTS idx_schools_state ON schools(state);

-- School safety alerts
CREATE TABLE IF NOT EXISTS school_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES schools(id),
  distance_km DECIMAL(8,2) NOT NULL,
  safety_zone VARCHAR(20) NOT NULL, -- GREEN, AMBER, RED, EVACUATION
  recommended_action TEXT NOT NULL,
  sms_sent BOOLEAN DEFAULT false,
  whatsapp_sent BOOLEAN DEFAULT false,
  parent_sms_sent BOOLEAN DEFAULT false,
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

-- School status updates during incidents
CREATE TABLE IF NOT EXISTS school_status_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES schools(id),
  updated_by UUID NOT NULL REFERENCES users(id),
  status VARCHAR(50) NOT NULL, -- locked_down, evacuating, all_clear, need_escort
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- CASCADE ALERTS TABLE (Upgrade 8)
-- =============================================
CREATE TABLE IF NOT EXISTS cascade_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  community_id UUID NOT NULL REFERENCES communities(id),
  distance_km DECIMAL(8,2) NOT NULL,
  zone VARCHAR(20) NOT NULL, -- immediate (0-15), warning (15-40), awareness (40-80)
  alert_level INTEGER NOT NULL, -- 1, 2, 3
  message_sent TEXT NOT NULL,
  sms_sent BOOLEAN DEFAULT false,
  whatsapp_sent BOOLEAN DEFAULT false,
  notified_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cascade_incident ON cascade_alerts(incident_id);

-- =============================================
-- FLEEING ROUTE INTELLIGENCE (Upgrade 5B)
-- =============================================
CREATE TABLE IF NOT EXISTS fleeing_route_intelligence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  generated_by UUID NOT NULL REFERENCES users(id),
  -- Route coordinates stored as JSONB arrays
  primary_route JSONB NOT NULL,   -- [{lat, lon, label}]
  secondary_route JSONB,
  tertiary_route JSONB,
  -- Interception points
  interception_points JSONB,      -- [{lat, lon, label, eta_minutes, nearest_checkpoint}]
  -- Analysis
  analysis_notes TEXT,
  vehicle_type_assumed VARCHAR(100),
  estimated_speed_kmh INTEGER,
  terrain_notes TEXT,
  is_classified BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Route data access audit
CREATE TABLE IF NOT EXISTS route_access_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  route_id UUID NOT NULL REFERENCES fleeing_route_intelligence(id) ON DELETE CASCADE,
  accessed_by UUID NOT NULL REFERENCES users(id),
  access_reason VARCHAR(50) NOT NULL, -- interception, pursuit, blocking, intelligence_only
  ip_address INET,
  device_info TEXT,
  accessed_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- RECIPIENT REGISTRY (Upgrade 9) — Extended
-- =============================================
ALTER TABLE alert_recipients ADD COLUMN IF NOT EXISTS alert_level INTEGER DEFAULT 1;
ALTER TABLE alert_recipients ADD COLUMN IF NOT EXISTS secondary_phone VARCHAR(20);
ALTER TABLE alert_recipients ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE alert_recipients ADD COLUMN IF NOT EXISTS title VARCHAR(150);
ALTER TABLE alert_recipients ADD COLUMN IF NOT EXISTS preferred_contact VARCHAR(20) DEFAULT 'sms';
ALTER TABLE alert_recipients ADD COLUMN IF NOT EXISTS last_notified_at TIMESTAMPTZ;
ALTER TABLE alert_recipients ADD COLUMN IF NOT EXISTS lga VARCHAR(150);

-- =============================================
-- SECURE IN-SYSTEM MESSAGING (Cascade comms)
-- =============================================
CREATE TABLE IF NOT EXISTS community_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID REFERENCES incidents(id) ON DELETE SET NULL,
  from_community_id UUID NOT NULL REFERENCES communities(id),
  to_community_id UUID REFERENCES communities(id), -- NULL = broadcast
  sent_by UUID NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_community_messages_incident ON community_messages(incident_id);

-- =============================================
-- SEED: Sample Hospitals (Upgrade 6)
-- =============================================
INSERT INTO hospitals (name, type, state, lga, latitude, longitude, emergency_phone, emergency_whatsapp, medical_director_email, bed_capacity, has_surgery, has_blood_bank, has_icu) VALUES
('University of Maiduguri Teaching Hospital', 'Teaching Hospital', 'Borno', 'Jere', 11.8311, 13.1606, '+2347030000001', '+2347030000001', 'md@umth.edu.ng', 850, true, true, true),
('Federal Medical Centre Nguru', 'Federal Medical Centre', 'Yobe', 'Nguru', 12.8789, 10.4562, '+2347030000002', '+2347030000002', 'md@fmcnguru.gov.ng', 250, true, true, false),
('Borno State Specialist Hospital', 'State Specialist', 'Borno', 'Maiduguri', 11.8460, 13.1602, '+2347030000003', '+2347030000003', 'md@bornoshospital.gov.ng', 400, true, true, true),
('St. Gerard''s Catholic Hospital', 'Mission Hospital', 'Borno', 'Maiduguri', 11.8339, 13.1543, '+2347030000004', '+2347030000004', 'info@stgerards.ng', 150, true, false, false),
('Barau Dikko Teaching Hospital', 'Teaching Hospital', 'Kaduna', 'Kaduna North', 10.5260, 7.4378, '+2347030000005', '+2347030000005', 'md@bdth.edu.ng', 600, true, true, true),
('General Hospital Birnin Gwari', 'General Hospital', 'Kaduna', 'Birnin Gwari', 11.0023, 6.5121, '+2347030000006', '+2347030000006', NULL, 100, true, false, false),
('Federal Medical Centre Bida', 'Federal Medical Centre', 'Niger', 'Bida', 9.0820, 6.0105, '+2347030000007', '+2347030000007', 'md@fmcbida.gov.ng', 300, true, true, true),
('General Hospital Kontagora', 'General Hospital', 'Niger', 'Kontagora', 10.3962, 5.4726, '+2347030000008', '+2347030000008', NULL, 120, true, false, false),
('Plateau State Specialist Hospital', 'State Specialist', 'Plateau', 'Jos North', 9.8965, 8.8583, '+2347030000009', '+2347030000009', 'md@pssh.gov.ng', 500, true, true, true),
('General Hospital Shendam', 'General Hospital', 'Plateau', 'Shendam', 9.1110, 9.5260, '+2347030000010', NULL, NULL, 80, false, false, false),
('Federal Medical Centre Katsina', 'Federal Medical Centre', 'Katsina', 'Katsina', 12.9890, 7.5993, '+2347030000011', '+2347030000011', 'md@fmckatsina.gov.ng', 350, true, true, true),
('General Hospital Anka', 'General Hospital', 'Zamfara', 'Anka', 12.0789, 5.9201, '+2347030000012', NULL, NULL, 80, true, false, false)
ON CONFLICT DO NOTHING;

-- =============================================
-- SEED: Sample Schools (Upgrade 7)
-- =============================================
INSERT INTO schools (name, type, state, lga, latitude, longitude, principal_phone, vice_principal_phone, safety_officer_phone, student_population, has_designated_safe_room, military_escort_contact, evacuation_route_notes) VALUES
('Government Secondary School Chibok', 'Secondary', 'Borno', 'Chibok', 10.8689, 12.8523, '+2348011110001', '+2348011110002', '+2348011110003', 540, true, '+2348034567890', 'Evacuate south along Chibok-Damboa road to Assembly Point A'),
('Chibok Central Primary School', 'Primary', 'Borno', 'Chibok', 10.8645, 12.8478, '+2348011110004', '+2348011110005', NULL, 380, false, '+2348034567890', 'Evacuate to Government Secondary School compound'),
('Government Secondary School Gwoza', 'Secondary', 'Borno', 'Gwoza', 11.0523, 13.6812, '+2348011110006', '+2348011110007', '+2348011110008', 620, true, '+2348067890123', 'Evacuate west towards Gwoza town centre assembly point'),
('Federal Government College Damboa', 'Federal Government College', 'Borno', 'Damboa', 11.1689, 12.6812, '+2348011110009', '+2348011110010', '+2348011110011', 890, true, '+2348023456789', 'Evacuate to FGC Damboa emergency assembly field — north exit'),
('Government Secondary School Birnin Gwari', 'Secondary', 'Kaduna', 'Birnin Gwari', 11.0023, 6.5367, '+2348011110012', '+2348011110013', '+2348011110014', 710, true, '+2348056781234', 'Evacuate east on Kaduna road — Assembly Point at police barracks gate'),
('Birnin Gwari Primary School', 'Primary', 'Kaduna', 'Birnin Gwari', 10.9978, 6.5289, '+2348011110015', '+2348011110016', NULL, 450, false, '+2348056781234', 'Move to secondary school compound for joint evacuation'),
('Government Secondary School Shiroro', 'Secondary', 'Niger', 'Shiroro', 10.4023, 6.0523, '+2348011110017', '+2348011110018', '+2348011110019', 580, true, '+2348078902345', 'Evacuate south to Shiroro Dam road — military escort point'),
('Federal Government College Minna', 'Federal Government College', 'Niger', 'Chanchaga', 9.6139, 6.5569, '+2348011110020', '+2348011110021', '+2348011110022', 1100, true, '+2348078902345', 'Minna FGC internal emergency protocol — lockdown to safe hall'),
('Anka Secondary School', 'Secondary', 'Zamfara', 'Anka', 12.0856, 5.9367, '+2348011110023', '+2348011110024', NULL, 420, false, '+2348089013456', 'Evacuate north to Anka town administrative office'),
('Government Secondary School Kankara', 'Secondary', 'Katsina', 'Kankara', 12.7523, 7.4689, '+2348011110025', '+2348011110026', '+2348011110027', 640, true, '+2348012345678', 'Evacuate west to Kankara police station — use back route'),
('Barkin Ladi Secondary School', 'Secondary', 'Plateau', 'Barkin Ladi', 9.5189, 8.9189, '+2348011110028', '+2348011110029', NULL, 510, true, '+2348045678901', 'Evacuate north to STF base Barkin Ladi'),
('St. Luke''s Primary School Mangu', 'Primary', 'Plateau', 'Mangu', 9.7189, 9.0523, '+2348011110030', '+2348011110031', NULL, 340, false, '+2348056789012', 'Evacuate to Mangu town church compound — designated shelter')
ON CONFLICT DO NOTHING;

-- =============================================
-- SEED: Recipient Registry (Upgrade 9)
-- =============================================
-- Clear and rebuild with alert levels
DELETE FROM alert_recipients WHERE created_at > NOW() - INTERVAL '1 year';

INSERT INTO alert_recipients (name, title, organization, role_category, phone, secondary_phone, whatsapp_number, email, state, lga, alert_level, escalation_order, is_active, preferred_contact) VALUES
-- LEVEL 1 — Community
('Vigilante Commander Chibok', 'Commander', 'Chibok Vigilante Group', 'community_leader', '+2348100000001', NULL, '+2348100000001', NULL, 'Borno', 'Chibok', 1, 1, true, 'sms'),
('District Head Chibok', 'District Head', 'Chibok Traditional Council', 'community_leader', '+2348100000002', NULL, '+2348100000002', NULL, 'Borno', 'Chibok', 1, 1, true, 'whatsapp'),
('Vigilante Commander Shiroro', 'Commander', 'Shiroro Vigilante Group', 'community_leader', '+2348100000003', NULL, '+2348100000003', NULL, 'Niger', 'Shiroro', 1, 1, true, 'sms'),
-- LEVEL 2 — District
('DPO Chibok Division', 'Divisional Police Officer', 'Nigeria Police Force', 'police', '+2348100000004', '+2348100000014', '+2348100000004', 'dpo.chibok@npf.gov.ng', 'Borno', 'Chibok', 2, 1, true, 'sms'),
('DPO Birnin Gwari Division', 'Divisional Police Officer', 'Nigeria Police Force', 'police', '+2348100000005', NULL, '+2348100000005', 'dpo.birnin@npf.gov.ng', 'Kaduna', 'Birnin Gwari', 2, 1, true, 'sms'),
('LGA Chairman Shiroro', 'LGA Chairman', 'Shiroro Local Government', 'lga', '+2348100000006', '+2348100000016', '+2348100000006', 'chairman@shiroro.gov.ng', 'Niger', 'Shiroro', 2, 1, true, 'whatsapp'),
('CO 22 Battalion Borno', 'Commanding Officer', 'Nigerian Army 22 Armoured Brigade', 'army', '+2348100000007', NULL, NULL, 'co22bn@army.mil.ng', 'Borno', NULL, 2, 1, true, 'sms'),
('Ops Room 7 Division', 'Operations Officer', 'Nigerian Army 7 Division', 'army', '+2348100000008', '+2348100000018', '+2348100000008', 'ops@7div.army.mil.ng', 'Borno', NULL, 2, 1, true, 'sms'),
-- LEVEL 3 — State
('Gov Emergency Line Borno', 'Emergency Coordinator', 'Borno State Government', 'government', '+2348100000009', '+2348100000019', '+2348100000009', 'emergency@bornostate.gov.ng', 'Borno', NULL, 3, 1, true, 'sms'),
('CP Borno State', 'Commissioner of Police', 'Borno State Police Command', 'police', '+2348100000010', '+2348100000020', '+2348100000010', 'cp@bornostatepolice.gov.ng', 'Borno', NULL, 3, 1, true, 'sms'),
('CP Kaduna State', 'Commissioner of Police', 'Kaduna State Police Command', 'police', '+2348100000021', NULL, '+2348100000021', 'cp@kadunapolice.gov.ng', 'Kaduna', NULL, 3, 1, true, 'sms'),
('CP Niger State', 'Commissioner of Police', 'Niger State Police Command', 'police', '+2348100000022', NULL, '+2348100000022', 'cp@nigerpolice.gov.ng', 'Niger', NULL, 3, 1, true, 'sms'),
('DSS State Director Borno', 'State Director', 'Department of State Services', 'dss', '+2348100000011', NULL, NULL, NULL, 'Borno', NULL, 3, 2, true, 'sms'),
('NEMA NE Operations', 'Zonal Coordinator', 'National Emergency Management Agency', 'ngo', '+2348100000012', '+2348100000023', '+2348100000012', 'ne@nema.gov.ng', NULL, NULL, 3, 2, true, 'sms'),
('MSF Nigeria Emergency', 'Emergency Coordinator', 'Médecins Sans Frontières', 'ngo', '+2348100000013', NULL, '+2348100000013', 'nigeria-emergency@msf.org', NULL, NULL, 3, 3, true, 'whatsapp'),
('ICRC Nigeria Security', 'Security Officer', 'International Committee of Red Cross', 'ngo', '+2348100000024', NULL, '+2348100000024', 'nigdel@icrc.org', NULL, NULL, 3, 3, true, 'email'),
-- LEVEL 4 — National
('Office of NSA', 'Director Emergency Response', 'Office of National Security Adviser', 'government', '+2348100000025', '+2348100000035', NULL, 'emergency@nsa.gov.ng', NULL, NULL, 4, 1, true, 'sms'),
('Defence HQ Operations', 'Director Operations', 'Defence Headquarters Abuja', 'army', '+2348100000026', NULL, NULL, 'ops@dhq.mil.ng', NULL, NULL, 4, 1, true, 'sms'),
('IGP Operations Room', 'Inspector General of Police', 'Nigeria Police Force HQ', 'police', '+2348100000027', NULL, NULL, 'igp@npf.gov.ng', NULL, NULL, 4, 1, true, 'sms'),
('DG DSS', 'Director General', 'Department of State Services', 'dss', '+2348100000028', NULL, NULL, 'dg@dss.gov.ng', NULL, NULL, 4, 1, true, 'sms'),
('FMoH Emergency Line', 'Emergency Director', 'Federal Ministry of Health', 'government', '+2348100000029', '+2348100000039', '+2348100000029', 'emergency@health.gov.ng', NULL, NULL, 4, 2, true, 'sms'),
('FMoE Emergency Line', 'Emergency Director', 'Federal Ministry of Education', 'government', '+2348100000030', NULL, NULL, 'emergency@education.gov.ng', NULL, NULL, 4, 2, true, 'sms'),
('UN Resident Coordinator Nigeria', 'Resident Coordinator', 'United Nations Nigeria', 'ngo', '+2348100000031', NULL, '+2348100000031', 'rco.nigeria@un.org', NULL, NULL, 4, 3, true, 'email'),
('AU Peace Security Council', 'Nigeria Focal Point', 'African Union Peace & Security Council', 'ngo', '+2348100000032', NULL, NULL, 'psc@au.int', NULL, NULL, 4, 4, true, 'email'),
('ECOWAS Early Warning', 'Nigeria Desk Officer', 'ECOWAS Early Warning Directorate', 'ngo', '+2348100000033', NULL, NULL, 'ecowarn@ecowas.int', NULL, NULL, 4, 4, true, 'email')
ON CONFLICT DO NOTHING;
