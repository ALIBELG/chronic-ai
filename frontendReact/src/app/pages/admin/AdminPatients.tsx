import { useState, useEffect } from 'react';
import { Users, Search, Trash2, Ban, CheckCircle, Calendar, Plus, X, Edit, Eye } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000/api';

interface Patient {
    id: number;
    user: {
        id: number;
        first_name: string;
        last_name: string;
        email: string;
        date_joined?: string;
    };
    date_naissance?: string;
    genre?: string;
    taille?: number;
    poids?: number;
}

interface NewPatientForm {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    date_naissance: string;
    genre: string;
}

export default function AdminPatients() {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [newPatient, setNewPatient] = useState<NewPatientForm>({
        email: '', password: '', first_name: '', last_name: '', date_naissance: '', genre: 'homme'
    });

    const getAuthHeaders = () => ({
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        'Content-Type': 'application/json'
    });

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/patients/`, {
                headers: getAuthHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setPatients(data.results || data);
            }
        } catch (error) {
            console.error('Error fetching patients:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddPatient = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            // First register the user
            const registerRes = await fetch(`${API_BASE_URL}/auth/register/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: newPatient.email,
                    email: newPatient.email,
                    password: newPatient.password,
                    first_name: newPatient.first_name,
                    last_name: newPatient.last_name,
                    user_type: 'patient'
                })
            });

            if (registerRes.ok) {
                alert('Patient ajouté avec succès!');
                setShowAddModal(false);
                setNewPatient({ email: '', password: '', first_name: '', last_name: '', date_naissance: '', genre: 'homme' });
                fetchPatients();
            } else {
                const error = await registerRes.json();
                alert('Erreur: ' + JSON.stringify(error));
            }
        } catch (error) {
            console.error('Error adding patient:', error);
            alert('Erreur lors de l\'ajout');
        }
    };

    const handleDeletePatient = async (patientId: number) => {
        if (!confirm('Êtes-vous sûr de vouloir supprimer ce patient?')) return;

        try {
            const response = await fetch(`${API_BASE_URL}/patients/${patientId}/`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (response.ok || response.status === 204) {
                fetchPatients();
                alert('Patient supprimé');
            }
        } catch (error) {
            console.error('Error deleting patient:', error);
        }
    };

    const handleViewPatient = (patient: Patient) => {
        setSelectedPatient(patient);
        setShowViewModal(true);
    };

    const filteredPatients = patients.filter(p =>
        `${p.user.first_name} ${p.user.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">👥 Gestion des Patients</h1>
                    <p className="text-gray-600">{patients.length} patients enregistrés</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Rechercher..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 w-64"
                        />
                    </div>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        <Plus className="w-5 h-5" />
                        Ajouter Patient
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center gap-3">
                        <Users className="w-10 h-10 text-blue-600" />
                        <div>
                            <p className="text-gray-500 text-sm">Total Patients</p>
                            <p className="text-2xl font-bold text-gray-800">{patients.length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center gap-3">
                        <CheckCircle className="w-10 h-10 text-green-600" />
                        <div>
                            <p className="text-gray-500 text-sm">Hommes</p>
                            <p className="text-2xl font-bold text-gray-800">{patients.filter(p => p.genre === 'homme').length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center gap-3">
                        <Users className="w-10 h-10 text-pink-600" />
                        <div>
                            <p className="text-gray-500 text-sm">Femmes</p>
                            <p className="text-2xl font-bold text-gray-800">{patients.filter(p => p.genre === 'femme').length}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Genre</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Taille/Poids</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {filteredPatients.map((patient) => (
                            <tr key={patient.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
                                            {patient.user.first_name?.[0]}{patient.user.last_name?.[0]}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-800">{patient.user.first_name} {patient.user.last_name}</p>
                                            {patient.date_naissance && (
                                                <p className="text-xs text-gray-500">Né(e) le {new Date(patient.date_naissance).toLocaleDateString('fr-FR')}</p>
                                            )}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-gray-600 text-sm">{patient.user.email}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${patient.genre === 'homme' ? 'bg-blue-100 text-blue-700' :
                                        patient.genre === 'femme' ? 'bg-pink-100 text-pink-700' : 'bg-gray-100 text-gray-700'
                                        }`}>
                                        {patient.genre || 'Non spécifié'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-gray-600 text-sm">
                                    {patient.taille ? `${patient.taille} cm` : '-'} / {patient.poids ? `${patient.poids} kg` : '-'}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleViewPatient(patient)}
                                            className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                                            title="Voir"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDeletePatient(patient.id)}
                                            className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                                            title="Supprimer"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredPatients.length === 0 && (
                    <div className="text-center py-12 text-gray-500">Aucun patient trouvé</div>
                )}
            </div>

            {/* Add Patient Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-800">Ajouter un Patient</h2>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <form onSubmit={handleAddPatient} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
                                    <input
                                        type="text"
                                        required
                                        value={newPatient.first_name}
                                        onChange={(e) => setNewPatient({ ...newPatient, first_name: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                                    <input
                                        type="text"
                                        required
                                        value={newPatient.last_name}
                                        onChange={(e) => setNewPatient({ ...newPatient, last_name: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                <input
                                    type="email"
                                    required
                                    value={newPatient.email}
                                    onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
                                <input
                                    type="password"
                                    required
                                    value={newPatient.password}
                                    onChange={(e) => setNewPatient({ ...newPatient, password: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Genre</label>
                                <select
                                    value={newPatient.genre}
                                    onChange={(e) => setNewPatient({ ...newPatient, genre: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="homme">Homme</option>
                                    <option value="femme">Femme</option>
                                    <option value="non-specifie">Non spécifié</option>
                                </select>
                            </div>
                            <button
                                type="submit"
                                className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                Ajouter le Patient
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* View Patient Modal */}
            {showViewModal && selectedPatient && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-800">Détails du Patient</h2>
                            <button onClick={() => setShowViewModal(false)} className="text-gray-500 hover:text-gray-700">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="text-center mb-6">
                            <div className="w-20 h-20 mx-auto rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-2xl font-bold mb-4">
                                {selectedPatient.user.first_name?.[0]}{selectedPatient.user.last_name?.[0]}
                            </div>
                            <h3 className="text-xl font-semibold">{selectedPatient.user.first_name} {selectedPatient.user.last_name}</h3>
                            <p className="text-gray-500">{selectedPatient.user.email}</p>
                        </div>
                        <div className="space-y-3">
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Genre</span>
                                <span className="font-medium">{selectedPatient.genre || 'Non spécifié'}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Taille</span>
                                <span className="font-medium">{selectedPatient.taille ? `${selectedPatient.taille} cm` : '-'}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Poids</span>
                                <span className="font-medium">{selectedPatient.poids ? `${selectedPatient.poids} kg` : '-'}</span>
                            </div>
                            <div className="flex justify-between py-2">
                                <span className="text-gray-500">Date de naissance</span>
                                <span className="font-medium">{selectedPatient.date_naissance ? new Date(selectedPatient.date_naissance).toLocaleDateString('fr-FR') : '-'}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
