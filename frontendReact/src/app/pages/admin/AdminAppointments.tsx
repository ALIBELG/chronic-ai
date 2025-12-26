import { useState, useEffect } from 'react';
import { Calendar, Search, Clock, User, UserCheck, Filter, Trash2, CheckCircle, X as XCircle, Eye, X } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000/api';

interface Appointment {
    id: number;
    patient: { user: { first_name: string; last_name: string; } } | null;
    doctor: { user: { first_name: string; last_name: string; } } | null;
    appointment_date: string;
    appointment_time: string;
    appointment_type: string;
    status: string;
    notes: string;
}

export default function AdminAppointments() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

    const getAuthHeaders = () => ({
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        'Content-Type': 'application/json'
    });

    useEffect(() => {
        fetchAppointments();
    }, []);

    const fetchAppointments = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/appointments/`, {
                headers: getAuthHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setAppointments(data.results || data);
            }
        } catch (error) {
            console.error('Error fetching appointments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStatus = async (id: number, newStatus: string) => {
        try {
            const response = await fetch(`${API_BASE_URL}/appointments/${id}/`, {
                method: 'PATCH',
                headers: getAuthHeaders(),
                body: JSON.stringify({ status: newStatus })
            });
            if (response.ok) {
                fetchAppointments();
                alert(`Statut mis à jour: ${newStatus}`);
            }
        } catch (error) {
            console.error('Error updating status:', error);
        }
    };

    const handleDeleteAppointment = async (id: number) => {
        if (!confirm('Supprimer ce rendez-vous?')) return;
        try {
            const response = await fetch(`${API_BASE_URL}/appointments/${id}/`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (response.ok || response.status === 204) {
                fetchAppointments();
                alert('Rendez-vous supprimé');
            }
        } catch (error) {
            console.error('Error deleting appointment:', error);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'confirmed': return 'bg-green-100 text-green-700';
            case 'pending': return 'bg-yellow-100 text-yellow-700';
            case 'cancelled': return 'bg-red-100 text-red-700';
            case 'completed': return 'bg-blue-100 text-blue-700';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'confirmed': return 'Confirmé';
            case 'pending': return 'En attente';
            case 'cancelled': return 'Annulé';
            case 'completed': return 'Terminé';
            default: return status;
        }
    };

    const getTypeLabel = (type: string) => {
        switch (type) {
            case 'consultation': return 'Consultation';
            case 'suivi': return 'Suivi';
            case 'urgence': return 'Urgence';
            default: return type || 'Consultation';
        }
    };

    const getPatientName = (apt: Appointment) => {
        if (apt.patient?.user) {
            return `${apt.patient.user.first_name} ${apt.patient.user.last_name}`;
        }
        return 'Patient inconnu';
    };

    const getDoctorName = (apt: Appointment) => {
        if (apt.doctor?.user) {
            return `Dr. ${apt.doctor.user.first_name} ${apt.doctor.user.last_name}`;
        }
        return 'Médecin inconnu';
    };

    const filteredAppointments = appointments.filter(apt => {
        const patientName = getPatientName(apt).toLowerCase();
        const doctorName = getDoctorName(apt).toLowerCase();
        const matchesSearch = patientName.includes(searchTerm.toLowerCase()) || doctorName.includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || apt.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const stats = {
        total: appointments.length,
        pending: appointments.filter(a => a.status === 'pending').length,
        confirmed: appointments.filter(a => a.status === 'confirmed').length,
        cancelled: appointments.filter(a => a.status === 'cancelled').length
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    return (
        <div className="p-8 bg-gradient-to-br from-gray-50 to-purple-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">📅 Gestion des Rendez-vous</h1>
                    <p className="text-gray-600">{appointments.length} rendez-vous au total</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Rechercher..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 w-64"
                        />
                    </div>
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                        >
                            <option value="all">Tous les statuts</option>
                            <option value="pending">En attente</option>
                            <option value="confirmed">Confirmé</option>
                            <option value="cancelled">Annulé</option>
                            <option value="completed">Terminé</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center gap-3">
                        <Calendar className="w-10 h-10 text-purple-600" />
                        <div>
                            <p className="text-gray-500 text-sm">Total</p>
                            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center gap-3">
                        <Clock className="w-10 h-10 text-yellow-600" />
                        <div>
                            <p className="text-gray-500 text-sm">En attente</p>
                            <p className="text-2xl font-bold text-gray-800">{stats.pending}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center gap-3">
                        <CheckCircle className="w-10 h-10 text-green-600" />
                        <div>
                            <p className="text-gray-500 text-sm">Confirmés</p>
                            <p className="text-2xl font-bold text-gray-800">{stats.confirmed}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center gap-3">
                        <XCircle className="w-10 h-10 text-red-600" />
                        <div>
                            <p className="text-gray-500 text-sm">Annulés</p>
                            <p className="text-2xl font-bold text-gray-800">{stats.cancelled}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Date & Heure</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Médecin</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {filteredAppointments.map((apt) => (
                            <tr key={apt.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4 text-gray-400" />
                                        <div>
                                            <p className="font-medium text-gray-800">{new Date(apt.appointment_date).toLocaleDateString('fr-FR')}</p>
                                            <p className="text-xs text-gray-500">{apt.appointment_time}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <User className="w-4 h-4 text-blue-500" />
                                        <span className="text-gray-700">{getPatientName(apt)}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <UserCheck className="w-4 h-4 text-green-500" />
                                        <span className="text-gray-700">{getDoctorName(apt)}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                                        {getTypeLabel(apt.appointment_type)}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(apt.status)}`}>
                                        {getStatusLabel(apt.status)}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-1">
                                        {apt.status === 'pending' && (
                                            <button
                                                onClick={() => handleUpdateStatus(apt.id, 'confirmed')}
                                                className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200"
                                                title="Confirmer"
                                            >
                                                <CheckCircle className="w-4 h-4" />
                                            </button>
                                        )}
                                        {apt.status !== 'cancelled' && (
                                            <button
                                                onClick={() => handleUpdateStatus(apt.id, 'cancelled')}
                                                className="p-2 bg-yellow-100 text-yellow-600 rounded-lg hover:bg-yellow-200"
                                                title="Annuler"
                                            >
                                                <XCircle className="w-4 h-4" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => { setSelectedAppointment(apt); setShowViewModal(true); }}
                                            className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
                                            title="Voir"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteAppointment(apt.id)}
                                            className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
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
                {filteredAppointments.length === 0 && (
                    <div className="text-center py-12 text-gray-500">Aucun rendez-vous trouvé</div>
                )}
            </div>

            {/* View Modal */}
            {showViewModal && selectedAppointment && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-800">Détails du Rendez-vous</h2>
                            <button onClick={() => setShowViewModal(false)} className="text-gray-500 hover:text-gray-700">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Date</span>
                                <span className="font-medium">{new Date(selectedAppointment.appointment_date).toLocaleDateString('fr-FR')}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Heure</span>
                                <span className="font-medium">{selectedAppointment.appointment_time}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Patient</span>
                                <span className="font-medium">{getPatientName(selectedAppointment)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Médecin</span>
                                <span className="font-medium">{getDoctorName(selectedAppointment)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Type</span>
                                <span className="font-medium">{getTypeLabel(selectedAppointment.appointment_type)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Statut</span>
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(selectedAppointment.status)}`}>
                                    {getStatusLabel(selectedAppointment.status)}
                                </span>
                            </div>
                            {selectedAppointment.notes && (
                                <div className="py-2">
                                    <span className="text-gray-500 block mb-2">Notes</span>
                                    <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedAppointment.notes}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
