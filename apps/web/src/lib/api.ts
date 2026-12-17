import type {
  Appointment, Clinic, Patient, Queue, Slot,
  EMR, Encounter, Prescription, Vital, ClinicalDocument,
  Message, PatientThread, ClinicThread, Notification, EmergencyContact,
} from './types';

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  config: () => req<{ features: Record<string, boolean> }>('/config'),
  patients: () => req<Patient[]>('/patients'),

  clinics: (params?: { q?: string; area?: string; insurer?: string }) => {
    const qs = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v) as [string, string][]
    ).toString();
    return req<Clinic[]>(`/clinics${qs ? `?${qs}` : ''}`);
  },
  clinic: (id: string) => req<Clinic>(`/clinics/${id}`),

  slots: (clinicId: string, date: string, doctorId?: string) => {
    const qs = new URLSearchParams({ date, ...(doctorId ? { doctorId } : {}) }).toString();
    return req<{ slots: Slot[] }>(`/clinics/${clinicId}/slots?${qs}`);
  },

  queue: (clinicId: string, date?: string) =>
    req<Queue>(`/clinics/${clinicId}/queue${date ? `?date=${date}` : ''}`),

  book: (body: {
    clinicId: string;
    doctorId?: string;
    patientId: string;
    bookedByPatientId?: string;
    date: string;
    time: string;
    reason?: string;
    type?: string;
  }) => req<Appointment>('/appointments', { method: 'POST', body: JSON.stringify(body) }),

  appointments: (patientId: string) =>
    req<Appointment[]>(`/appointments?patientId=${patientId}`),
  appointment: (id: string) => req<Appointment>(`/appointments/${id}`),

  checkin: (id: string) => req<Appointment>(`/appointments/${id}/checkin`, { method: 'POST' }),
  cancel: (id: string) => req<Appointment>(`/appointments/${id}/cancel`, { method: 'POST' }),
  setStatus: (id: string, status: string) =>
    req<Appointment>(`/appointments/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  walkin: (clinicId: string, body: { patientId: string; doctorId?: string; reason?: string }) =>
    req<Appointment>(`/clinics/${clinicId}/walkin`, { method: 'POST', body: JSON.stringify(body) }),

  // ---- EMR ----
  patient: (id: string) => req<Patient>(`/patients/${id}`),
  emr: (patientId: string) => req<EMR>(`/patients/${patientId}/emr`),
  updateReported: (
    patientId: string,
    body: Partial<{
      allergies: string[]; conditions: string[]; current_meds: string[];
      emergency_contact: EmergencyContact | null; blood_type: string; preferred_language: string;
    }>
  ) => req<Patient>(`/patients/${patientId}/reported`, { method: 'PUT', body: JSON.stringify(body) }),
  logVitals: (patientId: string, body: Partial<Vital>) =>
    req<Vital>(`/patients/${patientId}/vitals`, { method: 'POST', body: JSON.stringify(body) }),

  // ---- Encounters (consultation) ----
  createEncounter: (body: {
    appointmentId?: string; patientId: string; clinicId?: string; doctorId?: string;
    subjective?: string; objective?: string; assessment?: string; plan?: string; diagnosis?: string;
    followUpPlan?: string; followUpDate?: string | null;
    vitals?: Partial<Vital> | null;
    prescriptions?: Array<Partial<Prescription>>;
    documents?: Array<{ type?: string; title?: string; detail?: string; issued_by?: string }>;
    finalize?: boolean;
  }) => req<Encounter>('/encounters', { method: 'POST', body: JSON.stringify(body) }),
  encounter: (id: string) => req<Encounter>(`/encounters/${id}`),
  updateEncounter: (id: string, body: Record<string, unknown>) =>
    req<Encounter>(`/encounters/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // ---- Prescriptions ----
  addPrescription: (body: Partial<Prescription> & { patientId: string; clinicId?: string; doctorId?: string; encounterId?: string }) =>
    req<Prescription>('/prescriptions', { method: 'POST', body: JSON.stringify(body) }),
  requestRefill: (id: string) => req<Prescription>(`/prescriptions/${id}/refill-request`, { method: 'POST' }),
  approveRefill: (id: string) => req<Prescription>(`/prescriptions/${id}/refill`, { method: 'POST' }),

  // ---- Documents ----
  addDocument: (body: { patientId: string; clinicId?: string; encounterId?: string; type?: string; title?: string; detail?: string; issued_by?: string }) =>
    req<ClinicalDocument>('/documents', { method: 'POST', body: JSON.stringify(body) }),

  // ---- Messages ----
  messages: (patientId: string, clinicId: string, as?: 'patient' | 'clinic') =>
    req<Message[]>(`/messages?patientId=${patientId}&clinicId=${clinicId}${as ? `&as=${as}` : ''}`),
  patientThreads: (patientId: string) => req<PatientThread[]>(`/messages/threads?patientId=${patientId}`),
  clinicThreads: (clinicId: string) => req<ClinicThread[]>(`/messages/threads?clinicId=${clinicId}`),
  sendMessage: (body: { patientId: string; clinicId: string; sender: 'patient' | 'clinic'; body: string }) =>
    req<Message>('/messages', { method: 'POST', body: JSON.stringify(body) }),

  // ---- Notifications ----
  notifications: (patientId: string) => req<Notification[]>(`/notifications?patientId=${patientId}`),
  readNotification: (id: string) => req<{ ok: boolean }>(`/notifications/${id}/read`, { method: 'POST' }),
  readAllNotifications: (patientId: string) =>
    req<{ ok: boolean }>(`/notifications/read-all`, { method: 'POST', body: JSON.stringify({ patientId }) }),
};
