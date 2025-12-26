import { useState, useEffect, useRef } from 'react';
import { Send, Search, MessageCircle, Check, CheckCheck, Plus, User } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000/api';

interface Conversation {
    id: number;
    name: string;
    other_user_id: number;
    other_user_name: string;
    other_user_type: string;
    last_message: string;
    last_message_time: string;
    unread_count: number;
}

interface Message {
    id: number;
    content: string;
    sender_id: number;
    sender_name: string;
    sender_type: string;
    is_mine: boolean;
    timestamp: string;
}

interface Doctor {
    id: number;
    user: {
        id: number;
        first_name: string;
        last_name: string;
        email: string;
    };
    specialization?: string;
}

export default function PatientMessages() {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [showDoctorsList, setShowDoctorsList] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const getAuthHeaders = () => ({
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
        'Content-Type': 'application/json'
    });

    // Fetch conversations on mount
    useEffect(() => {
        fetchConversations();
        fetchDoctors();
        // Poll for new messages every 2 seconds
        const interval = setInterval(() => {
            fetchConversations();
            if (selectedConversation) {
                fetchMessages(selectedConversation.id);
            }
        }, 2000);
        return () => clearInterval(interval);
    }, [selectedConversation]);

    // Scroll to bottom when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchConversations = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/conversations/`, {
                headers: getAuthHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setConversations(data);
            }
        } catch (error) {
            console.error('Error fetching conversations:', error);
        } finally {
            setLoading(false);
        }
    };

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
        }
    };

    const fetchMessages = async (roomId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/conversations/${roomId}/messages/`, {
                headers: getAuthHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setMessages(data);
            }
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const handleSelectConversation = (conv: Conversation) => {
        setSelectedConversation(conv);
        fetchMessages(conv.id);
        setShowDoctorsList(false);
    };

    const handleStartConversation = async (doctor: Doctor) => {
        try {
            const response = await fetch(`${API_BASE_URL}/conversations/create/`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({ other_user_id: doctor.user.id })
            });

            if (response.ok) {
                const data = await response.json();
                await fetchConversations();
                // Select the new/existing conversation
                const conv = {
                    id: data.id,
                    name: data.name,
                    other_user_id: doctor.user.id,
                    other_user_name: `Dr. ${doctor.user.first_name} ${doctor.user.last_name}`,
                    other_user_type: 'doctor',
                    last_message: '',
                    last_message_time: new Date().toISOString(),
                    unread_count: 0
                };
                setSelectedConversation(conv);
                fetchMessages(data.id);
                setShowDoctorsList(false);
            }
        } catch (error) {
            console.error('Error creating conversation:', error);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedConversation) return;

        try {
            const response = await fetch(`${API_BASE_URL}/messages/send/`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    room_id: selectedConversation.id,
                    content: newMessage.trim()
                })
            });

            if (response.ok) {
                setNewMessage('');
                fetchMessages(selectedConversation.id);
                fetchConversations();
            }
        } catch (error) {
            console.error('Error sending message:', error);
        }
    };

    const filteredConversations = conversations.filter(conv =>
        conv.other_user_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const formatTime = (timestamp: string) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    };

    const formatDate = (timestamp: string) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        const today = new Date();
        if (date.toDateString() === today.toDateString()) {
            return 'Aujourd\'hui';
        }
        return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="flex h-[calc(100vh-64px)] bg-gray-50">
            {/* Conversations List */}
            <div className="w-1/3 bg-white border-r flex flex-col">
                <div className="p-4 border-b">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <MessageCircle className="w-6 h-6 text-blue-600" />
                            Messages
                        </h2>
                        <button
                            onClick={() => setShowDoctorsList(!showDoctorsList)}
                            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            title="Contacter un médecin"
                        >
                            <Plus className="w-5 h-5" />
                        </button>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Rechercher..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                {/* Doctors list to start new conversation */}
                {showDoctorsList && (
                    <div className="p-4 border-b bg-green-50">
                        <h3 className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                            <User className="w-4 h-4" />
                            Contacter un médecin
                        </h3>
                        <div className="max-h-40 overflow-y-auto space-y-2">
                            {doctors.map(doctor => (
                                <button
                                    key={doctor.id}
                                    onClick={() => handleStartConversation(doctor)}
                                    className="w-full text-left p-2 bg-white rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-2"
                                >
                                    <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white text-sm font-semibold">
                                        {doctor.user.first_name[0]}{doctor.user.last_name[0]}
                                    </div>
                                    <div>
                                        <span className="text-sm font-medium">Dr. {doctor.user.first_name} {doctor.user.last_name}</span>
                                        {doctor.specialization && (
                                            <span className="text-xs text-gray-500 block">{doctor.specialization}</span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex-1 overflow-y-auto">
                    {filteredConversations.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                            <p>Aucune conversation</p>
                            <p className="text-sm">Cliquez sur + pour contacter un médecin</p>
                        </div>
                    ) : (
                        filteredConversations.map((conv) => (
                            <div
                                key={conv.id}
                                onClick={() => handleSelectConversation(conv)}
                                className={`p-4 border-b cursor-pointer transition-colors hover:bg-gray-50 ${selectedConversation?.id === conv.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-semibold">
                                        {conv.other_user_name.split(' ').filter(n => n).map(n => n[0]).join('').substring(0, 2)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <h3 className="font-semibold text-gray-800 truncate">{conv.other_user_name}</h3>
                                            <span className="text-xs text-gray-500">{formatDate(conv.last_message_time)}</span>
                                        </div>
                                        <p className="text-sm text-gray-500 truncate">{conv.last_message || 'Nouvelle conversation'}</p>
                                    </div>
                                    {conv.unread_count > 0 && (
                                        <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                            {conv.unread_count}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
                {selectedConversation ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-4 bg-white border-b flex items-center gap-3 shadow-sm">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-semibold">
                                {selectedConversation.other_user_name.split(' ').filter(n => n).map(n => n[0]).join('').substring(0, 2)}
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-800">{selectedConversation.other_user_name}</h3>
                                <p className="text-xs text-green-600">● En ligne</p>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-gray-50 to-white">
                            {messages.length === 0 ? (
                                <div className="flex items-center justify-center h-full text-gray-500">
                                    <div className="text-center">
                                        <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                        <p>Commencez la conversation avec votre médecin</p>
                                    </div>
                                </div>
                            ) : (
                                messages.map((msg) => (
                                    <div
                                        key={msg.id}
                                        className={`flex ${msg.is_mine ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${msg.is_mine
                                                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-br-md'
                                                    : 'bg-white text-gray-800 shadow-md rounded-bl-md border-l-4 border-green-500'
                                                }`}
                                        >
                                            {!msg.is_mine && (
                                                <p className="text-xs text-green-600 font-medium mb-1">{msg.sender_name}</p>
                                            )}
                                            <p className="text-sm">{msg.content}</p>
                                            <div className={`flex items-center gap-1 mt-1 ${msg.is_mine ? 'justify-end' : 'justify-start'
                                                }`}>
                                                <span className={`text-xs ${msg.is_mine ? 'text-blue-200' : 'text-gray-400'}`}>
                                                    {formatTime(msg.timestamp)}
                                                </span>
                                                {msg.is_mine && (
                                                    <CheckCheck className="w-4 h-4 text-blue-200" />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Message Input */}
                        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t">
                            <div className="flex gap-3">
                                <input
                                    type="text"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    placeholder="Tapez votre message..."
                                    className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <button
                                    type="submit"
                                    disabled={!newMessage.trim()}
                                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-full hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                                >
                                    <Send className="w-5 h-5" />
                                </button>
                            </div>
                        </form>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-green-50">
                        <div className="text-center">
                            <div className="w-24 h-24 mx-auto mb-6 bg-green-100 rounded-full flex items-center justify-center">
                                <MessageCircle className="w-12 h-12 text-green-600" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-800 mb-2">Contactez votre médecin</h3>
                            <p className="text-gray-500">Sélectionnez une conversation ou contactez un nouveau médecin</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
