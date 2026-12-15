export interface Clinic {
  id: string;
  name: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  phone: string;
  opening_hours: Record<string, string>;
  specialties: string[];
  insurers: string[];
  rating: number;
  review_count: number;
  image: string;
  doctors?: Doctor[];
}

export interface Doctor {
  id: string;
  clinic_id?: string;
  name: string;
  specialty: string;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface Patient {
  id: string;
  name: string;
  nric_masked: string;
  phone: string;
  email: string;
  dob: string;
  gender: string;
  is_dependent: number;
  guardian_id: string | null;
  relationship: string;
  avatar: string;
  blood_type?: string | null;
  preferred_language?: string | null;
  allergies?: string[];
  conditions?: string[];
  current_meds?: string[];
  emergency_contact?: EmergencyContact | null;
}

export interface Vital {
  id: string;
  patient_id: string;
  encounter_id: string | null;
  recorded_by: 'clinic' | 'patient';
  bp_systolic: number | null;
  bp_diastolic: number | null;
  heart_rate: number | null;
  temperature: number | null;
  spo2: number | null;
  resp_rate: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  bmi: number | null;
  pain_score: number | null;
  recorded_at: string;
}

export interface Prescription {
  id: string;
  patient_id: string;
  encounter_id: string | null;
  clinic_id: string | null;
  doctor_id: string | null;
  drug_name: string;
  dose: string;
  frequency: string;
  duration: string;
  instructions: string;
  refills: number;
  status: 'active' | 'past';
  refill_requested: number;
  created_at: string;
  doctorName?: string | null;
  clinicName?: string | null;
}

export interface ClinicalDocument {
  id: string;
  patient_id: string;
  encounter_id: string | null;
  clinic_id: string | null;
  type: string;
  title: string;
  detail: string;
  issued_by: string;
  issued_at: string;
}

export interface Encounter {
  id: string;
  appointment_id: string | null;
  patient_id: string;
  clinic_id: string | null;
  doctor_id: string | null;
  visit_date: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  diagnosis: string;
  follow_up_plan: string;
  follow_up_date: string | null;
  status: string;
  doctor?: { id: string; name: string; specialty: string } | null;
  clinic?: { id: string; name: string } | null;
  vitals: Vital[];
  prescriptions: Prescription[];
  documents: ClinicalDocument[];
}

export interface FollowUp {
  encounterId: string;
  date: string;
  plan: string;
  clinic_id: string | null;
}

export interface EMR {
  patient: Patient;
  encounters: Encounter[];
  vitals: Vital[];
  prescriptions: Prescription[];
  documents: ClinicalDocument[];
  followUps: FollowUp[];
}

export interface Message {
  id: string;
  patient_id: string;
  clinic_id: string;
  sender: 'patient' | 'clinic';
  body: string;
  created_at: string;
  read_by_patient: number;
  read_by_clinic: number;
}

export interface PatientThread {
  clinic: { id: string; name: string };
  last: Message | null;
  unread: number;
}
export interface ClinicThread {
  patient: { id: string; name: string; avatar: string; dob: string; nric_masked: string };
  last: Message | null;
  unread: number;
}

export interface Notification {
  id: string;
  patient_id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  read: number;
  created_at: string;
}

export type AppointmentStatus =
  | 'booked'
  | 'checked_in'
  | 'called'
  | 'in_consultation'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'skipped';

export interface Appointment {
  id: string;
  clinic_id: string;
  doctor_id: string | null;
  patient_id: string;
  booked_by_patient_id: string | null;
  type: 'appointment' | 'walkin';
  reason: string;
  scheduled_at: string;
  queue_number: number | null;
  status: AppointmentStatus;
  created_at: string;
  checked_in_at: string | null;
  called_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  clinic?: Clinic;
  doctor?: Doctor | null;
  patient?: Patient;
  position?: number | null;
  estimatedWaitMin?: number | null;
  nowServing?: number | null;
}

export interface Slot {
  time: string;
  available: boolean;
}

export interface QueueEntry extends Appointment {
  patient: Patient;
  doctor: Doctor | null;
}

export interface Queue {
  clinicId: string;
  date: string;
  active: QueueEntry[];
  expected: QueueEntry[];
  stats: {
    waiting: number;
    inConsultation: number;
    completed: number;
    expected: number;
    estimatedWaitMin: number;
  };
}
