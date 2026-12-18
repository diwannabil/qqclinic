import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import { LoadingBlock } from "./components/ui.jsx";

import PublicLayout from "./layouts/PublicLayout.jsx";
import DashboardLayout from "./layouts/DashboardLayout.jsx";

import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/auth/LoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";

import PatientDashboard from "./pages/patient/PatientDashboard.jsx";
import PatientSchedulePage from "./pages/patient/PatientSchedulePage.jsx";
import PatientBookingPage from "./pages/patient/PatientBookingPage.jsx";
import PatientQueueStatusPage from "./pages/patient/PatientQueueStatusPage.jsx";

import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminQueuesPage from "./pages/admin/AdminQueuesPage.jsx";
import AdminSchedulesPage from "./pages/admin/AdminSchedulesPage.jsx";
import AdminPatientsPage from "./pages/admin/AdminPatientsPage.jsx";
import AdminDoctorsPage from "./pages/admin/AdminDoctorsPage.jsx";

import DoctorDashboard from "./pages/doctor/DoctorDashboard.jsx";
import DoctorExamPage from "./pages/doctor/DoctorExamPage.jsx";

import SuperAdminDashboard from "./pages/superadmin/SuperAdminDashboard.jsx";
import SuperAdminUsersPage from "./pages/superadmin/SuperAdminUsersPage.jsx";
import SuperAdminPermissionsPage from "./pages/superadmin/SuperAdminPermissionsPage.jsx";
import SuperAdminSettingsPage from "./pages/superadmin/SuperAdminSettingsPage.jsx";

function ProtectedRoute({ children, roles }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <div className="min-h-dvh bg-surface"><LoadingBlock label="Memuat sesi..." /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

function GuestRoute({ children }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <div className="min-h-dvh bg-surface"><LoadingBlock label="Memuat..." /></div>;
  if (isAuthenticated) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

function homeFor(role) {
  switch (role) {
    case "super_admin": return "/super-admin";
    case "admin": return "/admin";
    case "doctor": return "/dokter";
    case "patient": return "/pasien";
    default: return "/";
  }
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
      </Route>

      <Route path="/pasien" element={<ProtectedRoute roles={["patient"]}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<PatientDashboard />} />
        <Route path="jadwal" element={<PatientSchedulePage />} />
        <Route path="daftar-antrean" element={<PatientBookingPage />} />
        <Route path="status-antrean" element={<PatientQueueStatusPage />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="antrean" element={<AdminQueuesPage />} />
        <Route path="jadwal" element={<AdminSchedulesPage />} />
        <Route path="pasien" element={<AdminPatientsPage />} />
        <Route path="dokter" element={<AdminDoctorsPage />} />
      </Route>

      <Route path="/dokter" element={<ProtectedRoute roles={["doctor"]}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<DoctorDashboard />} />
        <Route path="pemeriksaan/:queueId" element={<DoctorExamPage />} />
      </Route>

      <Route path="/super-admin" element={<ProtectedRoute roles={["super_admin"]}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<SuperAdminDashboard />} />
        <Route path="pengguna" element={<SuperAdminUsersPage />} />
        <Route path="hak-akses" element={<SuperAdminPermissionsPage />} />
        <Route path="konfigurasi" element={<SuperAdminSettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
