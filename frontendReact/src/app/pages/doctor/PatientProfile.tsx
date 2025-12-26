import { ArrowLeft, User, Mail, Phone, Calendar, Activity, FileText, Clock, TrendingUp, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import NewNoteModal from './NewNoteModal';
import { apiCall } from '../../../config/api';

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  username: string;
  user_type: string;
}

interface Patient {
  id: number;
  user: User;
  date_naissance: string | null;
  genre: string;
  taille?: number;
  poids?: number;
  telephone?: string;
  latest_glucose?: number;
  risk_level?: string | null;
  notes?: Note[];
  recent_appointments?: Appointment[];
  recent_glucose?: GlucoseMeasure[];
}

interface Note {
  id: number;
  title: string;
  content: string;
  created_at: string;
  doctor_name: string;
}

interface Appointment {
  id: number;
  appointment_date: string;
  appointment_time: string;
  appointment_type: string;
  status: string;
  notes?: string;
}

interface GlucoseMeasure {
  id: number;
  valeur: number;
  date_mesure: string;
}

export default function PatientProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNoteModal, setShowNoteModal] = useState(false);

  useEffect(() => {
    fetchPatientProfile();
  }, [id]);

  const fetchPatientProfile = async () => {
    try {
      setError(null);
      setLoading(true);
      console.log('Fetching patient profile for ID:', id);

      const response = await apiCall(`/patient/profile/${id}/`);
      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', response.status, errorData);
        throw new Error(errorData.error || `Erreur ${response.status}`);
      }

      const data = await response.json();
      console.log('Patient profile data:', data);
      setPatient(data);
    } catch (error: any) {
      console.error('Error fetching patient profile:', error);
      setError(error.message || 'Impossible de charger le profil patient. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  const chartData = patient?.recent_glucose
    ? patient.recent_glucose
      .sort((a: GlucoseMeasure, b: GlucoseMeasure) =>
        new Date(a.date_mesure).getTime() - new Date(b.date_mesure).getTime()
      )
      .map((measure: GlucoseMeasure) => ({
        date: new Date(measure.date_mesure).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        value: measure.valeur
      }))
    : [];

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-600">Chargement...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-screen gap-4">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <p className="text-red-600">{error}</p>
        <button
          onClick={fetchPatientProfile}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="p-8">
        <div className="text-center text-red-600">Patient non trouvé</div>
      </div>
    );
  }

  // Helper function for displaying patient name
  const getPatientName = () => {
    if (patient.user.first_name && patient.user.last_name) {
      return `${patient.user.first_name} ${patient.user.last_name}`;
    }
    return patient.user.first_name || patient.user.username || 'Nouveau Patient';
  };

  // Helper function for displaying initials
  const getInitials = () => {
    const first = (patient.user.first_name?.[0] || patient.user.username?.[0] || '?').toUpperCase();
    const last = (patient.user.last_name?.[0] || '').toUpperCase();
    return `${first}${last}`;
  };

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      {/* Header */}
      <div className="mb-8 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-white rounded-lg transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Profil Patient</h1>
          <p className="text-gray-600">Informations détaillées et historique</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Patient Info */}
        <div className="lg:col-span-1 space-y-6">
          {/* Basic Info Card */}
          <div className="bg-white p-6 rounded-2xl shadow-lg">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white text-2xl font-bold">
                {getInitials()}
              </div>
              <div>
                <h2 className="text-2xl font-bold">{getPatientName()}</h2>
                <p className="text-gray-500">{patient.genre || 'Non renseigné'}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-gray-700">
                <Mail className="w-5 h-5 text-gray-400" />
                <span>{patient.user.email}</span>
              </div>
              {patient.telephone && (
                <div className="flex items-center gap-3 text-gray-700">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <span>{patient.telephone}</span>
                </div>
              )}
              {patient.date_naissance && (
                <div className="flex items-center gap-3 text-gray-700">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <span>{new Date(patient.date_naissance).toLocaleDateString('fr-FR')}</span>
                </div>
              )}
              {!patient.date_naissance && (
                <div className="flex items-center gap-3 text-gray-700">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-400">Date de naissance non renseignée</span>
                </div>
              )}
              {patient.taille && patient.poids && (
                <div className="flex items-center gap-3 text-gray-700">
                  <Activity className="w-5 h-5 text-gray-400" />
                  <span>{patient.taille} cm | {patient.poids} kg</span>
                </div>
              )}
            </div>

            {patient.latest_glucose && (
              <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Dernière Glycémie</div>
                <div className={`text-3xl font-bold ${patient.latest_glucose > 140 ? 'text-red-600' :
                  patient.latest_glucose < 70 ? 'text-orange-600' :
                    'text-green-600'
                  }`}>
                  {patient.latest_glucose} mg/dL
                </div>
              </div>
            )}

            <button
              onClick={() => setShowNoteModal(true)}
              className="w-full mt-4 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all font-medium shadow-lg flex items-center justify-center gap-2"
            >
              <FileText className="w-5 h-5" />
              Ajouter une note
            </button>
          </div>

          {/* Recent Appointments */}
          {patient.recent_appointments && patient.recent_appointments.length > 0 && (
            <div className="bg-white p-6 rounded-2xl shadow-lg">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-cyan-600" />
                Rendez-vous récents
              </h3>
              <div className="space-y-3">
                {patient.recent_appointments.map((apt: Appointment) => (
                  <div key={apt.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="font-medium text-sm">
                      {new Date(apt.appointment_date).toLocaleDateString('fr-FR')}
                      {' à '}
                      {apt.appointment_time.slice(0, 5)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {apt.appointment_type} - {apt.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Charts & Notes */}
        <div className="lg:col-span-2 space-y-6">
          {/* Glucose Chart */}
          {chartData.length > 0 && (
            <div className="bg-white p-6 rounded-2xl shadow-lg">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Historique Glycémie (10 dernières mesures)
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Notes */}
          {patient.notes && patient.notes.length > 0 && (
            <div className="bg-white p-6 rounded-2xl shadow-lg">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Mes Notes ({patient.notes.length})
              </h3>
              <div className="space-y-4">
                {patient.notes.map((note: Note) => (
                  <div key={note.id} className="p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-gray-800">{note.title}</h4>
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Clock className="w-4 h-4" />
                        {new Date(note.created_at).toLocaleDateString('fr-FR')}
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm whitespace-pre-wrap">{note.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Note Modal */}
      <NewNoteModal
        isOpen={showNoteModal}
        onClose={() => setShowNoteModal(false)}
        onSuccess={fetchPatientProfile}
        preselectedPatientId={patient.id}
      />
    </div>
  );
}
