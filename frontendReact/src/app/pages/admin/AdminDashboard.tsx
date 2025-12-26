import { useState, useEffect } from 'react';
import { Users, UserCheck, Calendar, BarChart3, TrendingUp, Clock, Plus, Trash2, Eye, X, Search, CheckCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const API_BASE_URL = 'http://localhost:8000/api';

interface Patient {
    id: number;
    user: { id: number; first_name: string; last_name: string; email: string; };
    genre?: string;
    taille?: number;
    poids?: number;
}

interface Doctor {
    id: number;
    user: { id: number; first_name: string; last_name: string; email: string; };
    specialization: string;
}

interface Appointment {
    id: number;
    patient: { user: { first_name: string; last_name: string; } } | null;
    doctor: { user: { first_name: string; last_name: string; } } | null;
    appointment_date: string;
    appointment_time: string;
    status: string;
    appointment_type: string;
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

export default function AdminDashboard() {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'overview' | 'patients' | 'doctors' | 'appointments'>('overview');
    const [searchTerm, setSearchTerm] = useState('');

    const getAuthHeaders = () => ({
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        'Content-Type': 'application/json'
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [patientsRes, doctorsRes, aptsRes] = await Promise.all([
                fetch(`${API_BASE_URL}/patients/`, { headers: getAuthHeaders() }),
                fetch(`${API_BASE_URL}/doctors/`, { headers: getAuthHeaders() }),
                fetch(`${API_BASE_URL}/appointments/`, { headers: getAuthHeaders() })
            ]);

            if (patientsRes.ok) {
                const data = await patientsRes.json();
                setPatients(data.results || data);
            }
            if (doctorsRes.ok) {
                const data = await doctorsRes.json();
                setDoctors(data.results || data);
            }
            if (aptsRes.ok) {
                const data = await aptsRes.json();
                setAppointments(data.results || data);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePatient = async (id: number) => {
        if (!confirm('Supprimer ce patient?')) return;
        try {
            await fetch(`${API_BASE_URL}/patients/${id}/`, { method: 'DELETE', headers: getAuthHeaders() });
            fetchData();
        } catch (e) { console.error(e); }
    };

    const handleDeleteDoctor = async (id: number) => {
        if (!confirm('Supprimer ce médecin?')) return;
        try {
            await fetch(`${API_BASE_URL}/doctors/${id}/`, { method: 'DELETE', headers: getAuthHeaders() });
            fetchData();
        } catch (e) { console.error(e); }
    };

    const handleDeleteAppointment = async (id: number) => {
        if (!confirm('Supprimer ce rendez-vous?')) return;
        try {
            await fetch(`${API_BASE_URL}/appointments/${id}/`, { method: 'DELETE', headers: getAuthHeaders() });
            fetchData();
        } catch (e) { console.error(e); }
    };

    const handleUpdateAppointmentStatus = async (id: number, status: string) => {
        try {
            await fetch(`${API_BASE_URL}/appointments/${id}/`, {
                method: 'PATCH',
                headers: getAuthHeaders(),
                body: JSON.stringify({ status })
            });
            fetchData();
        } catch (e) { console.error(e); }
    };

    // Stats
    const today = new Date();
    const stats = {
        total_patients: patients.length,
        total_doctors: doctors.length,
        total_appointments: appointments.length,
        appointments_today: appointments.filter(a => new Date(a.appointment_date).toDateString() === today.toDateString()).length,
        pending: appointments.filter(a => a.status === 'pending').length,
        confirmed: appointments.filter(a => a.status === 'confirmed').length
    };

    // Trend data
    const appointmentsTrend = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const count = appointments.filter(a => new Date(a.appointment_date).toDateString() === date.toDateString()).length;
        appointmentsTrend.push({ date: date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }), count });
    }

    const pieData = [
        { name: 'Patients', value: patients.length },
        { name: 'Médecins', value: doctors.length }
    ];

    const getPatientName = (apt: Appointment) => apt.patient?.user ? `${apt.patient.user.first_name} ${apt.patient.user.last_name}` : 'N/A';
    const getDoctorName = (apt: Appointment) => apt.doctor?.user ? `Dr. ${apt.doctor.user.first_name} ${apt.doctor.user.last_name}` : 'N/A';

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'confirmed': return 'bg-green-100 text-green-700';
            case 'pending': return 'bg-yellow-100 text-yellow-700';
            case 'cancelled': return 'bg-red-100 text-red-700';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'confirmed': return 'Confirmé';
            case 'pending': return 'En attente';
            case 'cancelled': return 'Annulé';
            default: return status;
        }
    };

    // Filtering
    const filteredPatients = patients.filter(p =>
        `${p.user.first_name} ${p.user.last_name} ${p.user.email}`.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const filteredDoctors = doctors.filter(d =>
        `${d.user.first_name} ${d.user.last_name} ${d.specialization}`.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const filteredAppointments = appointments.filter(a =>
        `${getPatientName(a)} ${getDoctorName(a)}`.toLowerCase().includes(searchTerm.toLowerCase())
    );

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
            <div className="mb-6">
                <h1 className="text-4xl font-bold text-gray-800 mb-2">🛡️ Tableau de Bord Administrateur</h1>
                <p className="text-gray-600">Gérez les patients, médecins et rendez-vous</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-5 rounded-xl text-white shadow-lg cursor-pointer hover:shadow-xl transition-all" onClick={() => setActiveTab('patients')}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-blue-100 text-sm">Patients</p>
                            <p className="text-3xl font-bold">{stats.total_patients}</p>
                        </div>
                        <Users className="w-12 h-12 text-blue-200" />
                    </div>
                </div>
                <div className="bg-gradient-to-br from-green-500 to-green-600 p-5 rounded-xl text-white shadow-lg cursor-pointer hover:shadow-xl transition-all" onClick={() => setActiveTab('doctors')}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-green-100 text-sm">Médecins</p>
                            <p className="text-3xl font-bold">{stats.total_doctors}</p>
                        </div>
                        <UserCheck className="w-12 h-12 text-green-200" />
                    </div>
                </div>
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-5 rounded-xl text-white shadow-lg cursor-pointer hover:shadow-xl transition-all" onClick={() => setActiveTab('appointments')}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-purple-100 text-sm">Rendez-vous</p>
                            <p className="text-3xl font-bold">{stats.total_appointments}</p>
                        </div>
                        <Calendar className="w-12 h-12 text-purple-200" />
                    </div>
                </div>
                <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-5 rounded-xl text-white shadow-lg">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-orange-100 text-sm">En attente</p>
                            <p className="text-3xl font-bold">{stats.pending}</p>
                        </div>
                        <Clock className="w-12 h-12 text-orange-200" />
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
                {['overview', 'patients', 'doctors', 'appointments'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`px-4 py-2 rounded-lg font-medium transition-all ${activeTab === tab
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'bg-white text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        {tab === 'overview' ? '📊 Vue Générale' :
                            tab === 'patients' ? '👥 Patients' :
                                tab === 'doctors' ? '👨‍⚕️ Médecins' : '📅 Rendez-vous'}
                    </button>
                ))}
            </div>

            {/* Search */}
            {activeTab !== 'overview' && (
                <div className="mb-4">
                    <div className="relative max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Rechercher..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                        />
                    </div>
                </div>
            )}

            {/* Overview Tab */}
            {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-xl shadow-md">
                        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-purple-600" />
                            Rendez-vous (7 jours)
                        </h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <LineChart data={appointmentsTrend}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="date" />
                                <YAxis />
                                <Tooltip />
                                <Line type="monotone" dataKey="count" stroke="#8B5CF6" strokeWidth={3} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="bg-white p-6 rounded-xl shadow-md">
                        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <BarChart3 className="w-5 h-5 text-purple-600" />
                            Utilisateurs
                        </h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Patients Tab */}
            {activeTab === 'patients' && (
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
                            {filteredPatients.map(p => (
                                <tr key={p.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
                                                {p.user.first_name?.[0]}{p.user.last_name?.[0]}
                                            </div>
                                            <span className="font-medium">{p.user.first_name} {p.user.last_name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">{p.user.email}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded text-xs ${p.genre === 'homme' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                                            {p.genre || 'N/A'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">{p.taille || '-'} cm / {p.poids || '-'} kg</td>
                                    <td className="px-6 py-4">
                                        <button onClick={() => handleDeletePatient(p.id)} className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredPatients.length === 0 && <div className="text-center py-8 text-gray-500">Aucun patient</div>}
                </div>
            )}

            {/* Doctors Tab */}
            {activeTab === 'doctors' && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Médecin</th>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Spécialisation</th>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredDoctors.map(d => (
                                <tr key={d.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-semibold">
                                                {d.user.first_name?.[0]}{d.user.last_name?.[0]}
                                            </div>
                                            <span className="font-medium">Dr. {d.user.first_name} {d.user.last_name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">{d.user.email}</td>
                                    <td className="px-6 py-4">
                                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs">{d.specialization || 'Généraliste'}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <button onClick={() => handleDeleteDoctor(d.id)} className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredDoctors.length === 0 && <div className="text-center py-8 text-gray-500">Aucun médecin</div>}
                </div>
            )}

            {/* Appointments Tab */}
            {activeTab === 'appointments' && (
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Médecin</th>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredAppointments.map(apt => (
                                <tr key={apt.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4">
                                        <div>
                                            <p className="font-medium">{new Date(apt.appointment_date).toLocaleDateString('fr-FR')}</p>
                                            <p className="text-xs text-gray-500">{apt.appointment_time}</p>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">{getPatientName(apt)}</td>
                                    <td className="px-6 py-4">{getDoctorName(apt)}</td>
                                    <td className="px-6 py-4">
                                        <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs">{apt.appointment_type || 'Consultation'}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(apt.status)}`}>
                                            {getStatusLabel(apt.status)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex gap-1">
                                            {apt.status === 'pending' && (
                                                <button onClick={() => handleUpdateAppointmentStatus(apt.id, 'confirmed')} className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200" title="Confirmer">
                                                    <CheckCircle className="w-4 h-4" />
                                                </button>
                                            )}
                                            {apt.status !== 'cancelled' && (
                                                <button onClick={() => handleUpdateAppointmentStatus(apt.id, 'cancelled')} className="p-2 bg-yellow-100 text-yellow-600 rounded-lg hover:bg-yellow-200" title="Annuler">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            )}
                                            <button onClick={() => handleDeleteAppointment(apt.id)} className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200" title="Supprimer">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredAppointments.length === 0 && <div className="text-center py-8 text-gray-500">Aucun rendez-vous</div>}
                </div>
            )}
        </div>
    );
}
