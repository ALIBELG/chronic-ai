import { Activity, Calendar, TrendingUp, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useState, useEffect } from 'react';
import { apiCall, API_ENDPOINTS } from '../../../config/api';

interface GlucoseMeasure {
  id: number;
  valeur: number;
  date_mesure: string;
}

interface Statistics {
  average: number;
  min: number;
  max: number;
  count: number;
}

interface Appointment {
  id: number;
  doctor_name: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: string;
  status: string;
  notes?: string;
}

export default function PatientDashboard() {
  const [glucoseData, setGlucoseData] = useState<GlucoseMeasure[]>([]);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [latestMeasure, setLatestMeasure] = useState<GlucoseMeasure | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Récupérer les mesures de glycémie
        const measuresResponse = await apiCall(API_ENDPOINTS.GLUCOSE.LIST);
        const measures = await measuresResponse.json();
        setGlucoseData(measures.results || measures);

        // Récupérer la dernière mesure
        const latestResponse = await apiCall(API_ENDPOINTS.GLUCOSE.LATEST);
        const latest = await latestResponse.json();
        setLatestMeasure(latest);

        // Récupérer les statistiques
        const statsResponse = await apiCall(API_ENDPOINTS.GLUCOSE.STATISTICS);
        const stats = await statsResponse.json();
        setStatistics(stats);

        // Récupérer les rendez-vous
        const appointmentsResponse = await fetch('http://localhost:8000/api/patient/appointments/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`
          }
        });
        if (appointmentsResponse.ok) {
          const appointmentsData = await appointmentsResponse.json();
          setAppointments(appointmentsData);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getRiskLevel = () => {
    if (!statistics) return { level: 'N/A', color: 'bg-gray-100 text-gray-800', icon: '?' };
    const avg = statistics.average;
    if (avg < 100) return { level: 'Faible', color: 'bg-green-100 text-green-800', icon: '✓' };
    if (avg < 110) return { level: 'Moyen', color: 'bg-yellow-100 text-yellow-800', icon: '!' };
    return { level: 'Élevé', color: 'bg-red-100 text-red-800', icon: '!!' };
  };

  const risk = getRiskLevel();

  // Sort data chronologically (oldest first, newest last) so latest dates appear on the right
  const chartData = [...glucoseData]
    .sort((a, b) => new Date(a.date_mesure).getTime() - new Date(b.date_mesure).getTime())
    .slice(-7)
    .map(item => ({
      date: new Date(item.date_mesure).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
      value: item.valeur
    }));

  if (loading) {
    return (
      <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-4xl mb-2 bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">Tableau de bord</h1>
        <p className="text-gray-600">Bienvenue sur votre espace santé</p>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all border border-blue-100 group hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <Activity className="w-7 h-7 text-white" />
            </div>
            <span className="text-sm text-gray-500 bg-blue-50 px-3 py-1 rounded-full">Dernière mesure</span>
          </div>
          <div className="text-4xl mb-2 bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
            {latestMeasure ? `${latestMeasure.valeur} mg/dL` : 'N/A'}
          </div>
          <div className="text-sm text-gray-500">
            {latestMeasure ? new Date(latestMeasure.date_mesure).toLocaleString('fr-FR') : 'Aucune mesure'}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all border border-green-100 group hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
              <TrendingUp className="w-7 h-7 text-white" />
            </div>
            <span className="text-sm text-gray-500 bg-green-50 px-3 py-1 rounded-full">Moyenne</span>
          </div>
          <div className="text-4xl mb-2 bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent">
            {statistics ? `${Math.round(statistics.average)} mg/dL` : 'N/A'}
          </div>
          <div className="text-sm text-gray-600">
            Min: {statistics?.min || 'N/A'} | Max: {statistics?.max || 'N/A'}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all border border-purple-100 group hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <div className={`w-14 h-14 bg-gradient-to-br ${risk.level === 'Faible' ? 'from-green-500 to-green-600' :
                risk.level === 'Moyen' ? 'from-yellow-500 to-yellow-600' :
                  'from-red-500 to-red-600'
              } rounded-xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}>
              <AlertCircle className="w-7 h-7 text-white" />
            </div>
            <span className="text-sm text-gray-500 bg-purple-50 px-3 py-1 rounded-full">Score de risque</span>
          </div>
          <div className="text-4xl mb-2">{risk.level}</div>
          <div className={`inline-block px-4 py-2 rounded-full text-sm ${risk.color} shadow-sm`}>
            {risk.icon} Niveau {risk.level.toLowerCase()}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white p-6 rounded-2xl shadow-lg mb-8 border border-gray-100">
        <h2 className="text-xl mb-6 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-blue-600" />
          Tendance Glycémie ({chartData.length} derniers jours)
        </h2>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px' }}
                labelStyle={{ color: '#333' }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                strokeWidth={3}
                dot={{ fill: '#3b82f6', r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center text-gray-500 py-12">
            Aucune donnée disponible. Ajoutez vos premières mesures!
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl flex items-center gap-2">
            <Calendar className="w-6 h-6 text-blue-600" />
            Actions Rapides
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <button className="p-4 border-2 border-blue-200 rounded-xl hover:bg-blue-50 transition-colors text-left">
            <Activity className="w-8 h-8 text-blue-600 mb-2" />
            <div className="font-semibold">Ajouter une mesure</div>
            <div className="text-sm text-gray-500">Enregistrer votre glycémie</div>
          </button>
          <button className="p-4 border-2 border-green-200 rounded-xl hover:bg-green-50 transition-colors text-left">
            <AlertCircle className="w-8 h-8 text-green-600 mb-2" />
            <div className="font-semibold">Évaluer mon risque</div>
            <div className="text-sm text-gray-500">Test de dépistage</div>
          </button>
          <button className="p-4 border-2 border-purple-200 rounded-xl hover:bg-purple-50 transition-colors text-left">
            <Calendar className="w-8 h-8 text-purple-600 mb-2" />
            <div className="font-semibold">Prendre RDV</div>
            <div className="text-sm text-gray-500">Consulter un médecin</div>
          </button>
        </div>
      </div>

      {/* Mes Rendez-vous */}
      {appointments.length > 0 && (
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-600" />
              Mes Rendez-vous
            </h2>
          </div>
          <div className="space-y-4">
            {appointments.slice(0, 5).map((appointment) => (
              <div
                key={appointment.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center text-white font-semibold">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800">{appointment.doctor_name}</div>
                    <div className="text-sm text-gray-500">
                      {new Date(appointment.appointment_date).toLocaleDateString('fr-FR', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                      {' à '}
                      {appointment.appointment_time.slice(0, 5)}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Type: {appointment.appointment_type}
                    </div>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    appointment.status === 'confirmed'
                      ? 'bg-green-100 text-green-700'
                      : appointment.status === 'pending'
                      ? 'bg-yellow-100 text-yellow-700'
                      : appointment.status === 'completed'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {appointment.status === 'confirmed'
                    ? 'Confirmé'
                    : appointment.status === 'pending'
                    ? 'En attente'
                    : appointment.status === 'completed'
                    ? 'Terminé'
                    : 'Annulé'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}