// Seeded mock data for the non-functional (demo) screens.
// Keyed by patient id where relevant. This data is static and does not persist.

export interface Med {
  name: string;
  dose: string;
  freq: string;
  purpose: string;
  refillsLeft: number;
  nextDose: string;
  adherence: number; // %
  active: boolean;
}
export interface HealthRecord {
  id: string;
  type: 'Visit' | 'Prescription' | 'Lab' | 'MC' | 'Referral' | 'Imaging' | 'Vaccination';
  title: string;
  date: string;
  clinic: string;
  doctor: string;
  detail: string;
}
export interface Invoice {
  id: string;
  date: string;
  clinic: string;
  amount: number;
  status: 'Paid' | 'Outstanding';
  items: { label: string; amount: number }[];
}
export interface InsurancePlan {
  provider: string;
  plan: string;
  policyNo: string;
  type: string;
  coverage: string;
  status: 'Active';
  annualLimit: number;
  used: number;
}
export interface Message {
  from: 'clinic' | 'me';
  text: string;
  time: string;
}
export interface Thread {
  id: string;
  clinic: string;
  doctor: string;
  lastAt: string;
  unread: number;
  messages: Message[];
}

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

export const MEDS: Record<string, Med[]> = {
  'pat-daniel': [
    { name: 'Atorvastatin', dose: '20 mg', freq: 'Once daily, night', purpose: 'Cholesterol', refillsLeft: 2, nextDose: 'Tonight, 10:00 PM', adherence: 94, active: true },
    { name: 'Amlodipine', dose: '5 mg', freq: 'Once daily, morning', purpose: 'Blood pressure', refillsLeft: 1, nextDose: 'Tomorrow, 8:00 AM', adherence: 88, active: true },
  ],
  'pat-mary': [
    { name: 'Metformin', dose: '850 mg', freq: 'Twice daily', purpose: 'Type 2 Diabetes', refillsLeft: 3, nextDose: 'Today, 1:00 PM', adherence: 76, active: true },
    { name: 'Lisinopril', dose: '10 mg', freq: 'Once daily', purpose: 'Hypertension', refillsLeft: 2, nextDose: 'Today, 9:00 PM', adherence: 82, active: true },
    { name: 'Aspirin', dose: '100 mg', freq: 'Once daily', purpose: 'Cardioprotection', refillsLeft: 0, nextDose: 'Today, 1:00 PM', adherence: 90, active: true },
  ],
  'pat-ethan': [
    { name: 'Salbutamol Inhaler', dose: '2 puffs', freq: 'As needed', purpose: 'Asthma', refillsLeft: 1, nextDose: 'As needed', adherence: 100, active: true },
  ],
  'pat-sophie': [],
};

export const RECORDS: Record<string, HealthRecord[]> = {
  'pat-daniel': [
    { id: 'r1', type: 'Visit', title: 'General consultation — Upper respiratory tract infection', date: daysAgo(21), clinic: 'Nuri @ Orchard', doctor: 'Dr. Rachel Tan', detail: 'Presented with cough and sore throat. Diagnosed viral URTI. Advised rest and hydration.' },
    { id: 'r2', type: 'Lab', title: 'Lipid panel', date: daysAgo(21), clinic: 'Nuri @ Orchard', doctor: 'Dr. Rachel Tan', detail: 'Total cholesterol 5.6 mmol/L (borderline). LDL 3.6. HDL 1.2. Triglycerides 1.8.' },
    { id: 'r3', type: 'Prescription', title: 'Atorvastatin 20mg', date: daysAgo(21), clinic: 'Nuri @ Orchard', doctor: 'Dr. Rachel Tan', detail: '30 tablets. Once daily at night. 2 refills.' },
    { id: 'r4', type: 'MC', title: 'Medical certificate — 2 days', date: daysAgo(21), clinic: 'Nuri @ Orchard', doctor: 'Dr. Rachel Tan', detail: 'Unfit for work from ' + daysAgo(21) + ' to ' + daysAgo(19) + '.' },
    { id: 'r5', type: 'Vaccination', title: 'Influenza vaccine (2025/26)', date: daysAgo(120), clinic: 'Nuri @ Bishan', doctor: 'Dr. Priya Raj', detail: 'Seasonal influenza quadrivalent. Left deltoid.' },
  ],
  'pat-mary': [
    { id: 'r6', type: 'Visit', title: 'Diabetes review', date: daysAgo(35), clinic: 'Nuri @ Jurong East', doctor: 'Dr. Grace Ng', detail: 'HbA1c 7.2%. Adjusted Metformin. Reinforced diet and foot care.' },
    { id: 'r7', type: 'Lab', title: 'HbA1c + renal panel', date: daysAgo(35), clinic: 'Nuri @ Jurong East', doctor: 'Dr. Grace Ng', detail: 'HbA1c 7.2%. eGFR 78. Stable renal function.' },
    { id: 'r8', type: 'Referral', title: 'Referral — Ophthalmology (diabetic eye screening)', date: daysAgo(35), clinic: 'Nuri @ Jurong East', doctor: 'Dr. Grace Ng', detail: 'Annual diabetic retinopathy screening.' },
  ],
  'pat-ethan': [
    { id: 'r9', type: 'Visit', title: 'Asthma follow-up', date: daysAgo(60), clinic: 'Nuri @ Bishan', doctor: 'Dr. Emily Goh', detail: 'Well controlled. Continue reliever as needed. Reviewed inhaler technique.' },
    { id: 'r10', type: 'Vaccination', title: 'Childhood immunisation — MMR (dose 2 due)', date: daysAgo(400), clinic: 'Nuri @ Bishan', doctor: 'Dr. Emily Goh', detail: 'Next dose due — booked.' },
  ],
  'pat-sophie': [
    { id: 'r11', type: 'Visit', title: 'Well-child check', date: daysAgo(90), clinic: 'Nuri @ Bishan', doctor: 'Dr. Emily Goh', detail: 'Growth and development on track.' },
  ],
};

