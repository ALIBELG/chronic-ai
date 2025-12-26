import { Send, MessageCircle, CheckCheck, Check } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { apiCall, API_BASE_URL } from '../../../config/api';

interface Doctor {
  id: number; // User ID
  first_name: string;
  last_name: string;
  specialization: string;
}

interface Message {
  id: number;
  content: string;
  sender_id: number; // ID of the sender User
  sender_name: string;
  is_mine: boolean; // boolean calculated by backend
  is_read: boolean; // Whether the other person has read this message
  timestamp: string;
}

interface Room {
  id: number;
  name: string;
  doctor_id: number;
  patient_id: number;
}

export default function Messages() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (activeRoomId) {
      fetchMessages(activeRoomId);
      // Optional: Poll for new messages every 5s
      const interval = setInterval(() => fetchMessages(activeRoomId), 5000);
      return () => clearInterval(interval);
    }
  }, [activeRoomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchDoctors = async () => {
    try {
      const response = await apiCall('/doctors/list/');
      const data = await response.json();
      setDoctors(data.results || data);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const handleSelectDoctor = async (doctorId: number) => {
    setSelectedDoctorId(doctorId);
    setLoading(true);
    try {
      // Get or Create Room
      const response = await fetch(`${API_BASE_URL}/api/conversations/create/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        },
        body: JSON.stringify({ other_user_id: doctorId }) // Send Doctor's User ID
      });

      if (response.ok) {
        const room: Room = await response.json();
        setActiveRoomId(room.id);
      } else {
        console.error("Failed to get room");
      }
    } catch (error) {
      console.error("Error selecting doctor:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (roomId: number) => {
    try {
      const response = await apiCall(`/conversations/${roomId}/messages/`);
      const data = await response.json();
      setMessages(data.results || data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !activeRoomId) return;

    // Optimistic UI update (optional, but let's stick to simple first)
    // setLoading(true); // Don't block UI for chat

    try {
      const response = await fetch(`${API_BASE_URL}/api/messages/send/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        },
        body: JSON.stringify({
          room_id: activeRoomId,
          content: inputMessage
        })
      });

      if (response.ok) {
        setInputMessage('');
        fetchMessages(activeRoomId);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const selectedDoctor = doctors.find(d => d.id === selectedDoctorId);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar - Doctors List */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <MessageCircle className="w-7 h-7 text-blue-600" />
            Médecins
          </h2>
          <p className="text-xs text-gray-500 mt-1">Sélectionnez un médecin pour discuter</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {doctors.map((doctor) => {
            const isSelected = selectedDoctorId === doctor.id;
            return (
              <div
                key={doctor.id}
                onClick={() => handleSelectDoctor(doctor.id)}
                className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors ${isSelected ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                    {doctor.first_name[0]}{doctor.last_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-800 truncate">
                      Dr. {doctor.first_name} {doctor.last_name}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">{doctor.specialization || 'Médecin'}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedDoctor && activeRoomId ? (
          <>
            {/* Chat Header */}
            <header className="bg-white p-6 border-b border-gray-200 shadow-sm flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                  {selectedDoctor.first_name[0]}{selectedDoctor.last_name[0]}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">
                    Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}
                  </h2>
                  <p className="text-sm text-gray-500">Discussion Instantanée</p>
                </div>
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-br from-gray-50 to-blue-50">
              <div className="space-y-4 max-w-4xl mx-auto">
                {messages.length === 0 && (
                  <p className="text-center text-gray-400 italic mt-10">Aucun message. Dites bonjour ! 👋</p>
                )}
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.is_mine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-md rounded-2xl p-4 shadow-md ${message.is_mine
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-tr-none'
                        : 'bg-white text-gray-800 rounded-tl-none'
                        }`}
                    >
                      <p>{message.content}</p>
                      <div className={`flex items-center gap-1 mt-2 ${message.is_mine ? 'justify-end' : ''}`}>
                        <span className={`text-xs ${message.is_mine ? 'text-blue-100' : 'text-gray-500'}`}>
                          {new Date(message.timestamp).toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        {message.is_mine && (
                          message.is_read
                            ? <CheckCheck className="w-4 h-4 text-cyan-300" />
                            : <Check className="w-4 h-4 text-white/50" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Input */}
            <footer className="bg-white border-t border-gray-200 p-6">
              <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
                <div className="flex items-center gap-4">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Écrivez votre message..."
                    className="flex-1 p-4 rounded-xl border-2 border-gray-300 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim()}
                    className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg disabled:opacity-50"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </form>
            </footer>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50">
            <div className="text-center">
              <MessageCircle className="w-20 h-20 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                Sélectionnez un médecin
              </h3>
              <p className="text-gray-500">
                Vous verrez la liste des médecins à gauche.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
