// Mock API Service - Simulates backend responses
// Uses localStorage for persistence

export interface User {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    user_type: 'patient' | 'doctor';
}

export interface Patient {
    id: number;
    user: User;
    date_naissance: string;
    genre: string;
    telephone: string;
    taille?: number;
    poids?: number;
    latest_glucose?: number;
    risk_level?: 'low' | 'medium' | 'high';
}

export interface GlucoseMeasure {
    id: number;
    patient_id: number;
    valeur: number;
    date_mesure: string;
}

export interface Appointment {
    id: number;
    patient_id: number;
    patient_name: string;
    doctor_id: number;
    appointment_date: string;
    appointment_time: string;
    appointment_type: 'consultation' | 'suivi' | 'urgence';
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
    notes?: string;
}

export interface Article {
    id: number;
    title: string;
    content: string;
    author: User;
    created_at: string;
    updated_at: string;
}

export interface PatientNote {
    id: number;
    patient_id: number;
    doctor_id: number;
    title: string;
    content: string;
    created_at: string;
    doctor_name: string;
}

// Initialize mock data
const initMockData = () => {
    if (!localStorage.getItem('mockDataInitialized')) {
        // Mock Patients
        const patients: Patient[] = [
            {
                id: 1,
                user: { id: 1, first_name: 'Ghassane', last_name: 'Bougerfaoui', email: 'gh.bouger04@gmail.com', user_type: 'patient' },
                date_naissance: '1990-05-15',
                genre: 'homme',
                telephone: '0612345678',
                taille: 175,
                poids: 70,
                latest_glucose: 120,
                risk_level: 'low'
            },
            {
                id: 2,
                user: { id: 2, first_name: 'Ahmed', last_name: 'Benali', email: 'patient1@test.com', user_type: 'patient' },
                date_naissance: '1988-03-22',
                genre: 'homme',
                telephone: '0698765432',
                taille: 180,
                poids: 85,
                latest_glucose: 60,
                risk_level: 'medium'
            },
            {
                id: 3,
                user: { id: 3, first_name: 'Fatima', last_name: 'Alami', email: 'patient2@test.com', user_type: 'patient' },
                date_naissance: '2001-08-10',
                genre: 'femme',
                telephone: '0654321987',
                taille: 165,
                poids: 55,
                latest_glucose: 130,
                risk_level: 'low'
            },
            {
                id: 4,
                user: { id: 4, first_name: 'Mohammed', last_name: 'El Fassi', email: 'patient3@test.com', user_type: 'patient' },
                date_naissance: '1973-12-01',
                genre: 'homme',
                telephone: '0611223344',
                taille: 170,
                poids: 90,
                latest_glucose: 76,
                risk_level: 'low'
            },
            {
                id: 5,
                user: { id: 5, first_name: 'Amina', last_name: 'Tazi', email: 'patient4@test.com', user_type: 'patient' },
                date_naissance: '1999-07-20',
                genre: 'femme',
                telephone: '0655667788',
                taille: 160,
                poids: 58,
                latest_glucose: 157,
                risk_level: 'high'
            },
            {
                id: 6,
                user: { id: 6, first_name: 'Youssef', last_name: 'Kadiri', email: 'patient5@test.com', user_type: 'patient' },
                date_naissance: '1985-02-28',
                genre: 'homme',
                telephone: '0699001122',
                taille: 178,
                poids: 82,
                latest_glucose: 95,
                risk_level: 'low'
            },
        ];

        // Mock Glucose Measures
        const glucoseMeasures: GlucoseMeasure[] = [];
        patients.forEach(patient => {
            for (let i = 0; i < 10; i++) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                glucoseMeasures.push({
                    id: patient.id * 100 + i,
                    patient_id: patient.id,
                    valeur: 70 + Math.floor(Math.random() * 100),
                    date_mesure: date.toISOString()
                });
            }
        });

        // Mock Articles
        const articles: Article[] = [
            {
                id: 1,
                title: 'Comprendre le diabète de type 2',
                content: 'Le diabète de type 2 est une maladie chronique qui affecte la façon dont votre corps métabolise le glucose. Contrairement au diabète de type 1, le corps produit encore de l\'insuline, mais ne l\'utilise pas efficacement...',
                author: { id: 10, first_name: 'Hassan', last_name: 'Alaoui', email: 'dr.alaoui@test.com', user_type: 'doctor' },
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            },
            {
                id: 2,
                title: 'L\'importance du suivi glycémique',
                content: 'Un suivi régulier de votre glycémie est essentiel pour gérer efficacement le diabète. Cela vous permet de comprendre comment différents aliments, activités et médicaments affectent votre taux de sucre...',
                author: { id: 10, first_name: 'Hassan', last_name: 'Alaoui', email: 'dr.alaoui@test.com', user_type: 'doctor' },
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }
        ];

        // Mock Appointments  
        const appointments: Appointment[] = [
            {
                id: 1,
                patient_id: 1,
                patient_name: 'Ghassane Bougerfaoui',
                doctor_id: 10,
                appointment_date: new Date().toISOString().split('T')[0],
                appointment_time: '09:00',
                appointment_type: 'consultation',
                status: 'confirmed',
                notes: 'Suivi mensuel'
            },
            {
                id: 2,
                patient_id: 2,
                patient_name: 'Ahmed Benali',
                doctor_id: 10,
                appointment_date: new Date().toISOString().split('T')[0],
                appointment_time: '10:30',
                appointment_type: 'suivi',
                status: 'pending'
            }
        ];

        // Mock Notes
        const notes: PatientNote[] = [
            {
                id: 1,
                patient_id: 1,
                doctor_id: 10,
                title: 'Consultation initiale',
                content: 'Patient en bonne santé générale. Glycémie stable.',
                created_at: new Date().toISOString(),
                doctor_name: 'Dr. Hassan Alaoui'
            }
        ];

        localStorage.setItem('mock_patients', JSON.stringify(patients));
        localStorage.setItem('mock_glucose', JSON.stringify(glucoseMeasures));
        localStorage.setItem('mock_articles', JSON.stringify(articles));
        localStorage.setItem('mock_appointments', JSON.stringify(appointments));
        localStorage.setItem('mock_notes', JSON.stringify(notes));
        localStorage.setItem('mockDataInitialized', 'true');
    }
};

