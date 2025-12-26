import { Search as SearchIcon, User, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { apiCall } from '../../../config/api';

interface Patient {
  id: number;
  user: {
    first_name: string;
    last_name: string;
    username: string;
  };
  date_naissance: string;
  genre: string;
  latest_glucose_value?: number; // From API if available, or just ignore for now
  risk_level?: string;
}

export default function Patients() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const response = await apiCall('/doctor/patients/');
      const data = await response.json();
      console.log('API Response for patients:', data);
      setPatients(data.results || data);
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateAge = (dateString: string) => {
    if (!dateString) return null;
    const today = new Date();
    const birthDate = new Date(dateString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const filteredPatients = patients.filter(patient => {
    const fullName = `${patient.user?.first_name || ''} ${patient.user?.last_name || ''}`.toLowerCase();
    const username = patient.user?.username?.toLowerCase() || '';
    return fullName.includes(searchTerm.toLowerCase()) || username.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="p-8">
      <h1 className="text-3xl mb-8">Patients</h1>

      {/* Search */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Rechercher un patient..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 p-3 border rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Patients Grid */}
      {loading ? (
        <div className="text-center py-10">Chargement...</div>
      ) : filteredPatients.length === 0 ? (
        <div className="text-center py-10 text-gray-500">Aucun patient trouvé.</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPatients.map((patient) => {
            const age = calculateAge(patient.date_naissance);
            const displayName = (patient.user?.first_name && patient.user?.last_name)
              ? `${patient.user.first_name} ${patient.user.last_name}`
              : patient.user?.username || 'Nouveau Patient';

            return (
              <div key={patient.id} className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-semibold">{displayName}</h3>
                      <p className="text-sm text-gray-500">
                        {age ? `${age} ans` : 'Aucune information'}
                      </p>
                    </div>
                  </div>
                  {/* Alert icon could be added here if backend provides alert flags */}
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Dernière visite</span>
                    <span className="italic text-gray-400">Non disponible</span>
                  </div>
                  {/* Example status - in a real app, logic would derive this */}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Informations</span>
                    <span className="text-blue-600">{patient.date_naissance ? 'Complètes' : 'Incomplètes'}</span>
                  </div>
                </div>

                <button className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  Voir la fiche
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  );
}
