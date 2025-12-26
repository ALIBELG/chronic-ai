import { useState, useEffect } from 'react';
import { Search, MessageCircle, User } from 'lucide-react';
import { apiCall } from '../../../config/api';
import ChatWindow from '../../components/ChatWindow';

interface Patient {
  id: number;
  user: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
  };
  date_naissance: string;
  genre: string;
  taille: number;
  poids: number;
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

export default function DoctorMessagesNew() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showPatientsList, setShowPatientsList] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number>(0);

  useEffect(() => {
    fetchUserProfile();
    fetchRooms();
    fetchPatients();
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

  const fetchPatients = async () => {
    try {
      const response = await apiCall('/doctor/patients/');
      setPatients(response);
    } catch (error) {
      console.error('Erreur lors du chargement des patients:', error);
    }
  };

  const handlePatientClick = async (patientUserId: number) => {
    try {
      // Créer ou obtenir une salle avec ce patient
      const room = await apiCall('/rooms/get_or_create/', {
        method: 'POST',
        body: JSON.stringify({ other_user_id: patientUserId })
      });

      // Vérifier si la salle existe déjà dans la liste
      const existingRoom = rooms.find(r => r.id === room.id);
      if (!existingRoom) {
        setRooms([room, ...rooms]);
      }

      setSelectedRoom(room);
      setShowPatientsList(false);
    } catch (error) {
      console.error('Erreur lors de la création de la conversation:', error);
      alert('Erreur lors de la création de la conversation');
    }
  };

  const filteredPatients = patients.filter(patient => {
    const fullName = `${patient.user.first_name} ${patient.user.last_name}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase());
  });

  const filteredRooms = rooms.filter(room => {
    return room.other_user.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const calculateAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-gray-50">
      {/* Liste des conversations / patients */}
      <div className={`w-full lg:w-96 bg-white border-r flex flex-col ${selectedRoom ? 'hidden lg:flex' : 'flex'}`}>
        {/* Header */}
        <div className="p-4 border-b bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <MessageCircle className="w-6 h-6 text-primary-600" />
              Messages Patients
            </h2>
            <button
              onClick={() => setShowPatientsList(!showPatientsList)}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
            >
              {showPatientsList ? 'Conversations' : 'Nouveau'}
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={showPatientsList ? "Rechercher un patient..." : "Rechercher..."}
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
          ) : showPatientsList ? (
            // Liste des patients
            filteredPatients.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Aucun patient trouvé
              </div>
            ) : (
              filteredPatients.map((patient) => (
                <button
                  key={patient.id}
                  onClick={() => handlePatientClick(patient.user.id)}
                  className="w-full p-4 border-b hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-6 h-6 text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {patient.user.first_name} {patient.user.last_name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {calculateAge(patient.date_naissance)} ans • {patient.genre}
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
                  onClick={() => setShowPatientsList(true)}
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
