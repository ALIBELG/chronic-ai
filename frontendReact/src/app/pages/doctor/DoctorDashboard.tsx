import { Users, Calendar, MessageSquare, AlertCircle, Activity, Clock, FileText, Bell, Plus, Edit, TrendingUp, Heart } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiCall } from '../../../config/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import NewAppointmentModal from './NewAppointmentModal';
import NewNoteModal from './NewNoteModal';

interface Appointment {
  id: number;
  patient_name: string;
  type: string;
  time: string;
  status: string;
  patient_id: number;
}

interface Patient {
  id: number;
  user: {
    first_name: string;
    last_name: string;
    email: string;
    username: string;
  };
  genre: string;
  telephone: string;
  latest_glucose?: number;
  risk_level?: string;
}

interface Room {
  id: number;
  name: string;
  patient_room: number;
  patient_name?: string;
  last_message?: string;
  unread?: number;
}

interface Alert {
  id: number;
  patient_name: string;
  message: string;
  type: 'critical' | 'warning' | 'info';
  timestamp: string;
  glucose_level?: number;
}

interface Stats {
  total_patients: number;
  patients_today: number;
  appointments_today: number;
  unread_messages: number;
  urgent_alerts: number;
  high_risk_patients: number;
  pending_labs?: number;
}

const COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B'];

