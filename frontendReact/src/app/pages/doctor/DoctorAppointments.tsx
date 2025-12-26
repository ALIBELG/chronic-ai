import { useState, useEffect } from 'react';
import { Calendar, Clock, User, X, Check, AlertCircle, Plus } from 'lucide-react';
import { apiCall } from '../../../config/api';
import NewAppointmentModal from './NewAppointmentModal';

interface Appointment {
    id: number;
    patient: {
        id: number;
        user: {
            first_name: string;
            last_name: string;
            username: string;
        };
    };
    patient_name?: string;
    appointment_date: string;
    appointment_time: string;
    appointment_type: 'consultation' | 'suivi' | 'urgence';
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
    notes?: string;
}

export default function DoctorAppointments() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed'>('all');
    const [showNewModal, setShowNewModal] = useState(false);

    useEffect(() => {
        fetchAppointments();
    }, []);

    const fetchAppointments = async () => {
        try {
            const response = await apiCall('/doctor/appointments/');
            if (response.ok) {
                const data = await response.json();
                console.log('Appointments data:', data);
                // Transform data to include patient_name
                const transformedData = (Array.isArray(data) ? data : data.results || []).map((apt: any) => ({
                    ...apt,
                    patient_name: apt.patient_name ||
                        (apt.patient?.user?.first_name && apt.patient?.user?.last_name
                            ? `${apt.patient.user.first_name} ${apt.patient.user.last_name}`
                            : apt.patient?.user?.first_name || apt.patient?.user?.username || 'Patient')
                }));
                setAppointments(transformedData);
            }
        } catch (error) {
            console.error('Error fetching appointments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleComplete = async (id: number) => {
        console.log('handleComplete called with id:', id);

        // Optimistic update - update UI immediately
        console.log('Updating appointments state...');
        setAppointments(prev => {
            const updated = prev.map(apt =>
                apt.id === id ? { ...apt, status: 'completed' as const } : apt
            );
            console.log('Updated appointments:', updated);
            return updated;
        });

        try {
            console.log('Sending PATCH request...');
            const response = await apiCall(`/appointments/${id}/`, {
                method: 'PATCH',
                body: JSON.stringify({ status: 'completed' })
            });
            console.log('Response status:', response.status);
            if (!response.ok) {
                // Revert on error
                fetchAppointments();
                const errorData = await response.json().catch(() => ({}));
                console.error('Error response:', errorData);
                alert('Erreur: ' + (errorData.detail || errorData.error || 'Impossible de terminer le rendez-vous'));
            }
        } catch (error) {
            console.error('Error completing appointment:', error);
            // Revert on error
            fetchAppointments();
        }
    };

    const handleRefuse = async (id: number) => {
        if (confirm('Êtes-vous sûr de vouloir refuser ce rendez-vous?')) {
            try {
                const response = await apiCall(`/appointments/${id}/`, {
                    method: 'PATCH',
                    body: JSON.stringify({ status: 'cancelled' })
                });
                if (response.ok) {
                    fetchAppointments();
                }
            } catch (error) {
                console.error('Error refusing appointment:', error);
            }
        }
    };

    const handleConfirm = async (id: number) => {
        try {
            const response = await apiCall(`/appointments/${id}/`, {
                method: 'PATCH',
                body: JSON.stringify({ status: 'confirmed' })
            });
            if (response.ok) {
                fetchAppointments();
            }
        } catch (error) {
            console.error('Error confirming appointment:', error);
        }
    };

    const filteredAppointments = appointments.filter(apt => {
        // "Tous" exclut les terminés - ils sont isolés dans leur propre onglet
        if (filter === 'all') return apt.status !== 'completed';
        return apt.status === filter;
    });

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'confirmed':
                return 'bg-green-100 text-green-800';
            case 'pending':
                return 'bg-yellow-100 text-yellow-800';
            case 'cancelled':
                return 'bg-red-100 text-red-800';
            case 'completed':
                return 'bg-blue-100 text-blue-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'confirmed': return 'En cours';
            case 'pending': return 'En attente';
            case 'cancelled': return 'Refusé';
            case 'completed': return 'Terminé';
            default: return status;
        }
    };

    const getTypeLabel = (type: string) => {
        switch (type) {
            case 'consultation': return 'Consultation';
            case 'suivi': return 'Suivi';
            case 'urgence': return 'Urgence';
            default: return type;
        }
    };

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
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">Rendez-vous</h1>
                    <p className="text-gray-600">Gérez vos rendez-vous avec les patients</p>
                </div>
                <button
                    onClick={() => setShowNewModal(true)}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg"
                >
                    <Plus className="w-5 h-5" />
                    Nouveau Rendez-vous
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-600 text-sm">Total</p>
                            <p className="text-3xl font-bold text-gray-800">{appointments.length}</p>
                        </div>
                        <Calendar className="w-12 h-12 text-blue-600" />
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-600 text-sm">En attente</p>
                            <p className="text-3xl font-bold text-yellow-600">
                                {appointments.filter(a => a.status === 'pending').length}
                            </p>
                        </div>
                        <Clock className="w-12 h-12 text-yellow-600" />
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-600 text-sm">Confirmés</p>
                            <p className="text-3xl font-bold text-green-600">
                                {appointments.filter(a => a.status === 'confirmed').length}
                            </p>
                        </div>
                        <Check className="w-12 h-12 text-green-600" />
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-600 text-sm">Terminés</p>
                            <p className="text-3xl font-bold text-blue-600">
                                {appointments.filter(a => a.status === 'completed').length}
                            </p>
                        </div>
                        <Check className="w-12 h-12 text-blue-600" />
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="bg-white rounded-xl shadow-md mb-6">
                <div className="flex border-b">
                    {(['all', 'pending', 'confirmed', 'completed'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setFilter(tab)}
                            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${filter === tab
                                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {tab === 'all' ? 'Tous' : getStatusLabel(tab)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Appointments List */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
                {filteredAppointments.length === 0 ? (
                    <div className="text-center py-12">
                        <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">Aucun rendez-vous trouvé</p>
                    </div>
                ) : (
                    <div className="divide-y">
                        {filteredAppointments.map((apt) => (
                            <div key={apt.id} className="p-6 hover:bg-gray-50 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                                            {(apt.patient_name || 'P').split(' ').map(n => n[0] || '').join('').toUpperCase() || 'P'}
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-800">{apt.patient_name || 'Patient'}</h3>
                                            <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-4 h-4" />
                                                    {new Date(apt.appointment_date).toLocaleDateString('fr-FR')}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-4 h-4" />
                                                    {apt.appointment_time}
                                                </span>
                                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                                                    {getTypeLabel(apt.appointment_type)}
                                                </span>
                                            </div>
                                            {apt.notes && (
                                                <p className="text-sm text-gray-500 mt-2">Note: {apt.notes}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(apt.status)}`}>
                                            {getStatusLabel(apt.status)}
                                        </span>

                                        {apt.status === 'pending' && (
                                            <>
                                                <button
                                                    onClick={() => handleConfirm(apt.id)}
                                                    className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200 transition-colors"
                                                    title="Accepter"
                                                >
                                                    <Check className="w-5 h-5" />
                                                </button>
                                                <button
                                                    onClick={() => handleRefuse(apt.id)}
                                                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                                                    title="Refuser"
                                                >
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </>
                                        )}

                                        {apt.status === 'confirmed' && (
                                            <button
                                                onClick={() => {
                                                    console.log('Terminé button clicked! ID:', apt.id, 'Status:', apt.status);
                                                    handleComplete(apt.id);
                                                }}
                                                className="flex items-center gap-2 px-4 py-2 border border-blue-300 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                                            >
                                                <Check className="w-4 h-4" />
                                                Terminé
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* New Appointment Modal */}
            <NewAppointmentModal
                isOpen={showNewModal}
                onClose={() => setShowNewModal(false)}
                onSuccess={() => {
                    fetchAppointments();
                    setShowNewModal(false);
                }}
            />
        </div>
    );
}