// Initialize on import
initMockData();

// Mock API functions
export const mockApi = {
    // Get all patients
    getPatients: (): Patient[] => {
        const data = localStorage.getItem('mock_patients');
        return data ? JSON.parse(data) : [];
    },

    // Get patient by ID
    getPatient: (id: number): Patient | null => {
        const patients = mockApi.getPatients();
        return patients.find(p => p.id === id) || null;
    },

    // Get patient profile with all data
    getPatientProfile: (id: number): any => {
        const patient = mockApi.getPatient(id);
        if (!patient) return null;

        const glucose = mockApi.getGlucoseMeasures(id);
        const notes = mockApi.getPatientNotes(id);
        const appointments = mockApi.getPatientAppointments(id);

        return {
            ...patient,
            recent_glucose: glucose.slice(0, 10),
            notes,
            recent_appointments: appointments.slice(0, 5)
        };
    },

    // Glucose Measures
    getGlucoseMeasures: (patientId?: number): GlucoseMeasure[] => {
        const data = localStorage.getItem('mock_glucose');
        const measures: GlucoseMeasure[] = data ? JSON.parse(data) : [];
        if (patientId) {
            return measures.filter(m => m.patient_id === patientId);
        }
        return measures;
    },

    addGlucoseMeasure: (measure: Omit<GlucoseMeasure, 'id'>): GlucoseMeasure => {
        const measures = mockApi.getGlucoseMeasures();
        const newMeasure = { ...measure, id: Date.now() };
        measures.push(newMeasure);
        localStorage.setItem('mock_glucose', JSON.stringify(measures));

        // Update patient's latest glucose
        const patients = mockApi.getPatients();
        const patientIndex = patients.findIndex(p => p.id === measure.patient_id);
        if (patientIndex !== -1) {
            patients[patientIndex].latest_glucose = measure.valeur;
            patients[patientIndex].risk_level = measure.valeur > 140 ? 'high' : measure.valeur < 70 ? 'medium' : 'low';
            localStorage.setItem('mock_patients', JSON.stringify(patients));
        }

        return newMeasure;
    },

    // Articles
    getArticles: (): Article[] => {
        const data = localStorage.getItem('mock_articles');
        return data ? JSON.parse(data) : [];
    },

    addArticle: (article: Omit<Article, 'id' | 'created_at' | 'updated_at'>): Article => {
        const articles = mockApi.getArticles();
        const newArticle = {
            ...article,
            id: Date.now(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        articles.unshift(newArticle);
        localStorage.setItem('mock_articles', JSON.stringify(articles));
        return newArticle;
    },

    updateArticle: (id: number, updates: Partial<Article>): Article | null => {
        const articles = mockApi.getArticles();
        const index = articles.findIndex(a => a.id === id);
        if (index === -1) return null;
        articles[index] = { ...articles[index], ...updates, updated_at: new Date().toISOString() };
        localStorage.setItem('mock_articles', JSON.stringify(articles));
        return articles[index];
    },

    deleteArticle: (id: number): boolean => {
        const articles = mockApi.getArticles();
        const filtered = articles.filter(a => a.id !== id);
        localStorage.setItem('mock_articles', JSON.stringify(filtered));
        return true;
    },

    // Appointments
    getAppointments: (): Appointment[] => {
        const data = localStorage.getItem('mock_appointments');
        return data ? JSON.parse(data) : [];
    },

    getPatientAppointments: (patientId: number): Appointment[] => {
        return mockApi.getAppointments().filter(a => a.patient_id === patientId);
    },

    addAppointment: (appointment: Omit<Appointment, 'id'>): Appointment => {
        const appointments = mockApi.getAppointments();
        const newAppointment = { ...appointment, id: Date.now() };
        appointments.unshift(newAppointment);
        localStorage.setItem('mock_appointments', JSON.stringify(appointments));
        return newAppointment;
    },

    // Notes
    getPatientNotes: (patientId: number): PatientNote[] => {
        const data = localStorage.getItem('mock_notes');
        const notes: PatientNote[] = data ? JSON.parse(data) : [];
        return notes.filter(n => n.patient_id === patientId);
    },

    addNote: (note: Omit<PatientNote, 'id' | 'created_at'>): PatientNote => {
        const data = localStorage.getItem('mock_notes');
        const notes: PatientNote[] = data ? JSON.parse(data) : [];
        const newNote = {
            ...note,
            id: Date.now(),
            created_at: new Date().toISOString()
        };
        notes.unshift(newNote);
        localStorage.setItem('mock_notes', JSON.stringify(notes));
        return newNote;
    },

    // Statistics
    getStats: () => {
        const patients = mockApi.getPatients();
        const appointments = mockApi.getAppointments();
        return {
            total_patients: patients.length,
            patients_today: Math.floor(patients.length * 0.2),
            appointments_today: appointments.filter(a => a.appointment_date === new Date().toISOString().split('T')[0]).length,
            pending_labs: 3,
            unread_messages: 2,
            urgent_alerts: patients.filter(p => p.risk_level === 'high').length,
            high_risk_patients: patients.filter(p => p.risk_level === 'high').length
        };
    },

    // Reset data
    resetMockData: () => {
        localStorage.removeItem('mockDataInitialized');
        localStorage.removeItem('mock_patients');
        localStorage.removeItem('mock_glucose');
        localStorage.removeItem('mock_articles');
        localStorage.removeItem('mock_appointments');
        localStorage.removeItem('mock_notes');
        localStorage.removeItem('mock_messages');
        initMockData();
    },

    // Cancel appointment
    cancelAppointment: (id: number): boolean => {
        const appointments = mockApi.getAppointments();
        const index = appointments.findIndex(a => a.id === id);
        if (index !== -1) {
            appointments[index].status = 'cancelled';
            localStorage.setItem('mock_appointments', JSON.stringify(appointments));
            return true;
        }
        return false;
    },

    // Messages
    getMessages: (conversationId: string): Message[] => {
        const data = localStorage.getItem('mock_messages');
        const messages: Message[] = data ? JSON.parse(data) : [];
        return messages.filter(m => m.conversation_id === conversationId).sort((a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
    },

    getConversations: (): Conversation[] => {
        const data = localStorage.getItem('mock_conversations');
        return data ? JSON.parse(data) : [];
    },

    initConversations: () => {
        if (!localStorage.getItem('mock_conversations')) {
            const patients = mockApi.getPatients();
            const conversations: Conversation[] = patients.map(p => ({
                id: `conv-${p.id}`,
                patient_id: p.id,
                patient_name: `${p.user.first_name} ${p.user.last_name}`,
                last_message: 'Bonjour docteur, j\'ai une question...',
                last_message_time: new Date().toISOString(),
                unread_count: Math.random() > 0.5 ? Math.floor(Math.random() * 3) + 1 : 0
            }));
            localStorage.setItem('mock_conversations', JSON.stringify(conversations));
        }
    },

    sendMessage: (conversationId: string, content: string, sender: 'doctor' | 'patient'): Message => {
        const data = localStorage.getItem('mock_messages');
        const messages: Message[] = data ? JSON.parse(data) : [];

        const newMessage: Message = {
            id: Date.now(),
            conversation_id: conversationId,
            content,
            sender,
            timestamp: new Date().toISOString(),
            read: sender === 'doctor'
        };

        messages.push(newMessage);
        localStorage.setItem('mock_messages', JSON.stringify(messages));

        // Update conversation last message
        const convData = localStorage.getItem('mock_conversations');
        const conversations: Conversation[] = convData ? JSON.parse(convData) : [];
        const convIndex = conversations.findIndex(c => c.id === conversationId);
        if (convIndex !== -1) {
            conversations[convIndex].last_message = content;
            conversations[convIndex].last_message_time = newMessage.timestamp;
            if (sender === 'patient') {
                conversations[convIndex].unread_count += 1;
            } else {
                conversations[convIndex].unread_count = 0;
            }
            localStorage.setItem('mock_conversations', JSON.stringify(conversations));
        }

        // Simulate patient response after 2-3 seconds
        if (sender === 'doctor') {
            setTimeout(() => {
                const responses = [
                    'Merci docteur pour votre réponse!',
                    'D\'accord, je vais suivre vos conseils.',
                    'J\'ai bien noté, merci beaucoup.',
                    'C\'est très clair, je vous remercie.',
                    'Parfait, je ferai attention.',
                    'Merci pour ces informations.'
                ];
                const randomResponse = responses[Math.floor(Math.random() * responses.length)];
                mockApi.sendMessage(conversationId, randomResponse, 'patient');
            }, 2000 + Math.random() * 2000);
        }

        return newMessage;
    },

    markConversationAsRead: (conversationId: string) => {
        const convData = localStorage.getItem('mock_conversations');
        const conversations: Conversation[] = convData ? JSON.parse(convData) : [];
        const convIndex = conversations.findIndex(c => c.id === conversationId);
        if (convIndex !== -1) {
            conversations[convIndex].unread_count = 0;
            localStorage.setItem('mock_conversations', JSON.stringify(conversations));
        }
    }
};

// Initialize conversations on import
mockApi.initConversations();

export interface Message {
    id: number;
    conversation_id: string;
    content: string;
    sender: 'doctor' | 'patient';
    timestamp: string;
    read: boolean;
}

export interface Conversation {
    id: string;
    patient_id: number;
    patient_name: string;
    last_message: string;
    last_message_time: string;
    unread_count: number;
}

export default mockApi;
