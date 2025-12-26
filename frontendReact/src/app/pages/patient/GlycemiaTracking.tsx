import { TrendingUp, Plus, Trash2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useState, useEffect } from 'react';
import { apiCall, API_ENDPOINTS, API_BASE_URL } from '../../../config/api';

interface GlucoseMeasure {
  id: number;
  valeur: number;
  date_mesure: string;
}

export default function GlycemiaTracking() {
  const [measures, setMeasures] = useState<GlucoseMeasure[]>([]);
  const [newMeasure, setNewMeasure] = useState({ valeur: 100, date_mesure: '' });
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<'today' | 'yesterday' | 'week' | 'month' | '90days'>('week');

  useEffect(() => {
    fetchMeasures();
  }, []);

  const fetchMeasures = async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.GLUCOSE.LIST);
      const data = await response.json();
      setMeasures(data.results || data);
    } catch (error) {
      console.error('Error fetching measures:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.GLUCOSE.CREATE}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        },
        body: JSON.stringify({
          valeur: newMeasure.valeur,
          date_mesure: newMeasure.date_mesure || new Date().toISOString()
        })
      });

      if (response.ok) {
        setNewMeasure({ valeur: 100, date_mesure: '' });
        fetchMeasures();
        alert('Mesure ajoutée avec succès!');
      }
    } catch (error) {
      console.error('Error adding measure:', error);
      alert('Erreur lors de l\'ajout de la mesure');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette mesure?')) return;
    
    try {
      await apiCall(API_ENDPOINTS.GLUCOSE.DELETE(id), { method: 'DELETE' });
      fetchMeasures();
    } catch (error) {
      console.error('Error deleting measure:', error);
    }
  };

  const getFilteredData = () => {
    const now = new Date();
    let filtered = measures;

    switch (period) {
      case 'today':
        filtered = measures.filter(m => {
          const date = new Date(m.date_mesure);
          return date.toDateString() === now.toDateString();
        });
        break;
      case 'yesterday':
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        filtered = measures.filter(m => {
          const date = new Date(m.date_mesure);
          return date.toDateString() === yesterday.toDateString();
        });
        break;
      case 'week':
        filtered = measures.filter(m => {
          const date = new Date(m.date_mesure);
          const weekAgo = new Date(now);
          weekAgo.setDate(weekAgo.getDate() - 7);
          return date >= weekAgo;
        });
        break;
      case 'month':
        filtered = measures.filter(m => {
          const date = new Date(m.date_mesure);
          const monthAgo = new Date(now);
          monthAgo.setDate(monthAgo.getDate() - 30);
          return date >= monthAgo;
        });
        break;
      case '90days':
        filtered = measures.filter(m => {
          const date = new Date(m.date_mesure);
          const daysAgo = new Date(now);
          daysAgo.setDate(daysAgo.getDate() - 90);
          return date >= daysAgo;
        });
        break;
    }

    // Sort by date ascending (oldest first, newest last) so latest dates appear on the right
    return filtered.sort((a, b) => new Date(a.date_mesure).getTime() - new Date(b.date_mesure).getTime())
      .slice(-20).map(m => ({
      date: new Date(m.date_mesure).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
      time: new Date(m.date_mesure).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      valeur: m.valeur,
      id: m.id
    }));
  };

  const chartData = getFilteredData();
  const stats = {
    avg: chartData.length ? Math.round(chartData.reduce((sum, d) => sum + d.valeur, 0) / chartData.length) : 0,
    min: chartData.length ? Math.min(...chartData.map(d => d.valeur)) : 0,
    max: chartData.length ? Math.max(...chartData.map(d => d.valeur)) : 0
  };

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-4xl mb-2 bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent font-bold">
          Statistiques de Glycémie
        </h1>
        <p className="text-gray-600">Suivez et analysez votre taux de glycémie au fil du temps</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Formulaire d'ajout */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Plus className="w-6 h-6 text-blue-600" />
            Enregistrer une nouvelle mesure
          </h3>
          <p className="text-gray-600 mb-4">Notez chaque mesure pour un meilleur suivi de votre santé</p>
          
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Taux de Glycémie <span className="text-xs text-gray-500">(mg/dL)</span>
              </label>
              <input
                type="number"
                value={newMeasure.valeur}
                onChange={(e) => setNewMeasure({ ...newMeasure, valeur: Number(e.target.value) })}
                min="50"
                max="400"
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <input
                type="range"
                value={newMeasure.valeur}
                onChange={(e) => setNewMeasure({ ...newMeasure, valeur: Number(e.target.value) })}
                min="50"
                max="400"
                className="w-full mt-3"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>50</span>
                <span className="font-medium text-blue-600">{newMeasure.valeur} mg/dL</span>
                <span>400</span>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date et Heure
              </label>
              <input
                type="datetime-local"
                value={newMeasure.date_mesure}
                onChange={(e) => setNewMeasure({ ...newMeasure, date_mesure: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg disabled:opacity-50"
            >
              {loading ? 'Enregistrement...' : 'Enregistrer la mesure'}
            </button>
          </form>
        </div>

        {/* Statistiques */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-green-600" />
            Statistiques
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-xl">
              <div className="text-3xl font-bold text-blue-600">{stats.avg}</div>
              <div className="text-sm text-gray-600 mt-1">Moyenne</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-xl">
              <div className="text-3xl font-bold text-green-600">{stats.min}</div>
              <div className="text-sm text-gray-600 mt-1">Minimum</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-xl">
              <div className="text-3xl font-bold text-red-600">{stats.max}</div>
              <div className="text-sm text-gray-600 mt-1">Maximum</div>
            </div>
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Période</label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="today">Aujourd'hui</option>
              <option value="yesterday">Hier</option>
              <option value="week">7 derniers jours</option>
              <option value="month">30 derniers jours</option>
              <option value="90days">90 derniers jours</option>
            </select>
          </div>
        </div>
      </div>

      {/* Graphique */}
      <div className="bg-white p-6 rounded-2xl shadow-lg mb-6 border border-gray-100">
        <h3 className="text-xl font-semibold mb-4">Tendance</h3>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="valeur" stroke="#3b82f6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center text-gray-500 py-12">Aucune donnée disponible</div>
        )}
      </div>

      {/* Historique */}
      <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
        <h3 className="text-xl font-semibold mb-4">Historique</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4">Date</th>
                <th className="text-left py-3 px-4">Heure</th>
                <th className="text-left py-3 px-4">Valeur (mg/dL)</th>
                <th className="text-left py-3 px-4">Statut</th>
                <th className="text-right py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map((item) => (
                <tr key={item.id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4">{item.date}</td>
                  <td className="py-3 px-4">{item.time}</td>
                  <td className="py-3 px-4 font-semibold">{item.valeur}</td>
                  <td className="py-3 px-4">
                    {item.valeur > 140 && <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">Élevé</span>}
                    {item.valeur < 70 && <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm">Bas</span>}
                    {item.valeur >= 70 && item.valeur <= 140 && <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">Normal</span>}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
