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
        <Route path="records" element={<HealthRecords />} />
        <Route path="medications" element={<Medications />} />
        <Route path="insurance" element={<Insurance />} />
        <Route path="payments" element={<Payments />} />
        <Route path="messages" element={<Messages />} />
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
        <Route path="patients/:id" element={<PatientEMR />} />
        <Route path="billing" element={<Billing />} />
        <Route path="insurance" element={<ClinicInsurance />} />
        <Route path="reports" element={<Reports />} />
        <Route path="messages" element={<ClinicMessages />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
