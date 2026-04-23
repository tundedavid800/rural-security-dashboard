// Sample Nigerian Community Security Data
// Used for frontend demonstration and offline testing

export const SAMPLE_COMMUNITIES = [
  {
    id: 'c001', code: 'C001', name: 'Chibok', state: 'Borno', lga: 'Chibok', ward: 'Chibok Central',
    latitude: 10.8667, longitude: 12.8500, population: 66481, threat_status: 'yellow',
    last_incident_at: '2024-03-15T14:30:00Z', total_incidents: 12, incidents_30d: 3,
    security_contact_name: 'Col. Abubakar Musa', security_contact_phone: '+2348034567890',
    security_contact_unit: '7 Division Nigerian Army', assigned_force: 'Operation Hadin Kai',
  },
  {
    id: 'c002', code: 'C002', name: 'Gwoza', state: 'Borno', lga: 'Gwoza', ward: 'Gwoza Town',
    latitude: 11.0500, longitude: 13.6833, population: 271111, threat_status: 'red',
    last_incident_at: '2024-03-20T08:15:00Z', total_incidents: 34, incidents_30d: 8,
    security_contact_name: 'Supt. Ibrahim Yusuf', security_contact_phone: '+2348067890123',
    security_contact_unit: 'Borno State Police Command', assigned_force: 'JTF Operation Hadin Kai',
  },
  {
    id: 'c003', code: 'C003', name: 'Damboa', state: 'Borno', lga: 'Damboa', ward: 'Damboa Central',
    latitude: 11.1667, longitude: 12.6833, population: 62000, threat_status: 'yellow',
    last_incident_at: '2024-03-12T11:00:00Z', total_incidents: 18, incidents_30d: 2,
    security_contact_name: 'ASP Halima Garba', security_contact_phone: '+2348023456789',
    security_contact_unit: 'Damboa Divisional Police', assigned_force: 'Nigerian Army 7 Division',
  },
  {
    id: 'c004', code: 'C004', name: 'Birnin Gwari', state: 'Kaduna', lga: 'Birnin Gwari', ward: 'Birnin Gwari Ward',
    latitude: 11.0000, longitude: 6.5333, population: 95000, threat_status: 'red',
    last_incident_at: '2024-03-21T06:45:00Z', total_incidents: 27, incidents_30d: 9,
    security_contact_name: 'CSP Usman Aliyu', security_contact_phone: '+2348056781234',
    security_contact_unit: 'Kaduna State Police Command', assigned_force: 'Operation Safe Haven',
  },
  {
    id: 'c005', code: 'C005', name: 'Shiroro', state: 'Niger', lga: 'Shiroro', ward: 'Shiroro Central',
    latitude: 10.4000, longitude: 6.0500, population: 320000, threat_status: 'red',
    last_incident_at: '2024-03-22T16:20:00Z', total_incidents: 41, incidents_30d: 11,
    security_contact_name: 'DCP Mohammed Tanko', security_contact_phone: '+2348078902345',
    security_contact_unit: 'Niger State Police Command', assigned_force: 'Operation Whirl Stroke',
  },
  {
    id: 'c006', code: 'C006', name: 'Anka', state: 'Zamfara', lga: 'Anka', ward: 'Anka Central',
    latitude: 12.0833, longitude: 5.9333, population: 112000, threat_status: 'yellow',
    last_incident_at: '2024-03-10T09:30:00Z', total_incidents: 15, incidents_30d: 4,
    security_contact_name: 'SP Lawal Sani', security_contact_phone: '+2348089013456',
    security_contact_unit: 'Zamfara State Police', assigned_force: 'Operation Hadarin Daji',
  },
  {
    id: 'c007', code: 'C007', name: 'Kankara', state: 'Katsina', lga: 'Kankara', ward: 'Kankara Town',
    latitude: 12.7500, longitude: 7.4667, population: 83000, threat_status: 'green',
    last_incident_at: '2024-02-28T13:15:00Z', total_incidents: 6, incidents_30d: 0,
    security_contact_name: 'Insp. Fatima Bello', security_contact_phone: '+2348012345678',
    security_contact_unit: 'Katsina State Police', assigned_force: 'Operation Sahel Sanity',
  },
  {
    id: 'c008', code: 'C008', name: 'Barkin Ladi', state: 'Plateau', lga: 'Barkin Ladi', ward: 'Barkin Ladi Central',
    latitude: 9.5167, longitude: 8.9167, population: 145000, threat_status: 'yellow',
    last_incident_at: '2024-03-08T18:00:00Z', total_incidents: 22, incidents_30d: 5,
    security_contact_name: 'AIG Emmanuel Dogo', security_contact_phone: '+2348045678901',
    security_contact_unit: 'Plateau State Police', assigned_force: 'STF Operation Safe Haven',
  },
  {
    id: 'c009', code: 'C009', name: 'Mangu', state: 'Plateau', lga: 'Mangu', ward: 'Mangu Central',
    latitude: 9.7167, longitude: 9.0500, population: 320000, threat_status: 'green',
    last_incident_at: '2024-02-20T10:00:00Z', total_incidents: 8, incidents_30d: 0,
    security_contact_name: 'CSP Peter Audu', security_contact_phone: '+2348056789012',
    security_contact_unit: 'Plateau State CID', assigned_force: 'STF Plateau State',
  },
  {
    id: 'c010', code: 'C010', name: 'Dandume', state: 'Katsina', lga: 'Dandume', ward: 'Dandume Ward',
    latitude: 12.7167, longitude: 7.0000, population: 67000, threat_status: 'green',
    last_incident_at: '2024-02-15T07:30:00Z', total_incidents: 4, incidents_30d: 0,
    security_contact_name: 'SP Aminu Maigari', security_contact_phone: '+2348034890123',
    security_contact_unit: 'Katsina State Police', assigned_force: 'Operation Sahel Sanity',
  },
  {
    id: 'c011', code: 'C011', name: 'Rafi', state: 'Niger', lga: 'Rafi', ward: 'Tegina Ward',
    latitude: 10.8500, longitude: 5.7000, population: 184000, threat_status: 'yellow',
    last_incident_at: '2024-03-05T20:45:00Z', total_incidents: 13, incidents_30d: 3,
    security_contact_name: 'DSP Isah Abdullahi', security_contact_phone: '+2348023901234',
    security_contact_unit: 'Niger State Police', assigned_force: 'Operation Whirl Stroke',
  },
  {
    id: 'c012', code: 'C012', name: 'Munya', state: 'Niger', lga: 'Munya', ward: 'Munya Central',
    latitude: 10.9667, longitude: 6.3333, population: 98000, threat_status: 'green',
    last_incident_at: '2024-02-10T09:00:00Z', total_incidents: 5, incidents_30d: 0,
    security_contact_name: 'Insp. Grace Ladan', security_contact_phone: '+2348090123456',
    security_contact_unit: 'Niger State Police Command', assigned_force: 'Operation Whirl Stroke',
  },
];

