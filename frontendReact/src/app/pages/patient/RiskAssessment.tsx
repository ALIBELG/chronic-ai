import { Activity, AlertCircle, CheckCircle, Heart, Wind, Scale, Droplets, User } from 'lucide-react';
import { useState } from 'react';
import { API_BASE_URL } from '../../../config/api';

interface PredictionResult {
  prediction: number;
  risk_level: string;
  risk_probability: number;
  message: string;
}

export default function RiskAssessment() {
  const [formData, setFormData] = useState({
    gender: 'Female',
    age: '',
    hypertension: '0',
    heart_disease: '0',
    smoking_history: 'never',
    bmi: '',
    HbA1c_level: '',
    blood_glucose_level: ''
  });

  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/predict-diabetes/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        },
        body: JSON.stringify({
          gender: formData.gender,
          age: parseFloat(formData.age),
          hypertension: parseInt(formData.hypertension),
          heart_disease: parseInt(formData.heart_disease),
          smoking_history: formData.smoking_history,
          bmi: parseFloat(formData.bmi),
          HbA1c_level: parseFloat(formData.HbA1c_level),
          blood_glucose_level: parseFloat(formData.blood_glucose_level)
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erreur lors de la prédiction');
      }

      const data = await response.json();
      setResult(data);
      setShowModal(true);
    } catch (error: any) {
      console.error('Error predicting diabetes:', error);
      alert(`Erreur: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center mb-8 animate-fade-in-down">
        <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-full shadow-lg mb-4">
          <Activity className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 mb-2">
          Diagnostic IA Avancé
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Analyse de 8 marqueurs cliniques (Précision 94%)
        </p>
      </div>

      {/* Main Form Card */}
      <div className="max-w-5xl mx-auto bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl border border-white/20 p-6 md:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Section 1: Profil & Habitudes */}
          <div>
            <h3 className="text-md font-semibold text-gray-800 mb-4 flex items-center border-b pb-2">
              <User className="w-5 h-5 mr-2 text-blue-500" />
              Profil & Habitudes
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Age */}
              <div className="group">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Âge (ans)</label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  required
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                  placeholder="Ex: 45"
                />
              </div>

              {/* Gender */}
              <div className="group">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Genre</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                >
                  <option value="Female">Femme</option>
                  <option value="Male">Homme</option>
                </select>
              </div>

              {/* BMI */}
              <div className="group">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">IMC (BMI)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="10"
                    max="100"
                    required
                    value={formData.bmi}
                    onChange={(e) => setFormData({ ...formData, bmi: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                    placeholder="Ex: 24.5"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    <Scale className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
              </div>

              {/* Smoking */}
              <div className="group md:col-span-2 lg:col-span-1">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tabagisme</label>
                <div className="relative">
                  <select
                    value={formData.smoking_history}
                    onChange={(e) => setFormData({ ...formData, smoking_history: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none appearance-none"
                  >
                    <option value="never">Jamais (Never)</option>
                    <option value="current">Fumeur Actuel (Current)</option>
                    <option value="former">Ancien Fumeur (Former)</option>
                    <option value="ever">A déjà fumé (Ever)</option>
                    <option value="not current">Pas actuellement</option>
                    <option value="No Info">Pas d'information</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    <Wind className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Antécédents Médicaux */}
          <div>
            <h3 className="text-md font-semibold text-gray-800 mb-4 flex items-center border-b pb-2">
              <Heart className="w-5 h-5 mr-2 text-red-500" />
              Antécédents Médicaux
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Hypertension */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Hypertension Artérielle</label>
                <div className="flex gap-4">
                  <label className="flex-1 cursor-pointer">
                    <input
                      type="radio"
                      name="hypertension"
                      value="0"
                      checked={formData.hypertension === '0'}
                      onChange={(e) => setFormData({ ...formData, hypertension: e.target.value })}
                      className="peer sr-only"
                    />
                    <div className="text-center py-2 rounded-lg border border-gray-300 peer-checked:bg-green-50 peer-checked:border-green-500 peer-checked:text-green-700 hover:bg-gray-100 transition-all text-sm font-medium">
                      Non
                    </div>
                  </label>
                  <label className="flex-1 cursor-pointer">
                    <input
                      type="radio"
                      name="hypertension"
                      value="1"
                      checked={formData.hypertension === '1'}
                      onChange={(e) => setFormData({ ...formData, hypertension: e.target.value })}
                      className="peer sr-only"
                    />
                    <div className="text-center py-2 rounded-lg border border-gray-300 peer-checked:bg-red-50 peer-checked:border-red-500 peer-checked:text-red-700 hover:bg-gray-100 transition-all text-sm font-medium">
                      Oui
                    </div>
                  </label>
                </div>
              </div>

              {/* Heart Disease */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Maladie Cardiaque</label>
                <div className="flex gap-4">
                  <label className="flex-1 cursor-pointer">
                    <input
                      type="radio"
                      name="heart_disease"
                      value="0"
                      checked={formData.heart_disease === '0'}
                      onChange={(e) => setFormData({ ...formData, heart_disease: e.target.value })}
                      className="peer sr-only"
                    />
                    <div className="text-center py-2 rounded-lg border border-gray-300 peer-checked:bg-green-50 peer-checked:border-green-500 peer-checked:text-green-700 hover:bg-gray-100 transition-all text-sm font-medium">
                      Non
                    </div>
                  </label>
                  <label className="flex-1 cursor-pointer">
                    <input
                      type="radio"
                      name="heart_disease"
                      value="1"
                      checked={formData.heart_disease === '1'}
                      onChange={(e) => setFormData({ ...formData, heart_disease: e.target.value })}
                      className="peer sr-only"
                    />
                    <div className="text-center py-2 rounded-lg border border-gray-300 peer-checked:bg-red-50 peer-checked:border-red-500 peer-checked:text-red-700 hover:bg-gray-100 transition-all text-sm font-medium">
                      Oui
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Indicateurs Biologiques */}
          <div>
            <h3 className="text-md font-semibold text-gray-800 mb-4 flex items-center border-b pb-2">
              <Droplets className="w-5 h-5 mr-2 text-indigo-500" />
              Marqueurs Sanguins
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* HbA1c */}
              <div className="group relative bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 hover:shadow-md transition-all">
                <label className="block text-sm font-bold text-gray-800 mb-1.5">Hémoglobine Glyquée (HbA1c)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="3"
                    max="20"
                    required
                    value={formData.HbA1c_level}
                    onChange={(e) => setFormData({ ...formData, HbA1c_level: e.target.value })}
                    className="w-full pl-4 pr-12 py-2.5 rounded-xl border border-indigo-200 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all"
                    placeholder="Ex: 5.7"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 text-indigo-500 font-semibold text-sm">
                    %
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1.5">Valeur normale : &lt; 5.7%</p>
              </div>

              {/* Glucose */}
              <div className="group relative bg-blue-50/50 p-4 rounded-xl border border-blue-100 hover:shadow-md transition-all">
                <label className="block text-sm font-bold text-gray-800 mb-1.5">Glycémie à Jeun</label>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    min="50"
                    max="500"
                    required
                    value={formData.blood_glucose_level}
                    onChange={(e) => setFormData({ ...formData, blood_glucose_level: e.target.value })}
                    className="w-full pl-4 pr-14 py-2.5 rounded-xl border border-blue-200 focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all"
                    placeholder="Ex: 100"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 text-blue-500 font-semibold text-sm">
                    mg/dL
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1.5">Valeur normale : &lt; 100 mg/dL</p>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 px-6 rounded-2xl text-white font-bold text-lg shadow-lg transform transition-all duration-200 
              ${loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:scale-[1.01] hover:shadow-xl'
              }`}
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Analyse IA en cours...
              </span>
            ) : (
              'Lancer le Diagnostic IA'
            )}
          </button>

        </form>
      </div>

      {/* Result Modal - Professional Design */}
      {showModal && result && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden transform transition-all scale-100">
            {/* Modal Header */}
            <div className={`p-6 text-center ${result.prediction === 1 ? 'bg-red-50' : 'bg-green-50'
              }`}>
              <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4 shadow-inner ${result.prediction === 1 ? 'bg-red-100' : 'bg-green-100'
                }`}>
                {result.prediction === 1 ? (
                  <AlertCircle className="w-8 h-8 text-red-600" />
                ) : (
                  <CheckCircle className="w-8 h-8 text-green-600" />
                )}
              </div>
              <h2 className={`text-2xl font-bold ${result.prediction === 1 ? 'text-red-800' : 'text-green-800'
                }`}>
                {result.prediction === 1 ? 'Risque Détecté' : 'Aucun Risque Détecté'}
              </h2>
            </div>

            {/* Modal Content */}
            <div className="p-8 space-y-6">
              {/* Gauge / Score */}
              <div className="text-center">
                <p className="text-sm text-gray-500 font-medium uppercase tracking-wide mb-2">Probabilité calculée</p>
                <div className="inline-flex items-baseline justify-center">
                  <span className={`text-5xl font-extrabold ${result.prediction === 1 ? 'text-red-600' : 'text-green-600'
                    }`}>
                    {result.risk_probability.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-4 w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ease-out ${result.prediction === 1 ? 'bg-red-500' : 'bg-green-500'
                      }`}
                    style={{ width: `${result.risk_probability}%` }}
                  />
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                <h4 className="font-semibold text-gray-800 mb-2">Analyse du modèle :</h4>
                <p className="text-gray-600 leading-relaxed text-sm">
                  {result.message}
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="w-full py-3.5 bg-gray-900 text-white rounded-xl font-semibold hover:bg-gray-800 transition-colors shadow-lg"
              >
                Fermer le rapport
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
