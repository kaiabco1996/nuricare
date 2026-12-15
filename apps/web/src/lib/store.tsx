import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Patient } from './types';
import { api } from './api';

interface AppState {
  patients: Patient[];
  activePatientId: string | null;
  setActivePatientId: (id: string | null) => void;
  activePatient: Patient | null;
  family: Patient[]; // active patient + dependents
  activeClinicId: string;
  setActiveClinicId: (id: string) => void;
  loading: boolean;
}

const Ctx = createContext<AppState | null>(null);

const DEFAULT_CLINIC = 'clinic-orchard';

export function AppProvider({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [activePatientId, setActivePatientIdState] = useState<string | null>(
    () => localStorage.getItem('nuri.activePatientId')
  );
  const [activeClinicId, setActiveClinicIdState] = useState<string>(
    () => localStorage.getItem('nuri.activeClinicId') || DEFAULT_CLINIC
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.patients().then((p) => {
      setPatients(p);
      setLoading(false);
    });
  }, []);

  const setActivePatientId = (id: string | null) => {
    setActivePatientIdState(id);
    if (id) localStorage.setItem('nuri.activePatientId', id);
    else localStorage.removeItem('nuri.activePatientId');
  };
  const setActiveClinicId = (id: string) => {
    setActiveClinicIdState(id);
    localStorage.setItem('nuri.activeClinicId', id);
  };

  const activePatient = patients.find((p) => p.id === activePatientId) || null;
  const guardianId = activePatient
    ? activePatient.is_dependent
      ? activePatient.guardian_id
      : activePatient.id
    : null;
  const family = guardianId
    ? patients.filter((p) => p.id === guardianId || p.guardian_id === guardianId)
    : [];

  return (
    <Ctx.Provider
      value={{
        patients,
        activePatientId,
        setActivePatientId,
        activePatient,
        family,
        activeClinicId,
        setActiveClinicId,
        loading,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
