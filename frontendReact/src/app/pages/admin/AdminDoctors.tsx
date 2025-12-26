import { useState, useEffect } from 'react';
import { UserCheck, Search, Trash2, Plus, X, Eye } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000/api';

interface Doctor {
    id: number;
    user: {
        id: number;
        first_name: string;
        last_name: string;
        email: string;
    };
    specialization: string;
    license_number: string;
}

interface NewDoctorForm {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    specialization: string;
    license_number: string;
}

export default function AdminDoctors() {
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
    const [newDoctor, setNewDoctor] = useState<NewDoctorForm>({
        email: '', password: '', first_name: '', last_name: '', specialization: '', license_number: ''
    });

    const getAuthHeaders = () => ({
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        'Content-Type': 'application/json'
    });

    useEffect(() => {
        fetchDoctors();
    }, []);

    const fetchDoctors = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/doctors/`, {
                headers: getAuthHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setDoctors(data.results || data);
            }
        } catch (error) {
            console.error('Error fetching doctors:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddDoctor = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const registerRes = await fetch(`${API_BASE_URL}/auth/register/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: newDoctor.email,
                    email: newDoctor.email,
                    password: newDoctor.password,
                    first_name: newDoctor.first_name,
                    last_name: newDoctor.last_name,
                    user_type: 'doctor',
                    specialization: newDoctor.specialization,
                    license_number: newDoctor.license_number
                })
            });

            if (registerRes.ok) {
                alert('Médecin ajouté avec succès!');
                setShowAddModal(false);
                setNewDoctor({ email: '', password: '', first_name: '', last_name: '', specialization: '', license_number: '' });
                fetchDoctors();
            } else {
                const error = await registerRes.json();
                alert('Erreur: ' + JSON.stringify(error));
            }
        } catch (error) {
            console.error('Error adding doctor:', error);
            alert('Erreur lors de l\'ajout');
        }
    };

    const handleDeleteDoctor = async (doctorId: number) => {
        if (!confirm('Êtes-vous sûr de vouloir supprimer ce médecin?')) return;

        try {
            const response = await fetch(`${API_BASE_URL}/doctors/${doctorId}/`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (response.ok || response.status === 204) {
                fetchDoctors();
                alert('Médecin supprimé');
            }
        } catch (error) {
            console.error('Error deleting doctor:', error);
        }
    };

    const handleViewDoctor = (doctor: Doctor) => {
        setSelectedDoctor(doctor);
        setShowViewModal(true);
    };

    const filteredDoctors = doctors.filter(d =>
        `${d.user.first_name} ${d.user.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.specialization?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const specializations = ['Généraliste', 'Diabétologue', 'Endocrinologue', 'Cardiologue', 'Nutritionniste'];

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
            </div>
        );
    }

    return (
        <div className="p-8 bg-gradient-to-br from-gray-50 to-green-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">👨‍⚕️ Gestion des Médecins</h1>
                    <p className="text-gray-600">{doctors.length} médecins enregistrés</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Rechercher..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 w-64"
                        />
                    </div>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                        <Plus className="w-5 h-5" />
                        Ajouter Médecin
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center gap-3">
                        <UserCheck className="w-10 h-10 text-green-600" />
                        <div>
                            <p className="text-gray-500 text-sm">Total Médecins</p>
                            <p className="text-2xl font-bold text-gray-800">{doctors.length}</p>
                        </div>
                    </div>
                </div>
                {specializations.slice(0, 3).map(spec => (
                    <div key={spec} className="bg-white p-6 rounded-xl shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold">
                                {doctors.filter(d => d.specialization === spec).length}
                            </div>
                            <div>
                                <p className="text-gray-500 text-sm">{spec}</p>
                                <p className="text-sm font-medium text-gray-700">spécialistes</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Médecin</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Spécialisation</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">N° Licence</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {filteredDoctors.map((doctor) => (
                            <tr key={doctor.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-semibold">
                                            {doctor.user.first_name?.[0]}{doctor.user.last_name?.[0]}
                                        </div>
                                        <p className="font-medium text-gray-800">Dr. {doctor.user.first_name} {doctor.user.last_name}</p>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-gray-600 text-sm">{doctor.user.email}</td>
                                <td className="px-6 py-4">
                                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                                        {doctor.specialization || 'Généraliste'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-gray-600 text-sm">{doctor.license_number || '-'}</td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleViewDoctor(doctor)}
                                            className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200 transition-colors"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteDoctor(doctor.id)}
                                            className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredDoctors.length === 0 && (
                    <div className="text-center py-12 text-gray-500">Aucun médecin trouvé</div>
                )}
            </div>

            {/* Add Doctor Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-800">Ajouter un Médecin</h2>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <form onSubmit={handleAddDoctor} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
                                    <input type="text" required value={newDoctor.first_name}
                                        onChange={(e) => setNewDoctor({ ...newDoctor, first_name: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                                    <input type="text" required value={newDoctor.last_name}
                                        onChange={(e) => setNewDoctor({ ...newDoctor, last_name: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                <input type="email" required value={newDoctor.email}
                                    onChange={(e) => setNewDoctor({ ...newDoctor, email: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
                                <input type="password" required value={newDoctor.password}
                                    onChange={(e) => setNewDoctor({ ...newDoctor, password: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Spécialisation</label>
                                <select value={newDoctor.specialization}
                                    onChange={(e) => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500">
                                    <option value="">Sélectionner...</option>
                                    {specializations.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">N° Licence</label>
                                <input type="text" value={newDoctor.license_number}
                                    onChange={(e) => setNewDoctor({ ...newDoctor, license_number: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
                            </div>
                            <button type="submit" className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700">
                                Ajouter le Médecin
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* View Doctor Modal */}
            {showViewModal && selectedDoctor && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-800">Détails du Médecin</h2>
                            <button onClick={() => setShowViewModal(false)} className="text-gray-500 hover:text-gray-700">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="text-center mb-6">
                            <div className="w-20 h-20 mx-auto rounded-full bg-green-100 flex items-center justify-center text-green-600 text-2xl font-bold mb-4">
                                {selectedDoctor.user.first_name?.[0]}{selectedDoctor.user.last_name?.[0]}
                            </div>
                            <h3 className="text-xl font-semibold">Dr. {selectedDoctor.user.first_name} {selectedDoctor.user.last_name}</h3>
                            <p className="text-gray-500">{selectedDoctor.user.email}</p>
                        </div>
                        <div className="space-y-3">
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Spécialisation</span>
                                <span className="font-medium">{selectedDoctor.specialization || 'Généraliste'}</span>
                            </div>
                            <div className="flex justify-between py-2">
                                <span className="text-gray-500">N° Licence</span>
                                <span className="font-medium">{selectedDoctor.license_number || '-'}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
