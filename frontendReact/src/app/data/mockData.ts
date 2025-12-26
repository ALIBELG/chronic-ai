// Données simulées pour l'application

export const glycemiaData = [
  { date: '01/12', value: 95, time: '08:00' },
  { date: '02/12', value: 110, time: '08:15' },
  { date: '03/12', value: 102, time: '08:30' },
  { date: '04/12', value: 98, time: '08:00' },
  { date: '05/12', value: 115, time: '08:45' },
  { date: '06/12', value: 105, time: '08:20' },
  { date: '07/12', value: 100, time: '08:10' },
];

export const upcomingAppointments = [
  { id: '1', doctor: 'Dr. Martin', specialty: 'Endocrinologie', date: '20/12/2024', time: '14:00', type: 'Consultation' },
  { id: '2', doctor: 'Dr. Lefebvre', specialty: 'Cardiologie', date: '22/12/2024', time: '10:30', type: 'Suivi' },
  { id: '3', doctor: 'Dr. Bernard', specialty: 'Nutrition', date: '28/12/2024', time: '15:00', type: 'Bilan' },
];

export const messages = [
  { id: '1', sender: 'Dr. Martin', message: 'Bonjour, vos derniers résultats sont disponibles.', date: '15/12/2024', time: '10:30', unread: true },
  { id: '2', sender: 'Pharmacie Centrale', message: 'Votre ordonnance est prête.', date: '14/12/2024', time: '16:45', unread: false },
  { id: '3', sender: 'Dr. Lefebvre', message: 'Merci de confirmer votre rendez-vous.', date: '13/12/2024', time: '09:15', unread: false },
];

export const patientsList = [
  { id: '1', name: 'Jean Dupont', age: 45, lastVisit: '10/12/2024', status: 'Stable', riskLevel: 'Moyen' },
  { id: '2', name: 'Marie Durant', age: 52, lastVisit: '12/12/2024', status: 'Alerte', riskLevel: 'Élevé' },
  { id: '3', name: 'Pierre Martin', age: 38, lastVisit: '08/12/2024', status: 'Stable', riskLevel: 'Faible' },
  { id: '4', name: 'Sophie Bernard', age: 60, lastVisit: '15/12/2024', status: 'Stable', riskLevel: 'Moyen' },
  { id: '5', name: 'Luc Petit', age: 47, lastVisit: '11/12/2024', status: 'Suivi requis', riskLevel: 'Moyen' },
];

export const doctorAppointments = [
  { id: '1', patient: 'Jean Dupont', time: '09:00', date: '18/12/2024', type: 'Consultation', status: 'Confirmé' },
  { id: '2', patient: 'Marie Durant', time: '10:30', date: '18/12/2024', type: 'Suivi', status: 'Confirmé' },
  { id: '3', patient: 'Sophie Bernard', time: '14:00', date: '18/12/2024', type: 'Urgence', status: 'En attente' },
  { id: '4', patient: 'Pierre Martin', time: '15:30', date: '18/12/2024', type: 'Bilan', status: 'Confirmé' },
  { id: '5', patient: 'Luc Petit', time: '16:30', date: '19/12/2024', type: 'Consultation', status: 'Confirmé' },
];

export const pharmacies = [
  { id: '1', name: 'Pharmacie Centrale', address: '12 Rue de la République, 75001 Paris', phone: '01 42 33 44 55', hours: '8h-20h', distance: '0.5 km' },
  { id: '2', name: 'Pharmacie de la Gare', address: '45 Avenue Jean Jaurès, 75019 Paris', phone: '01 48 22 11 33', hours: '9h-19h', distance: '1.2 km' },
  { id: '3', name: 'Pharmacie du Marché', address: '8 Place du Marché, 75010 Paris', phone: '01 42 55 66 77', hours: '8h30-19h30', distance: '1.8 km' },
];

export const doctors = [
  { id: '1', name: 'Dr. Martin Sophie', specialty: 'Endocrinologie', address: '23 Boulevard Saint-Michel, 75005 Paris', phone: '01 43 54 21 12', rating: 4.8, availabilities: 'Lun-Ven 9h-18h' },
  { id: '2', name: 'Dr. Lefebvre Paul', specialty: 'Cardiologie', address: '67 Rue de Rivoli, 75004 Paris', phone: '01 42 77 88 99', rating: 4.6, availabilities: 'Mar-Sam 10h-19h' },
  { id: '3', name: 'Dr. Bernard Claire', specialty: 'Nutrition', address: '15 Avenue de la République, 75011 Paris', phone: '01 48 33 22 11', rating: 4.9, availabilities: 'Lun-Jeu 8h-17h' },
];

export const chatHistory = [
  { id: '1', role: 'user', message: 'Bonjour, j\'ai une question sur ma glycémie.', timestamp: '10:30' },
  { id: '2', role: 'assistant', message: 'Bonjour ! Je suis là pour vous aider. Quelle est votre question concernant votre glycémie ?', timestamp: '10:30' },
  { id: '3', role: 'user', message: 'Ma glycémie ce matin était à 115 mg/dL. Est-ce normal ?', timestamp: '10:31' },
  { id: '4', role: 'assistant', message: 'Une glycémie à jeun entre 70 et 110 mg/dL est considérée comme normale. Votre valeur de 115 mg/dL est légèrement élevée. Je vous recommande de consulter votre médecin pour un avis personnalisé et de continuer à surveiller vos mesures.', timestamp: '10:31' },
];