export const SAMPLE_INCIDENTS = [
  {
    id: 'i001', reference_number: 'INC-20240322-0042',
    community_id: 'c005', community_name: 'Shiroro', state: 'Niger', lga: 'Shiroro',
    incident_type: 'armed_attack', threat_level: 5, is_ongoing: true,
    latitude: 10.4112, longitude: 6.0623, approach_direction: 'From the North-West',
    group_name: 'Unknown Armed Group', estimated_persons: 40, casualties_reported: 2,
    weapons_observed: ['AK-47', 'RPG'], vehicle_types: ['Motorcycles', 'Pickup trucks'],
    description: 'Armed group attacked Galkogo village at dawn. Residents fleeing towards Shiroro town.',
    incident_at: new Date(Date.now() - 45 * 60000).toISOString(),
    reporter_name: 'Alhaji Musa Ibrahim', is_verified: true,
  },
  {
    id: 'i002', reference_number: 'INC-20240322-0041',
    community_id: 'c002', community_name: 'Gwoza', state: 'Borno', lga: 'Gwoza',
    incident_type: 'village_raid', threat_level: 4, is_ongoing: false,
    latitude: 11.0612, longitude: 13.6901, approach_direction: 'From the East (Cameroon border)',
    group_name: 'Suspected ISWAP', estimated_persons: 25, casualties_reported: 1,
    weapons_observed: ['AK-47', 'Improvised explosives'], vehicle_types: ['Motorcycles'],
    description: 'Raid on Pulka community. Livestock stolen, one house burnt. Attackers retreated eastward.',
    incident_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    reporter_name: 'Fadimatu Isa', is_verified: true,
  },
  {
    id: 'i003', reference_number: 'INC-20240321-0039',
    community_id: 'c004', community_name: 'Birnin Gwari', state: 'Kaduna', lga: 'Birnin Gwari',
    incident_type: 'kidnapping', threat_level: 4, is_ongoing: false,
    latitude: 11.0123, longitude: 6.5400, approach_direction: 'From the Forest (West)',
    group_name: 'Bandits', estimated_persons: 15, casualties_reported: 0,
    weapons_observed: ['AK-47'], vehicle_types: ['Motorcycles'],
    description: '3 farmers abducted on their way to Unguwan Sarki farm. Ransom demand received.',
    incident_at: new Date(Date.now() - 18 * 3600000).toISOString(),
    reporter_name: 'Sgt. Emeka Okoro', is_verified: true,
  },
  {
    id: 'i004', reference_number: 'INC-20240321-0037',
    community_id: 'c001', community_name: 'Chibok', state: 'Borno', lga: 'Chibok',
    incident_type: 'armed_group_sighting', threat_level: 3, is_ongoing: false,
    latitude: 10.8712, longitude: 12.8567, approach_direction: 'South of Chibok town',
    group_name: 'Unknown', estimated_persons: 8, casualties_reported: 0,
    weapons_observed: ['AK-47'], vehicle_types: ['Motorcycles'],
    description: 'Vigilante group spotted armed men near Kautikari village. No attack occurred.',
    incident_at: new Date(Date.now() - 26 * 3600000).toISOString(),
    reporter_name: 'Community Vigilante', is_verified: false,
  },
  {
    id: 'i005', reference_number: 'INC-20240320-0035',
    community_id: 'c006', community_name: 'Anka', state: 'Zamfara', lga: 'Anka',
    incident_type: 'cattle_rustling', threat_level: 2, is_ongoing: false,
    latitude: 12.0901, longitude: 5.9412, approach_direction: 'From the West',
    group_name: 'Bandits', estimated_persons: 20, casualties_reported: 0,
    weapons_observed: ['AK-47'], vehicle_types: ['Motorcycles'],
    description: 'Over 100 cattle rustled from Maradun community. Herders chased attackers but retreated.',
    incident_at: new Date(Date.now() - 48 * 3600000).toISOString(),
    reporter_name: 'Malam Garba Sale', is_verified: true,
  },
  {
    id: 'i006', reference_number: 'INC-20240320-0034',
    community_id: 'c008', community_name: 'Barkin Ladi', state: 'Plateau', lga: 'Barkin Ladi',
    incident_type: 'suspicious_movement', threat_level: 2, is_ongoing: false,
    latitude: 9.5201, longitude: 8.9234, approach_direction: 'From Shendam direction',
    group_name: 'Unknown', estimated_persons: 12, casualties_reported: 0,
    weapons_observed: [], vehicle_types: ['Motorcycles'],
    description: 'Suspicious movement of motorcycles near Foron community at night. No weapons confirmed.',
    incident_at: new Date(Date.now() - 52 * 3600000).toISOString(),
    reporter_name: 'Local Security Watch', is_verified: false,
  },
  {
    id: 'i007', reference_number: 'INC-20240319-0031',
    community_id: 'c003', community_name: 'Damboa', state: 'Borno', lga: 'Damboa',
    incident_type: 'ambush', threat_level: 4, is_ongoing: false,
    latitude: 11.1723, longitude: 12.6901, approach_direction: 'Maiduguri-Damboa Road',
    group_name: 'Suspected Boko Haram', estimated_persons: 30, casualties_reported: 3,
    weapons_observed: ['AK-47', 'RPG', 'IED'], vehicle_types: ['Motorcycles'],
    description: 'Military convoy ambushed on Maiduguri road. IED detonated. Casualties confirmed.',
    incident_at: new Date(Date.now() - 72 * 3600000).toISOString(),
    reporter_name: 'Military Sources', is_verified: true,
  },
];

