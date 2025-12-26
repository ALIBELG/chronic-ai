import { Video, VideoOff, Mic, MicOff, Phone, Settings } from 'lucide-react';
import { useState } from 'react';
import { API_BASE_URL } from '../../../config/api';

interface VideoCallSession {
  room_url: string;
  meeting_id: string;
  password?: string;
}

export default function VideoCall() {
  const [isInCall, setIsInCall] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [callSession, setCallSession] = useState<VideoCallSession | null>(null);
  const [loading, setLoading] = useState(false);

  const startCall = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/start-video-call/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });

      const data = await response.json();
      if (data.room_url) {
        setCallSession(data);
        setIsInCall(true);
        // Ouvrir BigBlueButton dans un nouvel onglet
        window.open(data.room_url, '_blank');
      }
    } catch (error) {
      console.error('Error starting video call:', error);
      alert('Erreur lors du démarrage de la consultation vidéo');
    } finally {
      setLoading(false);
    }
  };

  const endCall = () => {
    setIsInCall(false);
    setCallSession(null);
  };

  return (
    <div className="p-8 bg-gradient-to-br from-gray-900 via-gray-800 to-blue-900 min-h-screen flex items-center justify-center">
      <div className="max-w-6xl w-full">
        {!isInCall ? (
          /* Pre-call screen */
          <div className="bg-white rounded-3xl shadow-2xl p-12 text-center">
            <div className="w-32 h-32 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-8">
              <Video className="w-16 h-16 text-white" />
            </div>
            
            <h1 className="text-4xl font-bold text-gray-800 mb-4">
              Consultation Vidéo
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              Connectez-vous avec votre médecin en toute sécurité via une consultation vidéo HD
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              <div className="p-6 bg-blue-50 rounded-xl">
                <Video className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-800 mb-2">Vidéo HD</h3>
                <p className="text-sm text-gray-600">Qualité d'image optimale</p>
              </div>
              <div className="p-6 bg-green-50 rounded-xl">
                <Mic className="w-12 h-12 text-green-600 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-800 mb-2">Audio Clair</h3>
                <p className="text-sm text-gray-600">Communication fluide</p>
              </div>
              <div className="p-6 bg-purple-50 rounded-xl">
                <Settings className="w-12 h-12 text-purple-600 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-800 mb-2">Sécurisé</h3>
                <p className="text-sm text-gray-600">Chiffrement end-to-end</p>
              </div>
            </div>

            <div className="flex gap-4 justify-center mb-8">
              <button
                onClick={() => setVideoEnabled(!videoEnabled)}
                className={`p-4 rounded-full transition-all ${
                  videoEnabled 
                    ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' 
                    : 'bg-red-100 text-red-600 hover:bg-red-200'
                }`}
              >
                {videoEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
              </button>
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={`p-4 rounded-full transition-all ${
                  audioEnabled 
                    ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' 
                    : 'bg-red-100 text-red-600 hover:bg-red-200'
                }`}
              >
                {audioEnabled ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
              </button>
            </div>

            <button
              onClick={startCall}
              disabled={loading}
              className="px-12 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-lg font-semibold rounded-full hover:from-blue-700 hover:to-blue-800 transition-all shadow-xl disabled:opacity-50"
            >
              {loading ? 'Connexion...' : 'Démarrer la Consultation'}
            </button>
          </div>
        ) : (
          /* In-call screen */
          <div className="bg-gray-900 rounded-3xl shadow-2xl overflow-hidden">
            <div className="relative bg-gradient-to-br from-gray-800 to-gray-900" style={{ height: '70vh' }}>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-white">
                  <Video className="w-24 h-24 mx-auto mb-4 opacity-50" />
                  <p className="text-xl">La consultation vidéo est ouverte dans un nouvel onglet</p>
                  <p className="text-sm text-gray-400 mt-2">
                    ID de réunion: {callSession?.meeting_id}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 p-6 flex items-center justify-center gap-6">
              <button
                onClick={() => setVideoEnabled(!videoEnabled)}
                className={`p-4 rounded-full transition-all ${
                  videoEnabled 
                    ? 'bg-gray-700 text-white hover:bg-gray-600' 
                    : 'bg-red-600 text-white hover:bg-red-700'
                }`}
              >
                {videoEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
              </button>
              
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={`p-4 rounded-full transition-all ${
                  audioEnabled 
                    ? 'bg-gray-700 text-white hover:bg-gray-600' 
                    : 'bg-red-600 text-white hover:bg-red-700'
                }`}
              >
                {audioEnabled ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
              </button>

              <button
                onClick={endCall}
                className="p-4 bg-red-600 text-white rounded-full hover:bg-red-700 transition-all"
              >
                <Phone className="w-6 h-6 transform rotate-135" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