export default function DoctorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    total_patients: 0,
    patients_today: 0,
    appointments_today: 0,
    unread_messages: 0,
    urgent_alerts: 0,
    high_risk_patients: 0
  });
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [patientStats, setPatientStats] = useState<any[]>([]);
  const [glucoseStats, setGlucoseStats] = useState<any[]>([]);
  const [riskDistribution, setRiskDistribution] = useState<any[]>([]);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch real patients from API
      const patientsResponse = await apiCall('/doctor/patients/');
      let patientsList: Patient[] = [];
      if (patientsResponse.ok) {
        const patientsData = await patientsResponse.json();
        patientsList = (Array.isArray(patientsData) ? patientsData : patientsData.results || []).map((p: any) => ({
          id: p.id,
          user: {
            first_name: p.user?.first_name || '',
            last_name: p.user?.last_name || '',
            email: p.user?.email || '',
            username: p.user?.username || ''
          },
          genre: p.genre || '',
          telephone: p.telephone || p.user?.phone || '',
          latest_glucose: p.latest_glucose,
          risk_level: p.risk_level
        }));
        setPatients(patientsList);
      }

      // Fetch real appointments from API
      const appointmentsResponse = await apiCall('/doctor/appointments/');
      let appointmentsList: Appointment[] = [];
      if (appointmentsResponse.ok) {
        const appointmentsData = await appointmentsResponse.json();
        appointmentsList = (Array.isArray(appointmentsData) ? appointmentsData : appointmentsData.results || [])
          .filter((a: any) => a.status !== 'completed')
          .map((a: any) => ({
            id: a.id,
            patient_name: a.patient_name ||
              (a.patient?.user?.first_name && a.patient?.user?.last_name
                ? `${a.patient.user.first_name} ${a.patient.user.last_name}`
                : a.patient?.user?.first_name || a.patient?.user?.username || 'Patient'),
            type: a.appointment_type,
            time: a.appointment_time,
            status: a.status,
            patient_id: a.patient?.id || a.patient_id
          }));
        setAppointments(appointmentsList);
      }

      // Mock rooms for now
      setRooms([]);

      // Create alerts for high risk patients
      const urgentAlerts: Alert[] = patientsList
        .filter((p: Patient) => p.latest_glucose && p.latest_glucose > 140)
        .map((p: Patient) => ({
          id: p.id,
          patient_name: `${p.user.first_name || p.user.username} ${p.user.last_name || ''}`.trim(),
          message: `Glycémie élevée: ${p.latest_glucose} mg/dL`,
          type: 'critical' as const,
          timestamp: new Date().toISOString(),
          glucose_level: p.latest_glucose
        }));
      setAlerts(urgentAlerts);

      setStats({
        total_patients: patientsList.length,
        patients_today: appointmentsList.filter(a => a.status === 'confirmed').length,
        appointments_today: appointmentsList.length,
        unread_messages: 0,
        urgent_alerts: urgentAlerts.length,
        high_risk_patients: patientsList.filter(p => p.risk_level === 'high').length,
        pending_labs: 0
      });

      // Generate chart data
      generateChartData(patientsList);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateChartData = (patientsList: Patient[]) => {
    // Stats des 7 derniers jours (consultations simulées)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
        patients: Math.floor(Math.random() * 12) + 3
      };
    });
    setPatientStats(last7Days);

    // Distribution des niveaux de risque
    const normalCount = patientsList.filter(p => !p.latest_glucose || p.latest_glucose <= 140).length;
    const elevatedCount = patientsList.filter(p => p.latest_glucose && p.latest_glucose > 140 && p.latest_glucose <= 200).length;
    const highCount = patientsList.filter(p => p.latest_glucose && p.latest_glucose > 200).length;

    setRiskDistribution([
      { name: 'Normal', value: normalCount, color: '#10B981' },
      { name: 'Élevé', value: elevatedCount, color: '#F59E0B' },
      { name: 'Critique', value: highCount, color: '#EF4444' }
    ]);

    // Stats glycémie moyenne par semaine (simulé)
    const glucoseData = Array.from({ length: 4 }, (_, i) => ({
      week: `S${i + 1}`,
      average: 120 + Math.random() * 40
    }));
    setGlucoseStats(glucoseData);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'confirmé':
      case 'confirmed':
        return 'bg-green-100 text-green-700';
      case 'en attente':
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'annulé':
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-blue-100 text-blue-700';
    }
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'critical':
        return 'border-l-4 border-red-500 bg-red-50';
      case 'warning':
        return 'border-l-4 border-yellow-500 bg-yellow-50';
      default:
        return 'border-l-4 border-blue-500 bg-blue-50';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Activity className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          Bienvenue, Dr. {user?.first_name || 'Docteur'}!
        </h1>
        <p className="text-gray-600">Voici votre aperçu pour aujourd'hui.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-xl shadow-md flex items-center space-x-4 border-l-4 border-cyan-500 hover:shadow-lg transition-shadow">
          <div className="p-3 rounded-full bg-cyan-100 text-cyan-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Patients Aujourd'hui</p>
            <p className="text-2xl font-semibold text-gray-800">{stats.patients_today || stats.appointments_today}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-md flex items-center space-x-4 border-l-4 border-green-500 hover:shadow-lg transition-shadow">
          <div className="p-3 rounded-full bg-green-100 text-green-600">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Résultats en Attente</p>
            <p className="text-2xl font-semibold text-gray-800">{stats.pending_labs}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-md flex items-center space-x-4 border-l-4 border-yellow-500 hover:shadow-lg transition-shadow">
          <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Messages Non Lus</p>
            <p className="text-2xl font-semibold text-gray-800">{stats.unread_messages}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-md flex items-center space-x-4 border-l-4 border-red-500 hover:shadow-lg transition-shadow">
          <div className="p-3 rounded-full bg-red-100 text-red-600">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Alertes Urgentes</p>
            <p className="text-2xl font-semibold text-gray-800">{stats.urgent_alerts}</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Appointments */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-md">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-cyan-600" />
              Rendez-vous à Venir
            </h2>
            <a href="#" className="text-sm text-cyan-600 hover:text-cyan-800 font-medium">
              Voir Tout →
            </a>
          </div>
          <div className="space-y-4">
            {appointments.length > 0 ? (
              appointments.slice(0, 5).map((apt) => (
                <div key={apt.id} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition duration-200">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                    {apt.patient_name?.substring(0, 2).toUpperCase() || 'PT'}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-800">{apt.patient_name}</p>
                    <p className="text-xs text-gray-500">{apt.type || 'Consultation'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-700 flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {apt.time}
                    </p>
                    <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(apt.status)}`}>
                      {apt.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Aucun rendez-vous pour aujourd'hui</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions & Alerts */}
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-600" />
            Actions Rapides
          </h2>
          <div className="space-y-3 mb-6">
            <button
              onClick={() => setShowAppointmentModal(true)}
              className="w-full flex items-center justify-center px-4 py-3 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-700 hover:to-cyan-800 focus:outline-none transition duration-200"
            >
              <Plus className="w-5 h-5 mr-2" />
              Nouveau Rendez-vous
            </button>
            <button
              onClick={() => setShowNoteModal(true)}
              className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition duration-200"
            >
              <Edit className="w-5 h-5 mr-2" />
              Ajouter Note Patient
            </button>
          </div>

          <h2 className="text-lg font-semibold text-gray-800 mb-4 border-t pt-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-red-600" />
            Alertes Récentes
          </h2>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {alerts.length > 0 ? (
              alerts.map((alert) => (
                <div key={alert.id} className={`border-l-4 p-3 rounded-r-lg ${getAlertColor(alert.type)}`}>
                  <p className="text-sm font-medium text-gray-800">{alert.message}</p>
                  <p className="text-xs text-gray-600 mt-1">{alert.patient_name}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-gray-500">
                <Bell className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Aucune alerte</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Patient Statistics Chart */}
      <div className="mt-6 bg-white p-6 rounded-xl shadow-md">
        <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center gap-2">
          <Activity className="w-6 h-6 text-cyan-600" />
          Statistiques Patients (7 derniers jours)
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={patientStats}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="patients" fill="#0891b2" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Patients List */}
      <div className="mt-6 bg-white p-6 rounded-xl shadow-md">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-cyan-600" />
            Patients Récents
          </h2>
          <a href="#" className="text-sm text-cyan-600 hover:text-cyan-800 font-medium">
            Voir Tous →
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4">Patient</th>
                <th className="text-left py-3 px-4">Contact</th>
                <th className="text-left py-3 px-4">Genre</th>
                <th className="text-left py-3 px-4">Dernière Glycémie</th>
                <th className="text-left py-3 px-4">Risque</th>
              </tr>
            </thead>
            <tbody>
              {patients.slice(0, 5).map((patient) => (
                <tr
                  key={patient.id}
                  onClick={() => navigate(`/doctor/patient/${patient.id}`)}
                  className="border-b hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {(patient.user.first_name?.[0] || patient.user.username?.[0] || 'P').toUpperCase()}
                        {(patient.user.last_name?.[0] || '').toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">
                          {patient.user.first_name && patient.user.last_name
                            ? `${patient.user.first_name} ${patient.user.last_name}`
                            : patient.user.first_name || patient.user.username || 'Patient'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {patient.telephone || patient.user.email}
                  </td>
                  <td className="py-3 px-4 text-sm">{patient.genre}</td>
                  <td className="py-3 px-4">
                    {patient.latest_glucose ? (
                      <span className={`font-semibold ${patient.latest_glucose > 140 ? 'text-red-600' :
                        patient.latest_glucose < 70 ? 'text-orange-600' :
                          'text-green-600'
                        }`}>
                        {patient.latest_glucose} mg/dL
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {patient.risk_level ? (
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${patient.risk_level === 'high' ? 'bg-red-100 text-red-700' :
                        patient.risk_level === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                        {patient.risk_level === 'high' ? 'Élevé' :
                          patient.risk_level === 'medium' ? 'Moyen' : 'Faible'}
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <NewAppointmentModal
        isOpen={showAppointmentModal}
        onClose={() => setShowAppointmentModal(false)}
        onSuccess={() => {
          fetchDashboardData();
          setShowAppointmentModal(false);
        }}
      />
      <NewNoteModal
        isOpen={showNoteModal}
        onClose={() => setShowNoteModal(false)}
        onSuccess={() => {
          setShowNoteModal(false);
        }}
      />
    </div>
  );
}
