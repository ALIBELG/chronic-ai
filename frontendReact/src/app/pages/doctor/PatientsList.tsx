import { Users, Search, Eye, Phone, Mail, Activity, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiCall } from '../../../config/api';

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  username: string;
  user_type: 'patient' | 'doctor';
}

interface Patient {
  id: number;
  user: User;
  date_naissance: string | null;
  genre: string;
  telephone?: string;
  taille?: number;
  poids?: number;
  latest_glucose?: number;
  risk_level?: 'low' | 'medium' | 'high' | null;
}

export default function PatientsList() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setError(null);
      const response = await apiCall('/doctor/patients/');
      if (!response.ok) {
        throw new Error('Erreur lors de la récupération des patients');
      }
      const data = await response.json();
      console.log('API Response for patients:', data);
      // Handle both array and paginated response
      setPatients(Array.isArray(data) ? data : data.results || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
      setError('Impossible de charger les patients. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  const calculateAge = (birthDate: string | null) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const getGlucoseColor = (glucose?: number) => {
    if (!glucose) return 'text-gray-500';
    if (glucose > 140) return 'text-red-600';
    if (glucose < 70) return 'text-orange-600';
    return 'text-green-600';
  };

  const getRiskBadge = (risk?: string) => {
    if (!risk) return null;
    const colors = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800'
    };
    return colors[risk as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const filteredPatients = patients.filter(patient =>
    `${patient.user.first_name || ''} ${patient.user.last_name || ''}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (patient.user.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (patient.telephone || '').includes(searchTerm)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <p className="text-red-600">{error}</p>
        <button
          onClick={fetchPatients}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">Mes Patients</h1>
        <p className="text-gray-600">Liste complète de vos patients</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Patients</p>
              <p className="text-3xl font-bold text-gray-800">{patients.length}</p>
            </div>
            <Users className="w-12 h-12 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Risque Élevé</p>
              <p className="text-3xl font-bold text-red-600">
                {patients.filter(p => p.risk_level === 'high').length}
              </p>
            </div>
            <AlertCircle className="w-12 h-12 text-red-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Glycémie Anormale</p>
              <p className="text-3xl font-bold text-orange-600">
                {patients.filter(p => p.latest_glucose && (p.latest_glucose > 140 || p.latest_glucose < 70)).length}
              </p>
            </div>
            <Activity className="w-12 h-12 text-orange-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Visites ce mois</p>
              <p className="text-3xl font-bold text-green-600">
                {patients.filter(p => p.latest_glucose).length}
              </p>
            </div>
            <Eye className="w-12 h-12 text-green-600" />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-xl shadow-md mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Rechercher par nom, email ou téléphone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Patients Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold">Patient</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Contact</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Informations</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Glycémie</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Risque</th>
                <th className="px-6 py-4 text-left text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredPatients.map((patient) => (
                <tr key={patient.id} className="hover:bg-blue-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                        {(patient.user.first_name?.[0] || patient.user.username?.[0] || '?').toUpperCase()}
                        {(patient.user.last_name?.[0] || '').toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">
                          {patient.user.first_name && patient.user.last_name
                            ? `${patient.user.first_name} ${patient.user.last_name}`
                            : patient.user.first_name || patient.user.username || 'Nouveau Patient'}
                        </p>
                        <p className="text-sm text-gray-500">
                          {calculateAge(patient.date_naissance) !== null ? `${calculateAge(patient.date_naissance)} ans` : 'Âge non renseigné'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="w-4 h-4" />
                        {patient.telephone || 'Non renseigné'}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Mail className="w-4 h-4" />
                        {patient.user.email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1 text-sm">
                      <p className="text-gray-600">
                        <span className="font-medium">Genre:</span> {patient.genre}
                      </p>
                      <p className="text-gray-600">
                        <span className="font-medium">Groupe:</span> {patient.genre === 'homme' ? 'M' : 'F'}
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {patient.latest_glucose ? (
                      <div className="flex items-center gap-2">
                        <Activity className={`w-5 h-5 ${getGlucoseColor(patient.latest_glucose)}`} />
                        <span className={`font-semibold ${getGlucoseColor(patient.latest_glucose)}`}>
                          {patient.latest_glucose} mg/dL
                        </span>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-sm">Non mesurée</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {patient.risk_level ? (
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRiskBadge(patient.risk_level)}`}>
                        {patient.risk_level === 'high' ? 'Élevé' :
                          patient.risk_level === 'medium' ? 'Moyen' : 'Faible'}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-sm">Non évalué</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <Link
                      to={`/doctor/patient/${patient.id}`}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    >
                      <Eye className="w-4 h-4" />
                      Voir Profil
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredPatients.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">Aucun patient trouvé</p>
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="mt-6 text-center text-sm text-gray-600">
        Affichage de {filteredPatients.length} patient(s) sur {patients.length} total
      </div>
    </div>
  );
}
