import { Link, useNavigate } from 'react-router-dom';
import { Activity, Calendar, MessageSquare, Shield, Users, Video } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import logo from '../../assets/ccda547f2c3337b2f92ca683e6815f71353cde70.png';

export default function LandingPage() {
  const [newsletter, setNewsletter] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Rediriger si déjà connecté
  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'patient') {
        navigate('/patient/dashboard');
      } else if (user.role === 'doctor') {
        navigate('/doctor/dashboard');
      }
    }
  }, [isAuthenticated, user, navigate]);

  const features = [
    { icon: Activity, title: 'Suivi Glycémie', description: 'Suivez votre glycémie en temps réel avec des graphiques détaillés' },
    { icon: Calendar, title: 'Rendez-vous', description: 'Gérez facilement vos consultations médicales' },
    { icon: MessageSquare, title: 'Messagerie', description: 'Communiquez avec vos professionnels de santé' },
    { icon: Video, title: 'Téléconsultation', description: 'Consultez votre médecin à distance en vidéo' },
    { icon: Shield, title: 'Évaluation Risques', description: 'Évaluez votre risque diabète avec notre outil intelligent' },
    { icon: Users, title: 'Suivi Patient', description: 'Pour les médecins : gérez vos patients efficacement' },
  ];

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Inscription réussie pour ${newsletter}`);
    setNewsletter('');
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Message envoyé avec succès !');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-blue-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Chronic Care AI" className="h-12 w-auto" />
          </div>
          <div className="flex gap-4">
            <Link to="/login" className="px-6 py-2.5 text-gray-700 hover:text-blue-600 transition-colors rounded-lg hover:bg-blue-50">
              Connexion
            </Link>
            <Link to="/register" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-md hover:shadow-lg">
              S'inscrire
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-block mb-4 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm">
            🏥 Plateforme de santé intelligente
          </div>
          <h1 className="text-6xl mb-6 bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
            Chronic Care AI
          </h1>
          <p className="text-xl text-gray-600 mb-10 max-w-3xl mx-auto leading-relaxed">
            Gérez votre santé chronique avec intelligence. Suivez votre glycémie, consultez en ligne 
            et bénéficiez d'un accompagnement personnalisé par IA.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link to="/register?role=patient" className="px-8 py-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Espace Patient
              </div>
            </Link>
            <Link to="/register?role=doctor" className="px-8 py-4 bg-white text-blue-600 border-2 border-blue-600 rounded-xl hover:bg-blue-50 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Espace Médecin
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl mb-4">Nos Fonctionnalités</h2>
            <p className="text-gray-600 text-lg">Des outils puissants pour une meilleure santé</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="group p-8 bg-white rounded-2xl hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-blue-200 transform hover:-translate-y-1">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section id="contact" className="py-20 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl text-center mb-12">Contactez-nous</h2>
          <form onSubmit={handleContactSubmit} className="space-y-6 bg-white p-8 rounded-lg shadow">
            <div>
              <label className="block mb-2">Nom</label>
              <input
                type="text"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                className="w-full p-3 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block mb-2">Email</label>
              <input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                className="w-full p-3 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block mb-2">Message</label>
              <textarea
                value={contactForm.message}
                onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                className="w-full p-3 border rounded-lg h-32"
                required
              />
            </div>
            <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              Envoyer
            </button>
          </form>
        </div>
      </section>

      {/* Newsletter */}
      <section className="py-16 bg-blue-600 text-white">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl mb-4">Restez informé</h2>
          <p className="mb-6">Inscrivez-vous à notre newsletter pour recevoir nos dernières actualités</p>
          <form onSubmit={handleNewsletterSubmit} className="flex gap-4 max-w-md mx-auto">
            <input
              type="email"
              value={newsletter}
              onChange={(e) => setNewsletter(e.target.value)}
              placeholder="Votre email"
              className="flex-1 p-3 rounded-lg text-gray-900"
              required
            />
            <button type="submit" className="px-6 py-3 bg-white text-blue-600 rounded-lg hover:bg-gray-100">
              S'inscrire
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-lg mb-4">HealthCare Platform</h3>
              <p className="text-gray-400">Votre partenaire santé de confiance</p>
            </div>
            <div>
              <h3 className="text-lg mb-4">Liens Rapides</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">À propos</a></li>
                <li><a href="#contact" className="hover:text-white">Contact</a></li>
                <li><a href="#" className="hover:text-white">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg mb-4">Légal</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Mentions légales</a></li>
                <li><a href="#" className="hover:text-white">Politique de confidentialité</a></li>
                <li><a href="#" className="hover:text-white">CGU</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-800 text-center text-gray-400">
            <p>© 2024 HealthCare Platform. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}