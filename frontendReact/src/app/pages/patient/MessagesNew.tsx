import { useState, useEffect } from 'react';
import { Search, MessageCircle, User } from 'lucide-react';
import { apiCall } from '../../../config/api';
import ChatWindow from '../../components/ChatWindow';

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

interface Room {
  id: number;
  name: string;
  patient_room: number;
  doctor_room: number;
  patient_name: string;
  doctor_name: string;
  last_message: {
    value: string;
    date: string;
    user_name: string;
  } | null;
  other_user: {
    id: number;
    name: string;
    user_type: string;
  };
}

export default function Messages() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showDoctorsList, setShowDoctorsList] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number>(0);

  useEffect(() => {
    fetchUserProfile();
    fetchRooms();
    fetchDoctors();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const profile = await apiCall('/auth/profile/');
      setCurrentUserId(profile.id);
    } catch (error) {
      console.error('Erreur lors du chargement du profil:', error);
    }
  };

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const response = await apiCall('/rooms/');
      setRooms(response);
    } catch (error) {
      console.error('Erreur lors du chargement des conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const response = await apiCall('/doctors/');
      setDoctors(response.results || response);
    } catch (error) {
      console.error('Erreur lors du chargement des docteurs:', error);
    }
  };

  const handleDoctorClick = async (doctorUserId: number) => {
    try {
      // Créer ou obtenir une salle avec ce docteur
      const room = await apiCall('/rooms/get_or_create/', {
        method: 'POST',
        body: JSON.stringify({ other_user_id: doctorUserId })
      });

      // Vérifier si la salle existe déjà dans la liste
      const existingRoom = rooms.find(r => r.id === room.id);
      if (!existingRoom) {
        setRooms([room, ...rooms]);
      }

      setSelectedRoom(room);
      setShowDoctorsList(false);
    } catch (error) {
      console.error('Erreur lors de la création de la conversation:', error);
      alert('Erreur lors de la création de la conversation');
    }
  };

  const filteredDoctors = doctors.filter(doctor => {
    const fullName = `${doctor.user.first_name} ${doctor.user.last_name}`.toLowerCase();
    const spec = doctor.specialization?.toLowerCase() || '';
    return fullName.includes(searchTerm.toLowerCase()) || spec.includes(searchTerm.toLowerCase());
  });

  const filteredRooms = rooms.filter(room => {
    return room.other_user.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-gray-50">
      {/* Liste des conversations / docteurs */}
      <div className={`w-full lg:w-96 bg-white border-r flex flex-col ${selectedRoom ? 'hidden lg:flex' : 'flex'}`}>
        {/* Header */}
        <div className="p-4 border-b bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <MessageCircle className="w-6 h-6 text-primary-600" />
              Messages
            </h2>
            <button
              onClick={() => setShowDoctorsList(!showDoctorsList)}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
            >
              {showDoctorsList ? 'Conversations' : 'Nouveau'}
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={showDoctorsList ? "Rechercher un docteur..." : "Rechercher..."}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        {/* Liste */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : showDoctorsList ? (
            // Liste des docteurs
            filteredDoctors.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Aucun docteur trouvé
              </div>
            ) : (
              filteredDoctors.map((doctor) => (
                <button
                  key={doctor.id}
                  onClick={() => handleDoctorClick(doctor.user.id)}
                  className="w-full p-4 border-b hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-6 h-6 text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">
                        Dr. {doctor.user.first_name} {doctor.user.last_name}
                      </h3>
                      <p className="text-sm text-gray-500 truncate">
                        {doctor.specialization || 'Médecin généraliste'}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )
          ) : (
            // Liste des conversations
            filteredRooms.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <MessageCircle className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p>Aucune conversation</p>
                <button
                  onClick={() => setShowDoctorsList(true)}
                  className="mt-4 text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  Commencer une conversation
                </button>
              </div>
            ) : (
              filteredRooms.map((room) => (
                <button
                  key={room.id}
                  onClick={() => setSelectedRoom(room)}
                  className={`w-full p-4 border-b hover:bg-gray-50 transition-colors text-left ${
                    selectedRoom?.id === room.id ? 'bg-primary-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-6 h-6 text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {room.other_user.name}
                      </h3>
                      {room.last_message && (
                        <>
                          <p className="text-sm text-gray-500 truncate">
                            {room.last_message.value}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(room.last_message.date).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )
          )}
        </div>
      </div>

      {/* Fenêtre de chat */}
      <div className={`flex-1 ${selectedRoom ? 'flex' : 'hidden lg:flex'}`}>
        <ChatWindow
          room={selectedRoom}
          onBack={() => setSelectedRoom(null)}
          currentUserId={currentUserId}
        />
      </div>
    </div>
  );
}
