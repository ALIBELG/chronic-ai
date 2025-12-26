import { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, User } from 'lucide-react';
import { apiCall } from '../../config/api';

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

interface Message {
  id: number;
  value: string;
  date: string;
  user: number;
  user_name: string;
  room: number;
  is_current_user: boolean;
}

interface ChatWindowProps {
  room: Room | null;
  onBack: () => void;
  currentUserId: number;
}

export default function ChatWindow({ room, onBack, currentUserId }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (room) {
      fetchMessages();
      // Polling pour les nouveaux messages toutes les 3 secondes
      const interval = setInterval(fetchMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [room]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async () => {
    if (!room) return;
    
    try {
      setLoading(true);
      const response = await apiCall(`/rooms/${room.id}/messages/`);
      setMessages(response);
    } catch (error) {
      console.error('Erreur lors du chargement des messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !room || sending) return;

    try {
      setSending(true);
      const response = await apiCall('/messages/', {
        method: 'POST',
        body: JSON.stringify({
          room: room.id,
          value: newMessage.trim()
        })
      });

      // Ajouter le message à la liste
      setMessages([...messages, response]);
      setNewMessage('');
      scrollToBottom();
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
      alert('Erreur lors de l\'envoi du message');
    } finally {
      setSending(false);
    }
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
      return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    }
  };

  if (!room) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <User className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500">Sélectionnez une conversation pour commencer</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b flex items-center gap-3 bg-white shadow-sm">
        <button
          onClick={onBack}
          className="lg:hidden p-2 hover:bg-gray-100 rounded-full"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
          <User className="w-6 h-6 text-primary-600" />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">{room.other_user.name}</h3>
          <p className="text-sm text-gray-500 capitalize">{room.other_user.user_type}</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading && messages.length === 0 ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Aucun message. Commencez la conversation !
          </div>
        ) : (
          <>
            {messages.map((message, index) => {
              const showDate = index === 0 || 
                formatDate(messages[index - 1].date) !== formatDate(message.date);

              return (
                <div key={message.id}>
                  {showDate && (
                    <div className="text-center text-sm text-gray-500 my-4">
                      {formatDate(message.date)}
                    </div>
                  )}
                  <div
                    className={`flex ${message.is_current_user ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg p-3 ${
                        message.is_current_user
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      {!message.is_current_user && (
                        <p className="text-xs font-semibold mb-1 opacity-75">
                          {message.user_name}
                        </p>
                      )}
                      <p className="text-sm whitespace-pre-wrap break-words">{message.value}</p>
                      <p
                        className={`text-xs mt-1 ${
                          message.is_current_user ? 'text-primary-100' : 'text-gray-500'
                        }`}
                      >
                        {formatTime(message.date)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t bg-white">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Écrire un message..."
            className="flex-1 p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="bg-primary-600 text-white p-3 rounded-lg hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {sending ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
