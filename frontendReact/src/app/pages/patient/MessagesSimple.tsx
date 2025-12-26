import { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, Plus, Search, User } from 'lucide-react';
import { apiCall } from '../../../config/api';

interface Message {
  id: number;
  user: number;
  room: number;
  value: string;
  date: string;
}

interface Room {
  id: number;
  name: string;
  patient_room: number;
  doctor_room: number;
}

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

export default function MessagesSimple() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number>(0);
  const [showDoctorsList, setShowDoctorsList] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchUserProfile();
    fetchRooms();
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (selectedRoom) {
      fetchMessages(selectedRoom.name);
      const interval = setInterval(() => {
        fetchMessages(selectedRoom.name);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedRoom]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchUserProfile = async () => {
    try {
      const response = await apiCall('/user/profile/');
      const data = await response.json();
      setCurrentUserId(data.id);
    } catch (error) {
      console.error('Erreur lors de la récupération du profil:', error);
    }
  };

  const fetchDoctors = async () => {
    try {
      const response = await apiCall('/doctors/');
      const data = await response.json();
      setDoctors(data.results || data);
    } catch (error) {
      console.error('Erreur lors de la récupération des docteurs:', error);
    }
  };

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:8000/api/user-rooms/', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setRooms(data);
      } else {
        console.error('Erreur HTTP:', response.status);
      }
    } catch (error) {
      console.error('Erreur lors de la récupération des salles:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (roomName: string) => {
    try {
      const response = await fetch(`http://localhost:8000/getMessages/${roomName}/`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        },
      });
      const data = await response.json();
      setMessages(data.message || []);
    } catch (error) {
      console.error('Erreur lors de la récupération des messages:', error);
    }
  };

  const createOrGetRoom = async (doctorUserId: number, doctorName: string) => {
    console.log('[CREATE_ROOM] Starting...', { doctorUserId, doctorName, currentUserId });
    
    try {
      // Vérifier si une room existe déjà avec ce docteur
      const existingRoom = rooms.find(room => room.doctor_room === doctorUserId);
      
      if (existingRoom) {
        console.log('[CREATE_ROOM] Existing room found:', existingRoom);
        setSelectedRoom(existingRoom);
        setShowDoctorsList(false);
        return;
      }

      // Créer une nouvelle room
      const roomName = `Dr. ${doctorName}`;
      const token = localStorage.getItem('access_token');
      
      console.log('[CREATE_ROOM] Creating new room...', { roomName, doctor_id: doctorUserId, hasToken: !!token });
      
      const response = await fetch('http://localhost:8000/api/create-room/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: roomName,
          doctor_id: doctorUserId
        }),
      });

      console.log('[CREATE_ROOM] Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Erreur serveur' }));
        console.error('[CREATE_ROOM] Erreur serveur:', errorData);
        alert(`Erreur ${response.status}: ${errorData.error || 'Impossible de créer la conversation'}`);
        return;
      }

      const newRoom = await response.json();
      console.log('[CREATE_ROOM] New room created:', newRoom);
      
      setRooms([...rooms, newRoom]);
      setSelectedRoom(newRoom);
      setShowDoctorsList(false);
      
      // Charger les messages de la nouvelle room
      await fetchMessages(newRoom.name);
    } catch (error) {
      console.error('[CREATE_ROOM] Exception:', error);
      alert('Erreur de connexion. Vérifiez que le serveur est démarré.');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedRoom) return;

    setSending(true);
    try {
      const formData = new FormData();
      formData.append('message', newMessage.trim());
      formData.append('room_id', selectedRoom.id.toString());

      const response = await fetch('http://localhost:8000/chat_patient/send/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          'X-CSRFToken': getCookie('csrftoken') || '',
        },
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        if (data.status === 'success') {
          setNewMessage('');
          await fetchMessages(selectedRoom.name);
        }
      }
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
    } finally {
      setSending(false);
    }
  };

  const getCookie = (name: string) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop()?.split(';').shift();
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const filteredDoctors = doctors.filter(doctor =>
    `${doctor.user.first_name} ${doctor.user.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctor.specialization.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredRooms = rooms.filter(room =>
    room.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Liste des conversations / docteurs */}
      <div className={`${selectedRoom ? 'hidden lg:flex' : 'flex'} flex-col w-full lg:w-1/3 bg-white border-r`}>
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold text-gray-800">Messages</h2>
            <button
              onClick={() => setShowDoctorsList(!showDoctorsList)}
              className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              title={showDoctorsList ? "Voir mes conversations" : "Nouveau message"}
            >
              {showDoctorsList ? <ArrowLeft className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            </button>
          </div>
          
          {/* Barre de recherche */}
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={showDoctorsList ? "Rechercher un docteur..." : "Rechercher une conversation..."}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {showDoctorsList ? (
            // Liste des docteurs
            filteredDoctors.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <p>Aucun docteur trouvé</p>
              </div>
            ) : (
              filteredDoctors.map((doctor) => (
                <div
                  key={doctor.id}
                  onClick={() => createOrGetRoom(doctor.user.id, `${doctor.user.first_name} ${doctor.user.last_name}`)}
                  className="p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                      {doctor.user.first_name.charAt(0)}{doctor.user.last_name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">
                        Dr. {doctor.user.first_name} {doctor.user.last_name}
                      </h3>
                      <p className="text-sm text-gray-500">{doctor.specialization}</p>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : (
            // Liste des conversations existantes
            filteredRooms.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <User className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="mb-2">Aucune conversation</p>
                <button
                  onClick={() => setShowDoctorsList(true)}
                  className="text-blue-500 hover:text-blue-600"
                >
                  Commencer une discussion avec un docteur
                </button>
              </div>
            ) : (
              filteredRooms.map((room) => (
                <div
                  key={room.id}
                  onClick={() => {
                    setSelectedRoom(room);
                    setShowDoctorsList(false);
                  }}
                  className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedRoom?.id === room.id ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                      {room.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">{room.name}</h3>
                    </div>
                  </div>
                </div>
              ))
            )
          )}
        </div>
      </div>

      {/* Zone de chat */}
      <div className={`${selectedRoom ? 'flex' : 'hidden lg:flex'} flex-col flex-1 bg-white`}>
        {selectedRoom ? (
          <>
            {/* Header */}
            <div className="p-4 border-b flex items-center space-x-3 bg-white">
              <button
                onClick={() => setSelectedRoom(null)}
                className="lg:hidden p-2 hover:bg-gray-100 rounded-full"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                {selectedRoom.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">{selectedRoom.name}</h3>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-400">
                  <div className="text-center">
                    <Send className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Aucun message. Commencez la conversation !</p>
                  </div>
                </div>
              ) : (
                messages.map((message) => {
                  const isCurrentUser = message.user === currentUserId;
                  return (
                    <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          isCurrentUser ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'
                        }`}
                      >
                        <p className="break-words">{message.value}</p>
                        <p className={`text-xs mt-1 ${isCurrentUser ? 'text-blue-100' : 'text-gray-500'}`}>
                          {formatTime(message.date)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSendMessage} className="p-4 border-t bg-white">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Écrire un message..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <Send className="w-24 h-24 mx-auto mb-4 text-gray-300" />
              <p className="text-xl mb-2">Sélectionnez une conversation</p>
              <p className="text-sm text-gray-400">ou créez-en une nouvelle</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
