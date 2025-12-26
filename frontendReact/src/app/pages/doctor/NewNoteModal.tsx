import { X, FileText, User, Edit3 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { apiCall } from '../../../config/api';

interface Patient {
  id: number;
  user: {
    first_name: string;
    last_name: string;
    email: string;
    username: string;
  };
}

interface NewNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  preselectedPatientId?: number;
}

export default function NewNoteModal({ isOpen, onClose, onSuccess, preselectedPatientId }: NewNoteModalProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    patient_id: preselectedPatientId?.toString() || '',
    title: '',
    content: ''
  });

  useEffect(() => {
    if (isOpen) {
      fetchPatients();
    }
  }, [isOpen]);

  useEffect(() => {
    if (preselectedPatientId) {
      setFormData(prev => ({ ...prev, patient_id: preselectedPatientId.toString() }));
    }
  }, [preselectedPatientId]);

  const fetchPatients = async () => {
    try {
      const response = await apiCall('/doctor/patients/');
      if (response.ok) {
        const data = await response.json();
        setPatients(Array.isArray(data) ? data : data.results || []);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await apiCall('/patient-notes/create/', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: parseInt(formData.patient_id),
          title: formData.title,
          content: formData.content
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erreur lors de la création de la note');
      }

      console.log('Note created successfully');
      onSuccess();
      setFormData({
        patient_id: '',
        title: '',
        content: ''
      });
      onClose();
    } catch (error: any) {
      console.error('Error creating note:', error);
      setError(error.message || 'Erreur lors de la création de la note');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-blue-600 to-blue-700">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <Edit3 className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white">Nouvelle Note Patient</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Sélection du patient */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <User className="w-4 h-4" />
              Patient
            </label>
            <select
              value={formData.patient_id}
              onChange={(e) => setFormData({ ...formData, patient_id: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              disabled={!!preselectedPatientId}
            >
              <option value="">Sélectionner un patient...</option>
              {patients.map(patient => {
                const displayName = patient.user.first_name && patient.user.last_name
                  ? `${patient.user.first_name} ${patient.user.last_name}`
                  : patient.user.first_name || patient.user.username || 'Patient';
                return (
                  <option key={patient.id} value={patient.id}>
                    {displayName} - {patient.user.email}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Titre */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <FileText className="w-4 h-4" />
              Titre de la note
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Ex: Consultation du 23/12/2025"
              required
            />
          </div>

          {/* Contenu */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <FileText className="w-4 h-4" />
              Contenu de la note
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={8}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Ajouter les observations, diagnostic, traitement recommandé..."
              required
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              disabled={loading}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? 'Enregistrement...' : 'Enregistrer la note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
