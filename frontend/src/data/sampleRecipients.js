export const SAMPLE_RECIPIENTS = [
  // LEVEL 1 — Community
  { id: 'r001', name: 'Vigilante Commander Chibok', title: 'Commander', organization: 'Chibok Vigilante Group', role_category: 'community_leader', phone: '+2348100000001', whatsapp_number: '+2348100000001', state: 'Borno', lga: 'Chibok', alert_level: 1, is_active: true },
  { id: 'r002', name: 'District Head Chibok', title: 'District Head', organization: 'Chibok Traditional Council', role_category: 'community_leader', phone: '+2348100000002', whatsapp_number: '+2348100000002', state: 'Borno', lga: 'Chibok', alert_level: 1, is_active: true },
  { id: 'r003', name: 'Vigilante Commander Shiroro', title: 'Commander', organization: 'Shiroro Vigilante Group', role_category: 'community_leader', phone: '+2348100000003', whatsapp_number: '+2348100000003', state: 'Niger', lga: 'Shiroro', alert_level: 1, is_active: true },
  // LEVEL 2 — District
  { id: 'r004', name: 'DPO Chibok Division', title: 'Divisional Police Officer', organization: 'Nigeria Police Force', role_category: 'police', phone: '+2348100000004', whatsapp_number: '+2348100000004', email: 'dpo.chibok@npf.gov.ng', state: 'Borno', lga: 'Chibok', alert_level: 2, is_active: true },
  { id: 'r005', name: 'DPO Birnin Gwari Division', title: 'Divisional Police Officer', organization: 'Nigeria Police Force', role_category: 'police', phone: '+2348100000005', state: 'Kaduna', lga: 'Birnin Gwari', alert_level: 2, is_active: true },
  { id: 'r006', name: 'LGA Chairman Shiroro', title: 'LGA Chairman', organization: 'Shiroro Local Government', role_category: 'lga', phone: '+2348100000006', whatsapp_number: '+2348100000006', email: 'chairman@shiroro.gov.ng', state: 'Niger', lga: 'Shiroro', alert_level: 2, is_active: true },
  { id: 'r007', name: 'CO 22 Battalion Borno', title: 'Commanding Officer', organization: 'Nigerian Army 22 Armoured Brigade', role_category: 'army', phone: '+2348100000007', state: 'Borno', alert_level: 2, is_active: true },
  { id: 'r008', name: 'Ops Room 7 Division', title: 'Operations Officer', organization: 'Nigerian Army 7 Division', role_category: 'army', phone: '+2348100000008', whatsapp_number: '+2348100000008', email: 'ops@7div.army.mil.ng', state: 'Borno', alert_level: 2, is_active: true },
  // LEVEL 3 — State
  { id: 'r009', name: 'Gov Emergency Line Borno', title: 'Emergency Coordinator', organization: 'Borno State Government', role_category: 'government', phone: '+2348100000009', email: 'emergency@bornostate.gov.ng', state: 'Borno', alert_level: 3, is_active: true },
  { id: 'r010', name: 'CP Borno State', title: 'Commissioner of Police', organization: 'Borno State Police Command', role_category: 'police', phone: '+2348100000010', email: 'cp@bornostatepolice.gov.ng', state: 'Borno', alert_level: 3, is_active: true },
  { id: 'r011', name: 'CP Kaduna State', title: 'Commissioner of Police', organization: 'Kaduna State Police Command', role_category: 'police', phone: '+2348100000021', state: 'Kaduna', alert_level: 3, is_active: true },
  { id: 'r012', name: 'CP Niger State', title: 'Commissioner of Police', organization: 'Niger State Police Command', role_category: 'police', phone: '+2348100000022', state: 'Niger', alert_level: 3, is_active: true },
  { id: 'r013', name: 'DSS State Director Borno', title: 'State Director', organization: 'Department of State Services', role_category: 'dss', phone: '+2348100000011', state: 'Borno', alert_level: 3, is_active: true },
  { id: 'r014', name: 'NEMA NE Operations', title: 'Zonal Coordinator', organization: 'National Emergency Management Agency', role_category: 'ngo', phone: '+2348100000012', whatsapp_number: '+2348100000012', email: 'ne@nema.gov.ng', alert_level: 3, is_active: true },
  { id: 'r015', name: 'MSF Nigeria Emergency', title: 'Emergency Coordinator', organization: 'Médecins Sans Frontières', role_category: 'ngo', phone: '+2348100000013', whatsapp_number: '+2348100000013', email: 'nigeria-emergency@msf.org', alert_level: 3, is_active: true },
  { id: 'r016', name: 'ICRC Nigeria Security', title: 'Security Officer', organization: 'International Committee of the Red Cross', role_category: 'ngo', phone: '+2348100000024', email: 'nigdel@icrc.org', alert_level: 3, is_active: true },
  // LEVEL 4 — National
  { id: 'r017', name: 'Office of NSA', title: 'Director Emergency Response', organization: 'Office of National Security Adviser', role_category: 'government', phone: '+2348100000025', email: 'emergency@nsa.gov.ng', alert_level: 4, is_active: true },
  { id: 'r018', name: 'Defence HQ Operations', title: 'Director Operations', organization: 'Defence Headquarters Abuja', role_category: 'army', phone: '+2348100000026', email: 'ops@dhq.mil.ng', alert_level: 4, is_active: true },
  { id: 'r019', name: 'IGP Operations Room', title: 'Inspector General of Police', organization: 'Nigeria Police Force HQ', role_category: 'police', phone: '+2348100000027', email: 'igp@npf.gov.ng', alert_level: 4, is_active: true },
  { id: 'r020', name: 'DG DSS', title: 'Director General', organization: 'Department of State Services', role_category: 'dss', phone: '+2348100000028', email: 'dg@dss.gov.ng', alert_level: 4, is_active: true },
  { id: 'r021', name: 'FMoH Emergency Line', title: 'Emergency Director', organization: 'Federal Ministry of Health', role_category: 'government', phone: '+2348100000029', whatsapp_number: '+2348100000029', email: 'emergency@health.gov.ng', alert_level: 4, is_active: true },
  { id: 'r022', name: 'FMoE Emergency Line', title: 'Emergency Director', organization: 'Federal Ministry of Education', role_category: 'government', phone: '+2348100000030', email: 'emergency@education.gov.ng', alert_level: 4, is_active: true },
  { id: 'r023', name: 'UN Resident Coordinator Nigeria', title: 'Resident Coordinator', organization: 'United Nations Nigeria', role_category: 'ngo', phone: '+2348100000031', whatsapp_number: '+2348100000031', email: 'rco.nigeria@un.org', alert_level: 4, is_active: true },
  { id: 'r024', name: 'AU Peace Security Council', title: 'Nigeria Focal Point', organization: 'African Union Peace & Security Council', role_category: 'ngo', email: 'psc@au.int', phone: '+2348100000032', alert_level: 4, is_active: true },
  { id: 'r025', name: 'ECOWAS Early Warning', title: 'Nigeria Desk Officer', organization: 'ECOWAS Early Warning Directorate', role_category: 'ngo', email: 'ecowarn@ecowas.int', phone: '+2348100000033', alert_level: 4, is_active: true },
];

export const LEVEL_LABELS = {
  1: { label: 'Level 1 — Community', color: 'text-green-400', bg: 'bg-green-900/30', description: 'Vigilante commanders, community leaders, local contacts' },
  2: { label: 'Level 2 — District', color: 'text-blue-400', bg: 'bg-blue-900/30', description: 'DPO, LGA officials, battalion COs, schools & hospitals within 30-50km' },
  3: { label: 'Level 3 — State Emergency', color: 'text-orange-400', bg: 'bg-orange-900/30', description: 'Governor, CP, Brigade Commander, DSS Director, NEMA, NGOs' },
  4: { label: 'Level 4 — National Critical', color: 'text-red-400', bg: 'bg-red-900/30', description: 'NSA, Defence HQ, IGP, DG DSS, Federal Ministries, UN, AU, ECOWAS' },
};

export const ROLE_CATEGORY_ICONS = {
  community_leader: '👥',
  police: '👮',
  army: '🪖',
  dss: '🕵️',
  government: '🏛️',
  ngo: '🤝',
  lga: '🏘️',
};
