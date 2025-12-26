import { Search as SearchIcon, MapPin, Clock, Navigation, Locate } from 'lucide-react';
import { useState, useEffect } from 'react';
import { apiCall, API_ENDPOINTS } from '../../../config/api';

interface Ville {
  id: number;
  nom: string;
}

interface Quartier {
  id: number;
  nom_quartier: string;
  ville: number;
}

interface Pharmacy {
  id: number;
  name: string;
  address: string;
  phone: string;
  ville: string;
  quartier: string;
  duty_type: string;
  latitude?: number;
  longitude?: number;
  distance_km?: number;
  google_maps_url?: string;
}

export default function Search() {
  const [activeTab, setActiveTab] = useState<'manual' | 'auto'>('manual');
  const [villes, setVilles] = useState<Ville[]>([]);
  const [quartiers, setQuartiers] = useState<Quartier[]>([]);
  const [filteredQuartiers, setFilteredQuartiers] = useState<Quartier[]>([]);
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [loading, setLoading] = useState(false);
  const [locationError, setLocationError] = useState('');

  const [searchForm, setSearchForm] = useState({
    ville: '',
    quartier: '',
    dutyType: 'jour'
  });

  useEffect(() => {
    fetchVilles();
    fetchQuartiers();
  }, []);

  const fetchVilles = async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.LOCATIONS.VILLES);
      const data = await response.json();
      setVilles(data.results || data);
    } catch (error) {
      console.error('Error fetching villes:', error);
    }
  };

  const fetchQuartiers = async () => {
    try {
      const response = await apiCall(API_ENDPOINTS.LOCATIONS.QUARTIERS);
      const data = await response.json();
      setQuartiers(data.results || data);
    } catch (error) {
      console.error('Error fetching quartiers:', error);
    }
  };

  const handleVilleChange = (villeNom: string) => {
    setSearchForm({ ...searchForm, ville: villeNom, quartier: '' });
    const ville = villes.find(v => v.nom === villeNom);
    if (ville) {
      const filtered = quartiers.filter(q => q.ville === ville.id);
      setFilteredQuartiers(filtered);
    }
  };

  // Unified search function
  const performSearch = async (params: any) => {
    setLoading(true);
    setPharmacies([]);
    setLocationError('');

    try {
      // Construct query string
      const queryParams = new URLSearchParams();
      if (params.ville) queryParams.append('ville', params.ville);
      if (params.quartier) queryParams.append('quartier', params.quartier);
      if (params.dutyType) queryParams.append('duty_type', params.dutyType);
      if (params.lat) queryParams.append('lat', params.lat.toString());
      if (params.lng) queryParams.append('lng', params.lng.toString());

      const response = await apiCall(`/pharmacies/search/?${queryParams.toString()}`);
      const data = await response.json();
      setPharmacies(data.results || data);
    } catch (error) {
      console.error('Error searching pharmacies:', error);
      setLocationError("Une erreur est survenue lors de la recherche.");
    } finally {
      setLoading(false);
    }
  };

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchForm.quartier) {
      alert("Veuillez sélectionner un quartier.");
      return;
    }

    // Try to get location for distance sorting, but don't block
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // Success: search with location
          performSearch({
            ...searchForm,
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        () => {
          // Error/Denied: search without location
          performSearch(searchForm);
        }
      );
    } else {
      performSearch(searchForm);
    }
  };

  const handleAutoSearch = () => {
    if (!navigator.geolocation) {
      setLocationError("La géolocalisation n'est pas supportée par votre navigateur.");
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        performSearch({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          // Optional: if user selected filters in Manual tab, maybe include them?
          // For now, adhere to pure "Auto" or if we want hybrid in Auto tab too.
          // Let's keep Auto simple: purely distance based.
        });
      },
      (error) => {
        console.error('Geolocation error:', error);
        setLocationError("Veuillez autoriser la géolocalisation pour utiliser cette fonctionnalité.");
        setLoading(false);
      }
    );
  };

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-700 rounded-2xl shadow-xl px-8 py-12 mb-8 text-center">
        <h1 className="text-4xl font-bold text-white mb-4">
          🏥 Trouvez la pharmacie la plus proche
        </h1>
        <p className="text-blue-100 text-lg">
          Recherchez des pharmacies de garde près de chez vous
        </p>
      </div>

      <div className="max-w-4xl mx-auto">
        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-white p-1 rounded-xl shadow-md inline-flex">
            <button
              onClick={() => setActiveTab('manual')}
              className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all ${activeTab === 'manual'
                ? 'bg-blue-100 text-blue-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              🔍 Recherche Manuelle
            </button>
            <button
              onClick={() => setActiveTab('auto')}
              className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all ${activeTab === 'auto'
                ? 'bg-blue-100 text-blue-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              📍 À proximité (Automatique)
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8 border border-gray-100">

          {activeTab === 'manual' ? (
            <form onSubmit={handleManualSearch} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Ville */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    📍 Ville
                  </label>
                  <select
                    required
                    value={searchForm.ville}
                    onChange={(e) => handleVilleChange(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 text-gray-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 p-3"
                  >
                    <option value="" disabled>Choisir la ville</option>
                    {villes.map(ville => (
                      <option key={ville.id} value={ville.nom}>{ville.nom}</option>
                    ))}
                  </select>
                </div>

                {/* Quartier */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    🏘️ Quartier
                  </label>
                  <select
                    required
                    value={searchForm.quartier}
                    onChange={(e) => setSearchForm({ ...searchForm, quartier: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-300 text-gray-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 p-3"
                    disabled={!searchForm.ville}
                  >
                    <option value="" disabled>Choisir le quartier</option>
                    {filteredQuartiers.map(quartier => (
                      <option key={quartier.id} value={quartier.nom_quartier}>{quartier.nom_quartier}</option>
                    ))}
                  </select>
                </div>

                {/* Duty Type */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    🕐 Type de garde
                  </label>
                  <select
                    required
                    value={searchForm.dutyType}
                    onChange={(e) => setSearchForm({ ...searchForm, dutyType: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-300 text-gray-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 p-3"
                  >
                    <option value="jour">Garde de Jour (09h - 22h)</option>
                    <option value="nuit">Garde de Nuit (22h - 09h)</option>
                  </select>
                </div>
              </div>

              <div className="text-center">
                <button
                  type="submit"
                  disabled={loading || !searchForm.ville}
                  className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-xl shadow-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <SearchIcon className="w-5 h-5" />
                      Rechercher
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="text-center py-8">
              <div className="mb-6">
                <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Locate className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Localisation Automatique</h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  Cliquez ci-dessous pour trouver automatiquement les pharmacies de garde les plus proches de votre position actuelle.
                </p>
              </div>

              {locationError && (
                <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-6 max-w-md mx-auto">
                  {locationError}
                </div>
              )}

              <button
                onClick={handleAutoSearch}
                disabled={loading}
                className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-bold rounded-xl shadow-lg transition-all transform hover:scale-105 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Localisation en cours...
                  </>
                ) : (
                  <>
                    <Navigation className="w-5 h-5" />
                    Utiliser ma position
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Results */}
        {pharmacies.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pharmacies.map((pharmacie, index) => (
              <div key={index} className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200 hover:shadow-xl transition-all group">
                <div className="flex h-full">
                  <div className="w-1/3 bg-gradient-to-br from-blue-400 to-blue-600 flex flex-col items-center justify-center p-4 text-white">
                    <div className="bg-white/20 p-3 rounded-full mb-2">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m8-2a2 2 0 01-2-2h-2.586l-2.707 2.707A1 1 0 006 21h12a1 1 0 00.707-1.707L16 19.586V19m-2 4a2 2 0 01-2-2h4a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    {pharmacie.distance_km !== undefined && (
                      <div className="text-sm font-bold bg-white/20 px-3 py-1 rounded-full backdrop-blur-sm">
                        {pharmacie.distance_km} km
                      </div>
                    )}
                  </div>
                  <div className="flex-1 p-5">
                    <h3 className="text-lg font-bold text-gray-800 mb-2 group-hover:text-blue-600 transition-colors">
                      {pharmacie.name}
                    </h3>

                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <p className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{pharmacie.address}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-500" />
                        <span className="font-medium">
                          {pharmacie.duty_type === 'jour' ? 'Garde de Jour (09h-22h)' : 'Garde de Nuit (22h-09h)'}
                        </span>
                      </p>
                      {pharmacie.phone && (
                        <p className="flex items-center gap-2">
                          <span>📞</span>
                          <span className="font-medium">{pharmacie.phone}</span>
                        </p>
                      )}
                    </div>

                    {pharmacie.google_maps_url ? (
                      <a
                        href={pharmacie.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center w-full gap-2 px-4 py-2 bg-blue-50 text-blue-600 font-semibold rounded-lg hover:bg-blue-100 transition-colors"
                      >
                        <Navigation className="w-4 h-4" />
                        Itinéraire
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 italic">Position exacte non disponible</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          !loading && pharmacies.length === 0 && (activeTab === 'auto' ? locationError === '' : true) && (
            <div className="text-center text-gray-500 py-12">
              {activeTab === 'manual' && searchForm.ville
                ? "Aucune pharmacie trouvée pour cette recherche."
                : activeTab === 'auto' && pharmacies.length === 0
                  ? "" // Don't show "No results" initially for auto tab
                  : "Commencez une recherche pour voir les résultats."}
            </div>
          )
        )}
      </div>
    </div>
  );
}
