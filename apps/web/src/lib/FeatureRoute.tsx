import { Navigate } from 'react-router-dom';
import { useApp } from './store';
import type { FeatureName } from './features';

/** Wraps a route element; redirects to the portal dashboard if the feature is off. */
export function FeatureRoute({
  feature, redirectTo, children,
}: {
  feature: FeatureName;
  redirectTo: string;
  children: React.ReactNode;
}) {
  const { isEnabled } = useApp();
  if (!isEnabled(feature)) return <Navigate to={redirectTo} replace />;
  return <>{children}</>;
}
