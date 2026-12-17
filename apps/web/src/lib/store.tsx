import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Patient } from './types';
import { api } from './api';
import { DEFAULT_FEATURES, type Features, type FeatureName } from './features';

interface AppState {
  patients: Patient[];
  activePatientId: string | null;
  setActivePatientId: (id: string | null) => void;
  activePatient: Patient | null;
  family: Patient[]; // active patient + dependents
  activeClinicId: string;
  setActiveClinicId: (id: string) => void;
  loading: boolean;
  features: Features;
  isEnabled: (name: FeatureName) => boolean;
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
  const [features, setFeatures] = useState<Features>(DEFAULT_FEATURES);
  const [configLoaded, setConfigLoaded] = useState(false);

  useEffect(() => {
    api.patients().then((p) => {
      setPatients(p);
      setLoading(false);
    });
    api.config()
      .then((cfg) => setFeatures({ ...DEFAULT_FEATURES, ...(cfg.features as Partial<Features>) }))
      .catch(() => setFeatures(DEFAULT_FEATURES))
      .finally(() => setConfigLoaded(true));
  }, []);

  const isEnabled = (name: FeatureName) => features[name] !== false;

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
        features,
        isEnabled,
      }}
    >
      {configLoaded ? children : null}
    </Ctx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
