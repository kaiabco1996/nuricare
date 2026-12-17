import { Routes, Route, Navigate } from 'react-router-dom';
import Landing from './pages/Landing';

import PatientShell from './patient/PatientShell';
import PatientLogin from './patient/Login';
import PatientDashboard from './patient/Dashboard';
import Clinics from './patient/Clinics';
import ClinicProfile from './patient/ClinicProfile';
import Book from './patient/Book';
import Appointments from './patient/Appointments';
import AppointmentDetail from './patient/AppointmentDetail';
import Family from './patient/Family';
import HealthRecords from './patient/HealthRecords';
import Medications from './patient/Medications';
import Insurance from './patient/Insurance';
import Payments from './patient/Payments';
import Messages from './patient/Messages';
import Profile from './patient/Profile';
import Notifications from './patient/Notifications';

import ClinicShell from './clinic/ClinicShell';
import ClinicLogin from './clinic/Login';
import ClinicDashboard from './clinic/Dashboard';
import Queue from './clinic/Queue';
import ClinicAppointments from './clinic/Appointments';
import PatientsList from './clinic/PatientsList';
import PatientEMR from './clinic/PatientEMR';
import Billing from './clinic/Billing';
import ClinicInsurance from './clinic/Insurance';
import Reports from './clinic/Reports';
import Settings from './clinic/Settings';
import ClinicMessages from './clinic/Messages';
import { FeatureRoute } from './lib/FeatureRoute';

const P = '/patient/dashboard';
const C = '/clinic/dashboard';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      {/* Patient portal */}
      <Route path="/patient/login" element={<PatientLogin />} />
      <Route path="/patient" element={<PatientShell />}>
        <Route index element={<Navigate to="/patient/dashboard" replace />} />
        <Route path="dashboard" element={<PatientDashboard />} />
        <Route path="clinics" element={<Clinics />} />
        <Route path="clinics/:id" element={<ClinicProfile />} />
        <Route path="book" element={<Book />} />
        <Route path="book/:clinicId" element={<Book />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="appointments/:id" element={<AppointmentDetail />} />
        <Route path="family" element={<Family />} />
        <Route path="records" element={<FeatureRoute feature="emr" redirectTo={P}><HealthRecords /></FeatureRoute>} />
        <Route path="medications" element={<FeatureRoute feature="medications" redirectTo={P}><Medications /></FeatureRoute>} />
        <Route path="insurance" element={<FeatureRoute feature="insurance" redirectTo={P}><Insurance /></FeatureRoute>} />
        <Route path="payments" element={<FeatureRoute feature="payments" redirectTo={P}><Payments /></FeatureRoute>} />
        <Route path="messages" element={<FeatureRoute feature="messaging" redirectTo={P}><Messages /></FeatureRoute>} />
        <Route path="profile" element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />
      </Route>

      {/* Clinic portal */}
      <Route path="/clinic/login" element={<ClinicLogin />} />
      <Route path="/clinic" element={<ClinicShell />}>
        <Route index element={<Navigate to="/clinic/dashboard" replace />} />
        <Route path="dashboard" element={<ClinicDashboard />} />
        <Route path="queue" element={<Queue />} />
        <Route path="appointments" element={<ClinicAppointments />} />
        <Route path="patients" element={<PatientsList />} />
        <Route path="patients/:id" element={<FeatureRoute feature="emr" redirectTo={C}><PatientEMR /></FeatureRoute>} />
        <Route path="billing" element={<FeatureRoute feature="payments" redirectTo={C}><Billing /></FeatureRoute>} />
        <Route path="insurance" element={<FeatureRoute feature="insurance" redirectTo={C}><ClinicInsurance /></FeatureRoute>} />
        <Route path="reports" element={<FeatureRoute feature="reports" redirectTo={C}><Reports /></FeatureRoute>} />
        <Route path="messages" element={<FeatureRoute feature="messaging" redirectTo={C}><ClinicMessages /></FeatureRoute>} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
