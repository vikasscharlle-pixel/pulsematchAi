-- ==========================================
-- PULSEMATCH AI - SUPABASE SCHEMA & SEED DATA
-- ==========================================

DROP TABLE IF EXISTS matches CASCADE;
DROP TABLE IF EXISTS external_donations CASCADE;
DROP TABLE IF EXISTS requests CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('donor', 'hospital', 'blood_bank', 'admin')),
    blood_group TEXT,
    phone TEXT,
    occupation TEXT,
    address TEXT,
    city TEXT DEFAULT 'Bengaluru',
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    is_verified BOOLEAN DEFAULT TRUE,
    reg_number TEXT,
    last_donation_date DATE,
    total_donations INT DEFAULT 0,
    total_requests INT DEFAULT 0,
    accepted_requests INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE inventory (
    id SERIAL PRIMARY KEY,
    blood_group TEXT UNIQUE NOT NULL,
    units INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hospital_id UUID REFERENCES profiles(id),
    hospital_name TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    units INT NOT NULL DEFAULT 1,
    priority TEXT NOT NULL CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
    patient_desc TEXT,
    status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Closed')),
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID REFERENCES requests(id) ON DELETE CASCADE,
    donor_id UUID REFERENCES profiles(id),
    donor_name TEXT NOT NULL,
    donor_phone TEXT,
    blood_group TEXT NOT NULL,
    distance_km DOUBLE PRECISION NOT NULL,
    ai_score DOUBLE PRECISION NOT NULL,
    status TEXT NOT NULL DEFAULT 'notified' CHECK (
        status IN (
            'notified', 'accepted', 'standby', 'approved', 
            'travelling', 'arrived', 'screening', 'completed', 'rejected'
        )
    ),
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE external_donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donor_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    donation_date DATE NOT NULL,
    donation_type TEXT NOT NULL,
    location TEXT,
    units INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER PUBLICATION supabase_realtime ADD TABLE requests;
ALTER PUBLICATION supabase_realtime ADD TABLE matches;
ALTER PUBLICATION supabase_realtime ADD TABLE inventory;
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;

ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE inventory DISABLE ROW LEVEL SECURITY;
ALTER TABLE requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE matches DISABLE ROW LEVEL SECURITY;
ALTER TABLE external_donations DISABLE ROW LEVEL SECURITY;

-- Pre-seeded Bengaluru Hospitals, Blood Bank, Admin & Donors
INSERT INTO profiles (id, name, role, phone, address, lat, lng, is_verified, reg_number) VALUES
('11111111-1111-1111-1111-111111111111', 'Manipal Hospital, Old Airport Rd', 'hospital', '+91-80-25024444', 'HAL Old Airport Rd, Kodihalli, Bengaluru', 12.9583, 77.6484, TRUE, 'KA-BLR-HOSP-9081'),
('22222222-2222-2222-2222-222222222222', 'City Care Trauma Center', 'hospital', '+91-80-22206361', 'Koramangala 4th Block, Bengaluru', 12.9352, 77.6245, FALSE, 'KA-BLR-HOSP-4412'),
('33333333-3333-3333-3333-333333333333', 'Rotary TTK Blood Bank', 'blood_bank', '+91-80-25287903', 'New Thippasandra, Bengaluru', 12.9719, 77.6513, TRUE, 'KA-BB-1029'),
('44444444-4444-4444-4444-444444444444', 'System Admin', 'admin', '+91-9900011122', 'Health Command Center, Bengaluru', 12.9716, 77.5946, TRUE, 'ADMIN-01');

INSERT INTO profiles (id, name, role, blood_group, phone, occupation, address, lat, lng, last_donation_date, total_donations, total_requests, accepted_requests) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Rahul Sharma', 'donor', 'O-', '+91-9845011101', 'Employee', 'Indiranagar 100ft Rd, Bengaluru', 12.9784, 77.6408, CURRENT_DATE - INTERVAL '140 days', 6, 8, 7),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'Arjun Nair', 'donor', 'O-', '+91-9845011102', 'Student', 'Koramangala 1st Block, Bengaluru', 12.9279, 77.6271, CURRENT_DATE - INTERVAL '110 days', 3, 5, 3),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'Kiran Hegde', 'donor', 'O-', '+91-9845011103', 'Employee', 'MG Road, Bengaluru', 12.9756, 77.6066, CURRENT_DATE - INTERVAL '200 days', 8, 10, 9),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', 'Sneha Reddy', 'donor', 'O-', '+91-9845011104', 'Employee', 'Domlur Layout, Bengaluru', 12.9609, 77.6387, CURRENT_DATE - INTERVAL '75 days', 4, 4, 4),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', 'Vikram Rao', 'donor', 'O+', '+91-9845011105', 'Student', 'CV Raman Nagar, Bengaluru', 12.9855, 77.6639, CURRENT_DATE - INTERVAL '91 days', 2, 3, 2),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6', 'Ananya Deshmukh', 'donor', 'A+', '+91-9845011106', 'Household', 'HSR Layout Sector 2, Bengaluru', 12.9121, 77.6446, NULL, 0, 0, 0),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa7', 'Karthik Gowda', 'donor', 'B+', '+91-9845011107', 'Employee', 'Whitefield Main Rd, Bengaluru', 12.9698, 77.7499, CURRENT_DATE - INTERVAL '180 days', 5, 6, 5);

INSERT INTO inventory (blood_group, units) VALUES
('O+', 48),
('O-', 12),
('A+', 34),
('A-', 14),
('B+', 42),    
('B-', 18),
('AB+', 26),
('AB-', 9);
-- Phase 1: Verified Bengaluru blood bank & donor schema
-- Phase 3: Final Bengaluru blood bank and donor seed validation complete