export const SAMPLE_ALERTS = [
  {
    id: 'a001', incident_id: 'i001', community_name: 'Shiroro', state: 'Niger',
    reference_number: 'INC-20240322-0042', incident_type: 'armed_attack',
    status: 'escalated', escalation_level: '2_police',
    sms_count: 7, whatsapp_count: 5,
    sent_at: new Date(Date.now() - 45 * 60000).toISOString(),
  },
  {
    id: 'a002', incident_id: 'i002', community_name: 'Gwoza', state: 'Borno',
    reference_number: 'INC-20240322-0041', incident_type: 'village_raid',
    status: 'acknowledged', escalation_level: '1_community',
    sms_count: 8, whatsapp_count: 6,
    sent_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    acknowledged_at: new Date(Date.now() - 2.5 * 3600000).toISOString(),
  },
  {
    id: 'a003', incident_id: 'i003', community_name: 'Birnin Gwari', state: 'Kaduna',
    reference_number: 'INC-20240321-0039', incident_type: 'kidnapping',
    status: 'sent', escalation_level: '1_community',
    sms_count: 6, whatsapp_count: 4,
    sent_at: new Date(Date.now() - 18 * 3600000).toISOString(),
  },
];

export const SAMPLE_THREAT_ROUTES = [
  {
    id: 'tr001',
    incident_id: 'i001',
    community_name: 'Shiroro',
    color: '#ef4444',
    coordinates: [
      [10.5800, 5.9500],
      [10.5200, 5.9800],
      [10.4600, 6.0100],
      [10.4112, 6.0623],
    ],
  },
  {
    id: 'tr002',
    incident_id: 'i002',
    community_name: 'Gwoza',
    color: '#f97316',
    coordinates: [
      [11.0800, 13.8500],
      [11.0700, 13.7800],
      [11.0612, 13.6901],
    ],
  },
];

