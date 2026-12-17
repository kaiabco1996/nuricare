export type FeatureName =
  | 'insurance'
  | 'emr'
  | 'payments'
  | 'messaging'
  | 'medications'
  | 'map'
  | 'reports';

export type Features = Record<FeatureName, boolean>;

// Default: everything on (used until /api/config resolves, and as a fallback).
export const DEFAULT_FEATURES: Features = {
  insurance: true,
  emr: true,
  payments: true,
  messaging: true,
  medications: true,
  map: true,
  reports: true,
};
