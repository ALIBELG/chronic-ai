import { Send, Bot, User, RotateCcw } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { API_BASE_URL, API_ENDPOINTS } from '../../../config/api';

interface ChatMessage {
  id: number;
  message: string;
  response: string;
  timestamp: string;
}

export default function AIAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const chatBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchChatHistory();
  }, []);

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchChatHistory = async () => {
    try {
      const response = await fetch('http://localhost:8001/api/chat-history/', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      const data = await response.json();
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching chat history:', error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMessage = inputMessage;
    setInputMessage('');
    setLoading(true);

    // Optimistic update: Add user message immediately
    const tempId = Date.now();
    const optimisticMessage: ChatMessage = {
      id: tempId,
      message: userMessage,
      response: '', // Placeholder, will be filled later or loading state
      timestamp: new Date().toISOString()
    };

    // We append the message. logic below handles updating it with the response
    setMessages(prev => [...prev, optimisticMessage]);

    try {
      const formData = new FormData();
      formData.append('message', userMessage);

      const response = await fetch('http://localhost:8001/chat_bot/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.response) {
        // Update the optimistic message with real response
        setMessages(prev => prev.map(msg =>
          msg.id === tempId ? { ...msg, response: data.response } : msg
        ));
      } else if (data.error) {
        setMessages(prev => prev.map(msg =>
          msg.id === tempId ? { ...msg, response: data.error } : msg
        ));
      }
    } catch (error) {
      console.error('Error sending message:', error);

      // Fallback for real API failure
      const errorMessage = "Impossible de contacter l'IA (Erreur API Google). Veuillez mettre à jour la clé API dans les paramètres car le quota est dépassé.";

      setMessages(prev => prev.map(msg =>
        msg.id === tempId ? { ...msg, response: errorMessage } : msg
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleResetConversation = async () => {
    try {
      await fetch(`http://localhost:8001${API_ENDPOINTS.AI.CLEAR_HISTORY}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      // Clear local state
      setMessages([]);
      setInputMessage('');
    } catch (error) {
      console.error('Error clearing history:', error);
      // Fallback: clear local state anyway so user sees immediate effect
      setMessages([]);
      setInputMessage('');
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-md p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
              <Bot className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Assistant Médical IA</h1>
              <p className="text-sm text-gray-600">Posez vos questions santé</p>
            </div>
          </div>
          <button
            onClick={handleResetConversation}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-colors"
            title="Nouvelle conversation"
          >
            <RotateCcw className="w-5 h-5" />
            <span className="hidden sm:inline">Nouvelle conversation</span>
          </button>
        </div>
      </header>

      {/* Chat Messages */}
      <div ref={chatBoxRef} className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Welcome Message */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div className="max-w-2xl bg-white rounded-2xl rounded-tl-none p-4 shadow-md">
            <p className="text-gray-700">
              Bonjour, je suis un assistant médical basé sur l'IA 🩺. Comment puis-je vous aider aujourd'hui ?
            </p>
          </div>
        </div>

        {/* Chat History */}
        {messages.map((chat) => (
          <div key={chat.id} className="space-y-4">
            {/* User Message */}
            <div className="flex justify-end items-start gap-3">
              <div className="max-w-2xl bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl rounded-tr-none p-4 shadow-md">
                <p>{chat.message}</p>
              </div>
              <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-gray-700" />
              </div>
            </div>

            {/* AI Response */}
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div className="max-w-2xl bg-white rounded-2xl rounded-tl-none p-4 shadow-md">
                <div
                  className="text-gray-700 prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: chat.response }}
                />
              </div>
            </div>
          </div>
        ))}

        {/* Loading Indicator */}
        {loading && (
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div className="bg-white rounded-2xl rounded-tl-none p-4 shadow-md">
              <div className="flex gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <footer className="bg-white border-t border-gray-200 p-6 shadow-lg">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Posez votre question médicale..."
              disabled={loading}
              className="flex-1 p-4 rounded-xl border-2 border-gray-300 focus:outline-none focus:border-blue-500 disabled:bg-gray-100"
            />
            <button
              type="submit"
              disabled={loading || !inputMessage.trim()}
              className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </form>
      </footer>
    </div>
  );
}