export const SAMPLE_STATS = {
  byType: [
    { incident_type: 'armed_attack', count: 24 },
    { incident_type: 'kidnapping', count: 18 },
    { incident_type: 'cattle_rustling', count: 15 },
    { incident_type: 'armed_group_sighting', count: 12 },
    { incident_type: 'village_raid', count: 11 },
    { incident_type: 'ambush', count: 8 },
    { incident_type: 'banditry', count: 7 },
    { incident_type: 'suspicious_movement', count: 5 },
  ],
  byHour: [
    { hour: 0, count: 8 }, { hour: 1, count: 6 }, { hour: 2, count: 9 }, { hour: 3, count: 11 },
    { hour: 4, count: 14 }, { hour: 5, count: 12 }, { hour: 6, count: 7 }, { hour: 7, count: 4 },
    { hour: 8, count: 3 }, { hour: 9, count: 2 }, { hour: 10, count: 2 }, { hour: 11, count: 3 },
    { hour: 12, count: 2 }, { hour: 13, count: 2 }, { hour: 14, count: 3 }, { hour: 15, count: 2 },
    { hour: 16, count: 4 }, { hour: 17, count: 5 }, { hour: 18, count: 8 }, { hour: 19, count: 11 },
    { hour: 20, count: 14 }, { hour: 21, count: 13 }, { hour: 22, count: 11 }, { hour: 23, count: 9 },
  ],
  byDayOfWeek: [
    { dow: 0, count: 14 }, { dow: 1, count: 18 }, { dow: 2, count: 16 },
    { dow: 3, count: 19 }, { dow: 4, count: 15 }, { dow: 5, count: 22 }, { dow: 6, count: 20 },
  ],
  byMonth: [
    { month: '2023-04', count: 8 }, { month: '2023-05', count: 11 }, { month: '2023-06', count: 9 },
    { month: '2023-07', count: 14 }, { month: '2023-08', count: 12 }, { month: '2023-09', count: 10 },
    { month: '2023-10', count: 16 }, { month: '2023-11', count: 13 }, { month: '2023-12', count: 9 },
    { month: '2024-01', count: 15 }, { month: '2024-02', count: 18 }, { month: '2024-03', count: 25 },
  ],
};

export const SAMPLE_DASHBOARD_SUMMARY = {
  communities: { total: 12, green: 4, yellow: 5, red: 3 },
  incidents_24h: 2,
  active_alerts: 2,
  red_communities: 3,
};

export const CURRENT_USER = {
  id: 'u001',
  full_name: 'Admin User',
  email: 'admin@ruralsecu.ng',
  role: 'admin',
  phone: '+2348000000000',
};
