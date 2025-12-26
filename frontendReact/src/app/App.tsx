import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  Activity,
  TrendingUp,
  AlertCircle,
  MessageSquare,
  Search as SearchIcon,
  Video,
  Bot,
  Calendar,
  Users,
  Settings,
  UserCheck,
  BarChart3
} from 'lucide-react';

// Import pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

// Patient pages
import PatientDashboard from './pages/patient/PatientDashboard';
import GlycemiaTracking from './pages/patient/GlycemiaTracking';
import RiskAssessment from './pages/patient/RiskAssessment';
import AIAssistant from './pages/patient/AIAssistant';
import Search from './pages/patient/Search';
import Messages from './pages/patient/PatientMessages';
import VideoCall from './pages/patient/VideoCall';

// Doctor pages
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import Appointments from './pages/doctor/DoctorAppointments';
import Patients from './pages/doctor/PatientsList';
import PatientProfile from './pages/doctor/PatientProfile';
import Articles from './pages/doctor/Articles';
import DoctorMessages from './pages/doctor/DoctorMessages';
import DoctorSettings from './pages/doctor/Settings';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPatients from './pages/admin/AdminPatients';
import AdminDoctors from './pages/admin/AdminDoctors';
import AdminAppointments from './pages/admin/AdminAppointments';

// Components
import Sidebar from './components/Sidebar';
import { useEffect } from 'react';

// Protected Route Component
function ProtectedRoute({ children, role }: { children: React.ReactNode; role: 'patient' | 'doctor' | 'admin' }) {
  const { user, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        navigate('/login');
      } else if (user?.role !== role) {
        navigate('/');
      }
    }
  }, [isAuthenticated, user, role, navigate, loading]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== role) {
    return null;
  }

  return <>{children}</>;
}

// Layout for authenticated pages
function AuthenticatedLayout({ children, role }: { children: React.ReactNode; role: 'patient' | 'doctor' | 'admin' }) {
  const patientMenuItems = [
    { icon: Activity, label: 'Dashboard', path: '/patient/dashboard' },
    { icon: TrendingUp, label: 'Suivi Glycémie', path: '/patient/glycemia' },
    { icon: AlertCircle, label: 'Évaluation Risque', path: '/patient/risk' },
    { icon: Bot, label: 'Assistant IA', path: '/patient/ai-assistant' },
    { icon: SearchIcon, label: 'Recherche', path: '/patient/search' },
    { icon: MessageSquare, label: 'Messages', path: '/patient/messages' },
    { icon: Video, label: 'Téléconsultation', path: '/patient/video' },
  ];

  const doctorMenuItems = [
    { icon: Activity, label: 'Dashboard', path: '/doctor/dashboard' },
    { icon: Calendar, label: 'Rendez-vous', path: '/doctor/appointments' },
    { icon: Users, label: 'Patients', path: '/doctor/patients' },
    { icon: Bot, label: 'Articles', path: '/doctor/articles' },
    { icon: MessageSquare, label: 'Messages', path: '/doctor/messages' },
    { icon: Settings, label: 'Paramètres', path: '/doctor/settings' },
  ];

  const adminMenuItems = [
    { icon: BarChart3, label: 'Dashboard', path: '/admin/dashboard' },
    { icon: Users, label: 'Patients', path: '/admin/patients' },
    { icon: UserCheck, label: 'Médecins', path: '/admin/doctors' },
    { icon: Calendar, label: 'Rendez-vous', path: '/admin/appointments' },
  ];

  const menuItems = role === 'patient' ? patientMenuItems : role === 'doctor' ? doctorMenuItems : adminMenuItems;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar items={menuItems} />
      <div className="flex-1">
        {children}
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Patient routes */}
      <Route path="/patient/dashboard" element={
        <ProtectedRoute role="patient">
          <AuthenticatedLayout role="patient">
            <PatientDashboard />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/patient/glycemia" element={
        <ProtectedRoute role="patient">
          <AuthenticatedLayout role="patient">
            <GlycemiaTracking />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/patient/risk" element={
        <ProtectedRoute role="patient">
          <AuthenticatedLayout role="patient">
            <RiskAssessment />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/patient/ai-assistant" element={
        <ProtectedRoute role="patient">
          <AuthenticatedLayout role="patient">
            <AIAssistant />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/patient/search" element={
        <ProtectedRoute role="patient">
          <AuthenticatedLayout role="patient">
            <Search />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/patient/messages" element={
        <ProtectedRoute role="patient">
          <AuthenticatedLayout role="patient">
            <Messages />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/patient/video" element={
        <ProtectedRoute role="patient">
          <AuthenticatedLayout role="patient">
            <VideoCall />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />

      {/* Doctor routes */}
      <Route path="/doctor/dashboard" element={
        <ProtectedRoute role="doctor">
          <AuthenticatedLayout role="doctor">
            <DoctorDashboard />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/appointments" element={
        <ProtectedRoute role="doctor">
          <AuthenticatedLayout role="doctor">
            <Appointments />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/patients" element={
        <ProtectedRoute role="doctor">
          <AuthenticatedLayout role="doctor">
            <Patients />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/patient/:id" element={
        <ProtectedRoute role="doctor">
          <AuthenticatedLayout role="doctor">
            <PatientProfile />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/articles" element={
        <ProtectedRoute role="doctor">
          <AuthenticatedLayout role="doctor">
            <Articles />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/messages" element={
        <ProtectedRoute role="doctor">
          <AuthenticatedLayout role="doctor">
            <DoctorMessages />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/doctor/settings" element={
        <ProtectedRoute role="doctor">
          <AuthenticatedLayout role="doctor">
            <DoctorSettings />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />

      {/* Admin routes */}
      <Route path="/admin/dashboard" element={
        <ProtectedRoute role="admin">
          <AuthenticatedLayout role="admin">
            <AdminDashboard />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/patients" element={
        <ProtectedRoute role="admin">
          <AuthenticatedLayout role="admin">
            <AdminPatients />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/doctors" element={
        <ProtectedRoute role="admin">
          <AuthenticatedLayout role="admin">
            <AdminDoctors />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/appointments" element={
        <ProtectedRoute role="admin">
          <AuthenticatedLayout role="admin">
            <AdminAppointments />
          </AuthenticatedLayout>
        </ProtectedRoute>
      } />

      {/* Redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

