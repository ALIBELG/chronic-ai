import { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, Search, User } from 'lucide-react';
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
  patient_name?: string;
}

interface Patient {
  id: number;
  user: {
    id: number;
    first_name: string;
    last_name: string;
  };
}

export default function DoctorMessagesSimple() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [patients, setPatients] = useState<Patient[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchUserProfile();
    fetchPatients();
  }, []);

  useEffect(() => {
    if (patients.length > 0) {
      fetchRooms();
    }
  }, [patients]);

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
      const data = await apiCall('/user/profile/');
      setCurrentUserId(data.id);
    } catch (error) {
      console.error('Erreur lors de la récupération du profil:', error);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/doctor/patients/', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setPatients(data.results || data);
      }
    } catch (error) {
      console.error('Erreur lors de la récupération des patients:', error);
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
        // Enrichir les rooms avec les noms des patients
        const enrichedRooms = data.map((room: Room) => {
          const patient = patients.find(p => p.user.id === room.patient_room);
          return {
            ...room,
            patient_name: patient ? `${patient.user.first_name} ${patient.user.last_name}` : room.name
          };
        });
        setRooms(enrichedRooms);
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
      // Utiliser l'endpoint Django existant: /getMessages/<room>/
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

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedRoom) return;

    setSending(true);
    try {
      // Utiliser l'endpoint Django existant: /chat_patient/send/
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Aujourd'hui";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Hier';
    } else {
      return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }
  };

  // Filtrer les conversations par recherche
  const filteredRooms = rooms.filter(room => 
    room.patient_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    room.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl text-gray-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Liste des conversations */}
      <div className={`${selectedRoom ? 'hidden lg:flex' : 'flex'} flex-col w-full lg:w-1/3 bg-white border-r`}>
        <div className="p-4 border-b">
          <h2 className="text-xl font-bold text-gray-800 mb-3">Messages Patients</h2>
          {/* Barre de recherche */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Rechercher un patient..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredRooms.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              {searchQuery ? <p>Aucun patient trouvé</p> : <p>Aucune conversation</p>}
            </div>
          ) : (
            filteredRooms.map((room) => (
              <div
                key={room.id}
                onClick={() => setSelectedRoom(room)}
                className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                  selectedRoom?.id === room.id ? 'bg-blue-50' : ''
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-md">
                    <User size={24} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">{room.patient_name || room.name}</h3>
                    <p className="text-xs text-gray-500">Patient</p>
                  </div>
                </div>
              </div>
            ))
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
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-400">
                  <p>Aucun message. Commencez la conversation !</p>
                </div>
              ) : (
                <>
                  {messages.map((message) => {
                    const isCurrentUser = message.user === currentUserId;
                    return (
                      <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg shadow-sm ${
                            isCurrentUser ? 'bg-blue-500 text-white' : 'bg-white text-gray-800 border border-gray-200'
                          }`}
                        >
                          <p className="break-words">{message.value}</p>
                          <p className={`text-xs mt-1 ${isCurrentUser ? 'text-blue-100' : 'text-gray-500'}`}>
                            {formatTime(message.date)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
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
              <p className="text-xl">Sélectionnez une conversation</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