export const INVOICES: Invoice[] = [
  { id: 'INV-20481', date: daysAgo(2), clinic: 'Nuri @ Orchard', amount: 68.0, status: 'Outstanding', items: [ { label: 'Consultation', amount: 45 }, { label: 'Medication', amount: 23 } ] },
  { id: 'INV-20344', date: daysAgo(21), clinic: 'Nuri @ Orchard', amount: 92.5, status: 'Paid', items: [ { label: 'Consultation', amount: 45 }, { label: 'Lipid panel', amount: 35 }, { label: 'Medical certificate', amount: 12.5 } ] },
  { id: 'INV-20102', date: daysAgo(35), clinic: 'Nuri @ Jurong East', amount: 120.0, status: 'Paid', items: [ { label: 'Consultation', amount: 45 }, { label: 'HbA1c + renal panel', amount: 75 } ] },
];

export const INSURANCE: InsurancePlan[] = [
  { provider: 'AIA', plan: 'HealthShield Gold Max', policyNo: 'AIA-88213445', type: 'Integrated Shield Plan', coverage: 'Private hospital, Ward A', status: 'Active', annualLimit: 1000000, used: 8400 },
  { provider: 'Great Eastern', plan: 'GREAT SupremeHealth', policyNo: 'GE-55120983', type: 'Rider', coverage: 'Co-pay rider', status: 'Active', annualLimit: 30000, used: 1200 },
];

export const THREADS: Thread[] = [
  {
    id: 't1', clinic: 'Nuri @ Orchard', doctor: 'Dr. Rachel Tan', lastAt: '9:12 AM', unread: 1,
    messages: [
      { from: 'me', text: 'Hi Dr Tan, should I take the statin with food?', time: 'Yesterday 8:40 PM' },
      { from: 'clinic', text: 'Hi Daniel, you can take it with or without food, but at night is best. Let us know if you notice any muscle aches.', time: 'Yesterday 9:05 PM' },
      { from: 'clinic', text: 'Your health screening on ' + daysAgo(-1) + ' is confirmed. Please fast for 8 hours beforehand. 🙂', time: '9:12 AM' },
    ],
  },
  {
    id: 't2', clinic: 'Nuri @ Bishan', doctor: 'Dr. Emily Goh', lastAt: '2 days ago', unread: 0,
    messages: [
      { from: 'clinic', text: "Ethan's MMR dose 2 is due. We've held a slot on " + daysAgo(-5) + ' at 3:30 PM.', time: '2 days ago' },
      { from: 'me', text: 'Thank you, that works!', time: '2 days ago' },
    ],
  },
];

export const NOTIFICATIONS = [
  { id: 'n1', icon: 'bell', kind: 'Appointment', title: 'Health screening tomorrow', body: 'Fast for 8 hours before your 11:00 AM visit at Nuri @ Orchard.', time: '2h ago', unread: true },
  { id: 'n2', icon: 'queue', kind: 'Queue', title: "Ethan's vaccination confirmed", body: 'MMR dose 2 booked at Nuri @ Bishan, 3:30 PM.', time: '5h ago', unread: true },
  { id: 'n3', icon: 'payment', kind: 'Payment', title: 'Outstanding bill', body: 'Invoice INV-20481 for $68.00 is due.', time: '1d ago', unread: false },
  { id: 'n4', icon: 'pill', kind: 'Medication', title: 'Refill reminder', body: 'Amlodipine has 1 refill left. Request a refill soon.', time: '1d ago', unread: false },
  { id: 'n5', icon: 'insurance', kind: 'Insurance', title: 'Claim processed', body: 'Your claim for INV-20344 was approved by AIA.', time: '3d ago', unread: false },
];
