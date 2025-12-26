from rest_framework import viewsets, status, generics
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import get_user_model
from django.db.models import Avg, Min, Max, Count, Q
from django.utils import timezone
from datetime import timedelta
from pathlib import Path
import pickle
import numpy as np
import os
from .models import (
    Patient, Doctor, MesureGlycemie,
    Ville, Quartier, Article, Appointment, PatientNote,
    Room, Message
)
from .serializers import (
    UserSerializer, UserRegistrationSerializer,
    PatientSerializer, DoctorSerializer,
    MesureGlycemieSerializer, MesureGlycemieCreateSerializer,
    VilleSerializer, QuartierSerializer,
    DiabetesRiskAssessmentSerializer, GlucoseStatisticsSerializer,
    ArticleSerializer, AppointmentSerializer, AppointmentCreateSerializer,
    PatientNoteSerializer, PatientNoteCreateSerializer,
    PatientDetailSerializer, RoomSerializer, RoomCreateSerializer,
    MessageSerializer, MessageCreateSerializer
)
from .views import scrape_pharmacies, extract_coordinates
from .models import Pharmacy

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    """API pour l'inscription des utilisateurs"""
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = UserRegistrationSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Créer le profil Patient ou Doctor selon le user_type
        user_type = request.data.get('user_type')
        if user_type == 'patient':
            Patient.objects.create(user=user)
        elif user_type == 'doctor':
            Doctor.objects.create(user=user)
        
        return Response({
            'user': UserSerializer(user).data,
            'message': 'Utilisateur créé avec succès'
        }, status=status.HTTP_201_CREATED)


class UserProfileView(generics.RetrieveUpdateAPIView):
    """API pour le profil utilisateur"""
    serializer_class = UserSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        return self.request.user
    
    def update(self, request, *args, **kwargs):
        """Update user profile including doctor fields"""
        user = self.get_object()
        
        # Update user fields
        user.first_name = request.data.get('first_name', user.first_name)
        user.last_name = request.data.get('last_name', user.last_name)
        user.email = request.data.get('email', user.email)
        user.save()
        
        # Update doctor fields if user is a doctor
        if user.user_type == 'doctor':
            try:
                doctor = Doctor.objects.get(user=user)
                doctor.specialization = request.data.get('specialization', doctor.specialization)
                doctor.license_number = request.data.get('license_number', doctor.license_number)
                doctor.save()
            except Doctor.DoesNotExist:
                pass
        
        return Response(UserSerializer(user).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    """Changer le mot de passe de l'utilisateur"""
    user = request.user
    old_password = request.data.get('old_password')
    new_password = request.data.get('new_password')
    
    if not old_password or not new_password:
        return Response(
            {'error': 'Les deux mots de passe sont requis'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if not user.check_password(old_password):
        return Response(
            {'error': 'Mot de passe actuel incorrect'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if len(new_password) < 8:
        return Response(
            {'error': 'Le nouveau mot de passe doit contenir au moins 8 caractères'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    user.set_password(new_password)
    user.save()
    
    return Response({'message': 'Mot de passe modifié avec succès'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_profile_picture(request):
    """Upload profile picture for the user"""
    if 'profile_picture' not in request.FILES:
        return Response(
            {'error': 'Aucune image fournie'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    profile_picture = request.FILES['profile_picture']
    
    # Validate file type
    allowed_types = ['image/jpeg', 'image/png', 'image/gif']
    if profile_picture.content_type not in allowed_types:
        return Response(
            {'error': 'Type de fichier non supporté. Utilisez JPG, PNG ou GIF.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Validate file size (max 5MB)
    if profile_picture.size > 5 * 1024 * 1024:
        return Response(
            {'error': 'Fichier trop volumineux. Maximum 5MB.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    user = request.user
    user.profile_picture = profile_picture
    user.save()
    
    return Response({
        'message': 'Photo de profil mise à jour avec succès',
        'profile_picture_url': user.profile_picture.url if user.profile_picture else None
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def start_video_call(request):
    """Start a video call session using Jitsi Meet"""
    import uuid
    import hashlib
    
    user = request.user
    
    # Generate a unique meeting ID
    unique_string = f"{user.id}-{timezone.now().timestamp()}"
    meeting_id = hashlib.md5(unique_string.encode()).hexdigest()[:12]
    
    # Create Jitsi Meet room URL
    room_name = f"Se7ati-{meeting_id}"
    room_url = f"https://meet.jit.si/{room_name}"
    
    # Store meeting info if needed (optional - for tracking)
    # You can create a VideoCall model to store this
    
    return Response({
        'room_url': room_url,
        'meeting_id': meeting_id,
        'room_name': room_name,
        'message': 'Consultation vidéo prête',
        'instructions': "Partagez ce lien avec votre médecin pour démarrer la consultation"
    })

class PatientViewSet(viewsets.ModelViewSet):
    """ViewSet pour les patients"""
    queryset = Patient.objects.all()
    serializer_class = PatientSerializer
    permission_classes = (AllowAny,)

    def get_queryset(self):
        return Patient.objects.all()

    @action(detail=False, methods=['get'])
    def me(self, request):
        """Récupérer le profil du patient connecté"""
        try:
            patient = Patient.objects.get(user=request.user)
            serializer = self.get_serializer(patient)
            return Response(serializer.data)
        except Patient.DoesNotExist:
            return Response({'error': 'Profil patient non trouvé'}, 
                          status=status.HTTP_404_NOT_FOUND)


class DoctorViewSet(viewsets.ModelViewSet):
    """ViewSet pour les médecins"""
    queryset = Doctor.objects.all()
    serializer_class = DoctorSerializer
    permission_classes = (AllowAny,)

    def get_queryset(self):
        queryset = Doctor.objects.all()
        # Filtrer par spécialisation si fourni
        specialization = self.request.query_params.get('specialization', None)
        if specialization:
            queryset = queryset.filter(specialization__icontains=specialization)
        return queryset

    @action(detail=False, methods=['get'])
    def me(self, request):
        """Récupérer le profil du médecin connecté"""
        try:
            doctor = Doctor.objects.get(user=request.user)
            serializer = self.get_serializer(doctor)
            return Response(serializer.data)
        except Doctor.DoesNotExist:
            return Response({'error': 'Profil médecin non trouvé'}, 
                          status=status.HTTP_404_NOT_FOUND)


class MesureGlycemieViewSet(viewsets.ModelViewSet):
    """ViewSet pour les mesures de glycémie"""
    serializer_class = MesureGlycemieSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        user = self.request.user
        return MesureGlycemie.objects.filter(user=user).order_by('-date_mesure')

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return MesureGlycemieCreateSerializer
        return MesureGlycemieSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'])
    def statistics(self, request):
        """Statistiques des mesures de glycémie"""
        # Essayer d'abord avec user directement
        measures = MesureGlycemie.objects.filter(user=request.user)
        
        # Si pas de mesures avec user, essayer avec patient
        if not measures.exists():
            try:
                patient = Patient.objects.get(user=request.user)
                measures = MesureGlycemie.objects.filter(patient=patient)
            except Patient.DoesNotExist:
                pass
        
        if not measures.exists():
            return Response({
                'average': 0,
                'min': 0,
                'max': 0,
                'count': 0,
                'message': 'Aucune mesure enregistrée'
            }, status=status.HTTP_200_OK)

        # Calculer les statistiques
        stats = measures.aggregate(
            average=Avg('valeur'),
            min=Min('valeur'),
            max=Max('valeur'),
            count=Count('id')
        )

        # Statistiques des 7 derniers jours
        seven_days_ago = timezone.now() - timedelta(days=7)
        last_7_days = measures.filter(date_mesure__gte=seven_days_ago)
        stats['last_7_days_avg'] = last_7_days.aggregate(Avg('valeur'))['valeur__avg'] or 0

        # Statistiques des 30 derniers jours
        thirty_days_ago = timezone.now() - timedelta(days=30)
        last_30_days = measures.filter(date_mesure__gte=thirty_days_ago)
        stats['last_30_days_avg'] = last_30_days.aggregate(Avg('valeur'))['valeur__avg'] or 0

        # Compter les niveaux normaux, élevés et bas
        stats['normal_count'] = measures.filter(valeur__gte=70, valeur__lte=130).count()
        stats['high_count'] = measures.filter(valeur__gt=130).count()
        stats['low_count'] = measures.filter(valeur__lt=70).count()

        return Response(stats)

    @action(detail=False, methods=['get'])
    def latest(self, request):
        """Dernière mesure de glycémie"""
        latest_measure = MesureGlycemie.objects.filter(user=request.user).order_by('-date_mesure').first()
        
        if not latest_measure:
            return Response({'message': 'Aucune mesure enregistrée'}, 
                          status=status.HTTP_404_NOT_FOUND)

        serializer = self.get_serializer(latest_measure)
        return Response(serializer.data)


class VilleViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet pour les villes"""
    queryset = Ville.objects.all()
    serializer_class = VilleSerializer
    permission_classes = (AllowAny,)


class QuartierViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet pour les quartiers"""
    queryset = Quartier.objects.all()
    serializer_class = QuartierSerializer
    permission_classes = (AllowAny,)

    def get_queryset(self):
        queryset = Quartier.objects.all()
        ville_id = self.request.query_params.get('ville', None)
        if ville_id:
            queryset = queryset.filter(ville_id=ville_id)
        return queryset


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def assess_diabetes_risk(request):
    """API pour évaluer le risque de diabète"""
    serializer = DiabetesRiskAssessmentSerializer(data=request.data)
    
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    data = serializer.validated_data
    
    # Logique d'évaluation du risque (simplifiée)
    risk_score = 0
    
    # Age
    if data['age'] > 45:
        risk_score += 2
    elif data['age'] > 35:
        risk_score += 1
    
    # Symptômes
    symptoms = [
        'polyuria', 'polydipsia', 'sudden_weight_loss', 'weakness',
        'polyphagia', 'genital_thrush', 'visual_blurring', 'itching',
        'irritability', 'delayed_healing', 'partial_paresis',
        'muscle_stiffness', 'alopecia'
    ]
    
    symptom_count = sum(1 for symptom in symptoms if data.get(symptom, False))
    risk_score += symptom_count
    
    # Obésité
    if data.get('obesity', False):
        risk_score += 3
    
    # Déterminer le niveau de risque
    if risk_score <= 4:
        risk_level = 'low'
        message = 'Risque faible de diabète'
    elif risk_score <= 8:
        risk_level = 'medium'
        message = 'Risque moyen de diabète - Consultez un médecin'
    else:
        risk_level = 'high'
        message = 'Risque élevé de diabète - Consultez un médecin rapidement'
    
    return Response({
        'risk_level': risk_level,
        'risk_score': risk_score,
        'message': message,
        'recommendations': get_risk_recommendations(risk_level)
    })


def get_risk_recommendations(risk_level):
    """Obtenir des recommandations basées sur le niveau de risque"""
    recommendations = {
        'low': [
            'Maintenez un mode de vie sain',
            'Faites de l\'exercice régulièrement',
            'Suivez une alimentation équilibrée',
            'Surveillez votre poids'
        ],
        'medium': [
            'Consultez un médecin pour un dépistage',
            'Réduisez votre consommation de sucre',
            'Augmentez votre activité physique',
            'Surveillez régulièrement votre glycémie',
            'Maintenez un poids santé'
        ],
        'high': [
            'Consultez un médecin immédiatement',
            'Faites un test de glycémie dès que possible',
            'Commencez un programme d\'exercice supervisé',
            'Suivez un régime alimentaire strict',
            'Surveillez quotidiennement votre glycémie',
            'Évitez les aliments sucrés et transformés'
        ]
    }
    return recommendations.get(risk_level, [])


# ============= DOCTOR DASHBOARD APIs =============

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def doctor_stats(request):
    """Statistiques du dashboard docteur"""
    try:
        doctor = Doctor.objects.get(user=request.user)
    except Doctor.DoesNotExist:
        return Response({'error': 'Profil médecin non trouvé'}, 
                       status=status.HTTP_404_NOT_FOUND)
    
    today = timezone.now().date()
    
    # Compter les rendez-vous d'aujourd'hui
    appointments_today = Appointment.objects.filter(
        doctor=doctor,
        appointment_date=today
    ).count()
    
    # Compter les messages non lus (à implémenter selon votre système de messages)
    unread_messages = 0
    
    # Compter les alertes urgentes (patients avec glycémie > 180 ou < 60)
    urgent_alerts = MesureGlycemie.objects.filter(
        Q(valeur__gt=180) | Q(valeur__lt=60),
        date_mesure__gte=today
    ).count()
    
    # Total patients
    total_patients = Patient.objects.count()
    
    # Résultats en attente (rendez-vous en attente)
    pending_labs = Appointment.objects.filter(
        doctor=doctor,
        status='pending'
    ).count()
    
    return Response({
        'patients_today': appointments_today,
        'appointments_today': appointments_today,
        'pending_labs': pending_labs,
        'unread_messages': unread_messages,
        'urgent_alerts': urgent_alerts,
        'total_patients': total_patients
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def doctor_appointments(request):
    """Liste des rendez-vous du docteur"""
    try:
        doctor = Doctor.objects.get(user=request.user)
    except Doctor.DoesNotExist:
        return Response({'error': 'Profil médecin non trouvé'}, 
                       status=status.HTTP_404_NOT_FOUND)
    
    # Filtrer par date si fourni
    date_param = request.query_params.get('date', None)
    if date_param:
        appointments = Appointment.objects.filter(
            doctor=doctor,
            appointment_date=date_param
        )
    else:
        # Par défaut, rendez-vous d'aujourd'hui
        today = timezone.now().date()
        appointments = Appointment.objects.filter(
            doctor=doctor,
            appointment_date=today
        )
    
    serializer = AppointmentSerializer(appointments, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def doctor_patients(request):
    """Liste des patients"""
    try:
        doctor = Doctor.objects.get(user=request.user)
    except Doctor.DoesNotExist:
        return Response({'error': 'Profil médecin non trouvé'}, 
                       status=status.HTTP_404_NOT_FOUND)
    
    # Obtenir tous les patients
    patients = Patient.objects.all()
    serializer = PatientDetailSerializer(patients, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def doctor_alerts(request):
    """Alertes pour le docteur"""
    try:
        doctor = Doctor.objects.get(user=request.user)
    except Doctor.DoesNotExist:
        return Response({'error': 'Profil médecin non trouvé'}, 
                       status=status.HTTP_404_NOT_FOUND)
    
    today = timezone.now().date()
    alerts = []
    
    # Alertes pour glycémie critique
    critical_measures = MesureGlycemie.objects.filter(
        Q(valeur__gt=180) | Q(valeur__lt=60),
        date_mesure__gte=today
    ).select_related('user')[:10]
    
    for measure in critical_measures:
        alert_type = 'critical' if measure.valeur > 200 or measure.valeur < 50 else 'warning'
        message = f"Glycémie {'élevée' if measure.valeur > 180 else 'basse'}: {measure.valeur} mg/dL"
        
        alerts.append({
            'id': measure.id,
            'patient_name': measure.user.get_full_name() or measure.user.username,
            'message': message,
            'type': alert_type,
            'timestamp': measure.date_mesure
        })
    
    return Response(alerts)


# ============= ARTICLES APIs =============

class ArticleViewSet(viewsets.ModelViewSet):
    """ViewSet pour les articles"""
    queryset = Article.objects.all()
    serializer_class = ArticleSerializer
    permission_classes = (IsAuthenticated,)
    
    def get_queryset(self):
        queryset = Article.objects.all()
        # Filtrer par auteur si le paramètre est fourni
        author_id = self.request.query_params.get('author', None)
        if author_id:
            queryset = queryset.filter(author_id=author_id)
        return queryset
    
    def perform_create(self, serializer):
        # Associer l'article à l'utilisateur connecté
        serializer.save(author=self.request.user)
    
    def perform_update(self, serializer):
        # Vérifier que l'utilisateur est l'auteur
        if serializer.instance.author != self.request.user:
            raise serializers.ValidationError("Vous ne pouvez modifier que vos propres articles")
        serializer.save()
    
    def perform_destroy(self, instance):
        # Vérifier que l'utilisateur est l'auteur
        if instance.author != self.request.user:
            raise serializers.ValidationError("Vous ne pouvez supprimer que vos propres articles")
        instance.delete()


# ============= ROOMS & MESSAGES ViewSets =============

class RoomViewSet(viewsets.ModelViewSet):
    """ViewSet pour les rooms de chat"""
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = (IsAuthenticated,)
    
    def get_queryset(self):
        user = self.request.user
        if user.user_type == 'doctor':
            return Room.objects.filter(doctor_room=user)
        else:
            return Room.objects.filter(patient_room=user)


class MessageViewSet(viewsets.ModelViewSet):
    """ViewSet pour les messages"""
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = (IsAuthenticated,)
    
    def get_queryset(self):
        user = self.request.user
        # Only show messages from rooms the user is part of
        if user.user_type == 'doctor':
            rooms = Room.objects.filter(doctor_room=user)
        else:
            rooms = Room.objects.filter(patient_room=user)
        return Message.objects.filter(room__in=rooms)


# ============= APPOINTMENTS APIs =============

class AppointmentViewSet(viewsets.ModelViewSet):
    """ViewSet pour les rendez-vous"""
    queryset = Appointment.objects.all()
    permission_classes = (AllowAny,)
    
    def get_serializer_class(self):
        if self.action == 'create':
            return AppointmentCreateSerializer
        return AppointmentSerializer
    
    def get_queryset(self):
        return Appointment.objects.all()
    
    def perform_create(self, serializer):
        # Associer le docteur connecté et récupérer le patient
        try:
            doctor = Doctor.objects.get(user=self.request.user)
            patient_id = self.request.data.get('patient_id')
            patient = Patient.objects.get(pk=patient_id)
            serializer.save(doctor=doctor, patient=patient)
        except Doctor.DoesNotExist:
            raise serializers.ValidationError("Seuls les médecins peuvent créer des rendez-vous")
        except Patient.DoesNotExist:
            raise serializers.ValidationError("Patient non trouvé")


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_appointment_api(request):
    """Créer un nouveau rendez-vous"""
    try:
        doctor = Doctor.objects.get(user=request.user)
    except Doctor.DoesNotExist:
        return Response(
            {'error': 'Seuls les médecins peuvent créer des rendez-vous'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    serializer = AppointmentCreateSerializer(data=request.data)
    if serializer.is_valid():
        patient_id = serializer.validated_data.pop('patient_id')
        try:
            patient = Patient.objects.get(pk=patient_id)
        except Patient.DoesNotExist:
            return Response(
                {'error': 'Patient non trouvé'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        appointment = serializer.save(doctor=doctor, patient=patient)
        return Response(
            AppointmentSerializer(appointment).data,
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def patient_appointments_api(request):
    """Liste des rendez-vous d'un patient"""
    try:
        patient = Patient.objects.get(user=request.user)
    except Patient.DoesNotExist:
        return Response(
            {'error': 'Profil patient non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    appointments = Appointment.objects.filter(patient=patient).order_by('-appointment_date', '-appointment_time')
    serializer = AppointmentSerializer(appointments, many=True)
    return Response(serializer.data)


# ============= PATIENT NOTES APIs =============

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_patient_note(request):
    """Créer une note pour un patient"""
    try:
        doctor = Doctor.objects.get(user=request.user)
    except Doctor.DoesNotExist:
        return Response(
            {'error': 'Seuls les médecins peuvent créer des notes'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    serializer = PatientNoteCreateSerializer(data=request.data)
    if serializer.is_valid():
        patient_id = serializer.validated_data.pop('patient_id')
        try:
            patient = Patient.objects.get(pk=patient_id)
        except Patient.DoesNotExist:
            return Response(
                {'error': 'Patient non trouvé'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        note = serializer.save(doctor=doctor, patient=patient)
        return Response(
            PatientNoteSerializer(note).data,
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_patient_notes(request, patient_id):
    """Obtenir les notes d'un patient"""
    try:
        doctor = Doctor.objects.get(user=request.user)
        patient = Patient.objects.get(pk=patient_id)
    except Doctor.DoesNotExist:
        return Response(
            {'error': 'Profil médecin non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Patient.DoesNotExist:
        return Response(
            {'error': 'Patient non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    notes = PatientNote.objects.filter(patient=patient, doctor=doctor).order_by('-created_at')
    serializer = PatientNoteSerializer(notes, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_patient_profile(request, patient_id):
    """Obtenir le profil complet d'un patient avec notes et rendez-vous"""
    try:
        patient = Patient.objects.get(pk=patient_id)
    except Patient.DoesNotExist:
        return Response(
            {'error': 'Patient non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    # Récupérer les données du patient
    patient_data = PatientDetailSerializer(patient).data
    
    # Ajouter les notes si le user est un docteur
    if request.user.user_type == 'doctor':
        try:
            doctor = Doctor.objects.get(user=request.user)
            notes = PatientNote.objects.filter(patient=patient, doctor=doctor)
            patient_data['notes'] = PatientNoteSerializer(notes, many=True).data
        except Doctor.DoesNotExist:
            patient_data['notes'] = []
    
    # Ajouter les rendez-vous
    appointments = Appointment.objects.filter(patient=patient).order_by('-appointment_date')[:5]
    patient_data['recent_appointments'] = AppointmentSerializer(appointments, many=True).data
    
    # Ajouter les mesures de glycémie récentes
    glucose_measures = MesureGlycemie.objects.filter(user=patient.user).order_by('-date_mesure')[:10]
    patient_data['recent_glucose'] = MesureGlycemieSerializer(glucose_measures, many=True).data
    
    return Response(patient_data)


class RoomViewSet(viewsets.ModelViewSet):
    """ViewSet pour gérer les salles de discussion entre patient et docteur"""
    serializer_class = RoomSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Retourner les salles de l'utilisateur connecté"""
        user = self.request.user
        return Room.objects.filter(
            Q(patient_room=user) | Q(doctor_room=user)
        ).order_by('-id')
    
    def get_serializer_class(self):
        if self.action == 'create':
            return RoomCreateSerializer
        return RoomSerializer
    
    @action(detail=False, methods=['post'])
    def get_or_create(self, request):
        """Obtenir ou créer une salle de discussion avec un autre utilisateur"""
        serializer = RoomCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        other_user_id = serializer.validated_data['other_user_id']
        current_user = request.user
        
        try:
            other_user = User.objects.get(id=other_user_id)
        except User.DoesNotExist:
            return Response(
                {'error': "L'utilisateur n'existe pas."},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Vérifier que les deux utilisateurs ont des rôles différents
        if current_user.user_type == other_user.user_type:
            return Response(
                {'error': 'Vous ne pouvez converser qu\'avec un utilisateur de type différent.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Déterminer qui est patient et qui est docteur
        if current_user.user_type == 'patient':
            patient = current_user
            doctor = other_user
        else:
            patient = other_user
            doctor = current_user
        
        # Chercher une salle existante
        room = Room.objects.filter(
            patient_room=patient,
            doctor_room=doctor
        ).first()
        
        # Créer une nouvelle salle si elle n'existe pas
        if not room:
            room_name = f"{patient.get_full_name()} - Dr. {doctor.get_full_name()}"
            room = Room.objects.create(
                name=room_name,
                patient_room=patient,
                doctor_room=doctor
            )
        
        serializer = RoomSerializer(room, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """Obtenir tous les messages d'une salle"""
        room = self.get_object()
        messages = Message.objects.filter(room=room).order_by('date')
        serializer = MessageSerializer(messages, many=True, context={'request': request})
        return Response(serializer.data)


class MessageViewSet(viewsets.ModelViewSet):
    """ViewSet pour gérer les messages"""
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Retourner les messages des salles de l'utilisateur connecté"""
        user = self.request.user
        user_rooms = Room.objects.filter(
            Q(patient_room=user) | Q(doctor_room=user)
        )
        return Message.objects.filter(room__in=user_rooms).order_by('-date')
    
    def get_serializer_class(self):
        if self.action == 'create':
            return MessageCreateSerializer
        return MessageSerializer
    
    def perform_create(self, serializer):
        """Créer un message avec l'utilisateur connecté"""
        room = serializer.validated_data['room']
        user = self.request.user
        
        # Vérifier que l'utilisateur fait partie de la salle
        if room.patient_room != user and room.doctor_room != user:
            raise serializers.ValidationError(
                "Vous n'êtes pas autorisé à envoyer des messages dans cette salle."
            )
        
        serializer.save(user=user)
    
    @action(detail=False, methods=['get'])
    def by_room(self, request):
        """Obtenir les messages d'une salle spécifique"""
        room_id = request.query_params.get('room_id')
        if not room_id:
            return Response(
                {'error': 'room_id est requis'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response(
                {'error': 'Salle non trouvée'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Vérifier que l'utilisateur fait partie de la salle
        user = request.user
        if room.patient_room != user and room.doctor_room != user:
            return Response(
                {'error': 'Accès non autorisé'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        messages = Message.objects.filter(room=room).order_by('date')
        serializer = MessageSerializer(messages, many=True, context={'request': request})
        return Response(serializer.data)


# ============= ML DIABETES PREDICTION API =============

# Global variables to cache the model and scaler
_diabetes_model = None
_diabetes_scaler = None


def load_diabetes_model():
    """Load the diabetes prediction model and scaler"""
    global _diabetes_model, _diabetes_scaler
    
    if _diabetes_model is None or _diabetes_scaler is None:
        # Path to the diabetes predict folder
        base_path = Path(__file__).resolve().parent.parent.parent / 'diabete predict'
        
        model_path = base_path / 'modele_diabete_v2.pkl'
        scaler_path = base_path / 'scaler_v2.pkl'
        
        with open(model_path, 'rb') as f:
            _diabetes_model = pickle.load(f)
        
        with open(scaler_path, 'rb') as f:
            _diabetes_scaler = pickle.load(f)
    
    return _diabetes_model, _diabetes_scaler


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def predict_diabetes_ml(request):
    """
    API pour prédire le risque de diabète via le nouveau modèle ML XGBoost
    
    Features attendues (ordre strict):
    ['gender_encoded', 'age', 'hypertension', 'heart_disease', 'smoking_encoded', 'bmi', 'HbA1c_level', 'blood_glucose_level']
    """
    try:
        # Récupérer les données
        data = request.data
        
        # Validation basique
        required = ['gender', 'age', 'hypertension', 'heart_disease', 'smoking_history', 'bmi', 'HbA1c_level', 'blood_glucose_level']
        missing = [f for f in required if f not in data]
        if missing:
            return Response({'error': f'Champs manquants: {", ".join(missing)}'}, status=status.HTTP_400_BAD_REQUEST)
            
        # Chargement modèle/scaler
        model, scaler = load_diabetes_model()
        
        # Encodage Manuel (Basé sur le tri alphabétique des valeurs uniques)
        # Gender: ['Female', 'Male', 'Other']
        gender_map = {'Female': 0, 'Male': 1, 'Other': 2}
        gender_val = gender_map.get(data['gender'], 2) # Default Other
        
        # Smoking: ['No Info', 'current', 'ever', 'former', 'never', 'not current']
        smoking_map = {
            'No Info': 0, 
            'current': 1, 
            'ever': 2, 
            'former': 3, 
            'never': 4, 
            'not current': 5
        }
        smoking_val = smoking_map.get(data['smoking_history'], 0) # Default No Info
        
        # Construction du vecteur d'entrée
        # Ordre: ['gender_encoded', 'age', 'hypertension', 'heart_disease', 'smoking_encoded', 'bmi', 'HbA1c_level', 'blood_glucose_level']
        input_data = np.array([[
            float(gender_val),
            float(data['age']),
            float(data['hypertension']), # 0 ou 1
            float(data['heart_disease']), # 0 ou 1
            float(smoking_val),
            float(data['bmi']),
            float(data['HbA1c_level']),
            float(data['blood_glucose_level'])
        ]])
        
        # Scaling
        input_scaled = scaler.transform(input_data)
        
        # Prédiction
        prob = model.predict_proba(input_scaled)[0][1] # Probabilité de la classe 1 (Diabétique)
        prediction = int(prob > 0.5)
        risk_percentage = round(prob * 100, 2)
        
        # Message
        if risk_percentage < 30:
            risk_level = 'Faible'
            message = "Risque faible. Continuez vos bonnes habitudes."
        elif risk_percentage < 60:
            risk_level = 'Modéré'
            message = "Risque modéré. Une surveillance régulière est conseillée."
        else:
            risk_level = 'Élevé'
            message = "Risque élevé. Nous recommandons vivement une consultation médicale."

        return Response({
            'prediction': prediction,
            'risk_level': risk_level,
            'risk_probability': risk_percentage,
            'message': message
        })

    except Exception as e:
        print(f"Erreur ML: {e}")
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ============= PATIENT PROFILE & NOTES APIs =============

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_patient_profile(request, patient_id):
    """Récupérer le profil complet d'un patient avec ses mesures et notes"""
    try:
        # Use pk since Patient uses user as primary_key (pk == user.id)
        patient = Patient.objects.get(pk=patient_id)
        
        # Vérifier les permissions
        if request.user.user_type == 'patient' and patient.user != request.user:
            return Response(
                {'error': 'Accès non autorisé'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Données de base du patient
        patient_data = {
            'id': patient.pk,
            'user': {
                'id': patient.user.id,
                'first_name': patient.user.first_name,
                'last_name': patient.user.last_name,
                'email': patient.user.email,
                'username': patient.user.username,
                'user_type': patient.user.user_type,
            },
            'date_naissance': patient.date_naissance,
            'genre': patient.genre,
            'taille': patient.taille,
            'poids': patient.poids,
            'telephone': getattr(patient.user, 'phone', None),
        }
        
        # Dernières mesures de glycémie
        recent_glucose = MesureGlycemie.objects.filter(
            user=patient.user
        ).order_by('-date_mesure')[:10]
        
        patient_data['recent_glucose'] = [
            {'id': g.id, 'valeur': g.valeur, 'date_mesure': g.date_mesure}
            for g in recent_glucose
        ]
        
        if recent_glucose.exists():
            patient_data['latest_glucose'] = recent_glucose.first().valeur
        
        # Derniers rendez-vous
        if request.user.user_type == 'doctor':
            try:
                doctor = Doctor.objects.get(user=request.user)
                recent_appointments = Appointment.objects.filter(
                    patient=patient,
                    doctor=doctor
                ).order_by('-appointment_date')[:5]
                
                patient_data['recent_appointments'] = [
                    {
                        'id': apt.id,
                        'appointment_date': apt.appointment_date,
                        'appointment_time': str(apt.appointment_time),
                        'appointment_type': apt.appointment_type,
                        'status': apt.status,
                        'notes': apt.notes
                    }
                    for apt in recent_appointments
                ]
                
                # Notes du docteur pour ce patient
                notes = PatientNote.objects.filter(
                    patient=patient,
                    doctor=doctor
                ).order_by('-created_at')
                
                patient_data['notes'] = [
                    {
                        'id': note.id,
                        'title': note.title,
                        'content': note.content,
                        'created_at': note.created_at,
                        'doctor_name': note.doctor.user.get_full_name()
                    }
                    for note in notes
                ]
            except Doctor.DoesNotExist:
                patient_data['recent_appointments'] = []
                patient_data['notes'] = []
        
        return Response(patient_data)
        
    except Patient.DoesNotExist:
        return Response(
            {'error': 'Patient non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_patient_note(request):
    """Créer une note pour un patient"""
    try:
        # Vérifier que l'utilisateur est un docteur
        doctor = Doctor.objects.get(user=request.user)
        
        patient_id = request.data.get('patient_id')
        if not patient_id:
            return Response(
                {'error': 'patient_id est requis'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        patient = Patient.objects.get(pk=patient_id)
        
        title = request.data.get('title', '')
        content = request.data.get('content', '')
        
        if not content:
            return Response(
                {'error': 'Le contenu de la note est requis'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        note = PatientNote.objects.create(
            patient=patient,
            doctor=doctor,
            title=title or 'Note médicale',
            content=content
        )
        
        return Response({
            'id': note.id,
            'title': note.title,
            'content': note.content,
            'created_at': note.created_at,
            'message': 'Note créée avec succès'
        }, status=status.HTTP_201_CREATED)
        
    except Doctor.DoesNotExist:
        return Response(
            {'error': 'Seuls les médecins peuvent créer des notes'},
            status=status.HTTP_403_FORBIDDEN
        )
    except Patient.DoesNotExist:
        return Response(
            {'error': 'Patient non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_patient_notes(request, patient_id):
    """Récupérer toutes les notes d'un patient"""
    try:
        patient = Patient.objects.get(pk=patient_id)
        
        # Filtrer selon le type d'utilisateur
        if request.user.user_type == 'doctor':
            doctor = Doctor.objects.get(user=request.user)
            notes = PatientNote.objects.filter(patient=patient, doctor=doctor)
        elif request.user.user_type == 'patient' and patient.user == request.user:
            notes = PatientNote.objects.filter(patient=patient)
        else:
            return Response(
                {'error': 'Accès non autorisé'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        return Response([
            {
                'id': note.id,
                'title': note.title,
                'content': note.content,
                'created_at': note.created_at,
                'doctor_name': note.doctor.user.get_full_name()
            }
            for note in notes.order_by('-created_at')
        ])
        
    except Patient.DoesNotExist:
        return Response(
            {'error': 'Patient non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Doctor.DoesNotExist:
        return Response(
            {'error': 'Docteur non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )


# ============= MESSAGING APIs =============

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_conversations(request):
    """Obtenir toutes les conversations de l'utilisateur connecté"""
    user = request.user
    
    if user.user_type == 'doctor':
        # Docteur: voir toutes les rooms où il est doctor_room
        rooms = Room.objects.filter(doctor_room=user)
    else:
        # Patient: voir toutes les rooms où il est patient_room
        rooms = Room.objects.filter(patient_room=user)
    
    conversations = []
    for room in rooms:
        # Récupérer le dernier message
        last_msg = Message.objects.filter(room=room).order_by('-date').first()
        
        # Compter les messages non lus (messages de l'autre utilisateur)
        if user.user_type == 'doctor':
            other_user = room.patient_room
            # Messages du patient non lus par le docteur
            unread = Message.objects.filter(room=room, user=other_user, is_read=False).count() if last_msg else 0
        else:
            other_user = room.doctor_room
            unread = Message.objects.filter(room=room, user=other_user, is_read=False).count() if last_msg else 0
        
        conversations.append({
            'id': room.id,
            'name': room.name,
            'other_user_id': other_user.id if other_user else None,
            'other_user_name': other_user.get_full_name() if other_user else 'Inconnu',
            'other_user_type': other_user.user_type if other_user else None,
            'last_message': last_msg.value if last_msg else '',
            'last_message_time': last_msg.date.isoformat() if last_msg else None,
            'unread_count': min(unread, 5)  # Cap at 5 for display
        })
    
    # Trier par dernier message
    conversations.sort(key=lambda x: x['last_message_time'] or '', reverse=True)
    
    return Response(conversations)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_room_messages(request, room_id):
    """Obtenir tous les messages d'une room"""
    try:
        room = Room.objects.get(id=room_id)
        
        # Vérifier que l'utilisateur fait partie de cette room
        if request.user != room.patient_room and request.user != room.doctor_room:
            return Response(
                {'error': 'Accès non autorisé'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        messages = Message.objects.filter(room=room).order_by('date')
        
        # Mark messages from the OTHER user as read
        messages.exclude(user=request.user).filter(is_read=False).update(is_read=True)
        
        return Response([
            {
                'id': msg.id,
                'content': msg.value,
                'sender_id': msg.user.id if msg.user else None,
                'sender_name': msg.user.get_full_name() if msg.user else 'Système',
                'sender_type': msg.user.user_type if msg.user else None,
                'is_mine': msg.user == request.user if msg.user else False,
                'is_read': msg.is_read,
                'timestamp': msg.date.isoformat()
            }
            for msg in messages
        ])

        
    except Room.DoesNotExist:
        return Response(
            {'error': 'Conversation non trouvée'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_message(request):
    """Envoyer un message dans une room"""
    room_id = request.data.get('room_id')
    content = request.data.get('content', '').strip()
    
    if not room_id:
        return Response(
            {'error': 'room_id est requis'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    if not content:
        return Response(
            {'error': 'Le message ne peut pas être vide'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        room = Room.objects.get(id=room_id)
        
        # Vérifier que l'utilisateur fait partie de cette room
        if request.user != room.patient_room and request.user != room.doctor_room:
            return Response(
                {'error': 'Accès non autorisé'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Créer le message
        message = Message.objects.create(
            value=content,
            user=request.user,
            room=room
        )
        
        return Response({
            'id': message.id,
            'content': message.value,
            'sender_id': message.user.id,
            'sender_name': message.user.get_full_name(),
            'sender_type': message.user.user_type,
            'is_mine': True,
            'timestamp': message.date.isoformat()
        }, status=status.HTTP_201_CREATED)
        
    except Room.DoesNotExist:
        return Response(
            {'error': 'Conversation non trouvée'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_or_get_room(request):
    """Créer ou obtenir une room entre le docteur et un patient"""
    other_user_id = request.data.get('other_user_id')
    
    if not other_user_id:
        return Response(
            {'error': 'other_user_id est requis'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        other_user = User.objects.get(id=other_user_id)
        current_user = request.user
        
        # Déterminer qui est le docteur et qui est le patient
        if current_user.user_type == 'doctor':
            doctor_user = current_user
            patient_user = other_user
        else:
            patient_user = current_user
            doctor_user = other_user
        
        # Chercher une room existante
        room = Room.objects.filter(
            doctor_room=doctor_user,
            patient_room=patient_user
        ).first()
        
        # Créer si n'existe pas
        if not room:
            room_name = f"Chat: Dr. {doctor_user.get_full_name()} - {patient_user.get_full_name()}"
            room = Room.objects.create(
                name=room_name,
                doctor_room=doctor_user,
                patient_room=patient_user
            )
        
        return Response({
            'id': room.id,
            'name': room.name,
            'doctor_id': doctor_user.id,
            'patient_id': patient_user.id
        })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Utilisateur non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )


# ============= ADMIN APIs =============

def is_admin(user):
    """Check if user is admin"""
    return user.user_type == 'admin' or user.is_superuser


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_dashboard_stats(request):
    """Get admin dashboard statistics"""
    if not is_admin(request.user):
        return Response({'error': 'Accès non autorisé'}, status=status.HTTP_403_FORBIDDEN)
    
    from django.db.models.functions import TruncDate
    from datetime import timedelta
    
    today = timezone.now().date()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)
    
    stats = {
        'total_patients': Patient.objects.count(),
        'total_doctors': Doctor.objects.count(),
        'total_users': User.objects.count(),
        'total_appointments': Appointment.objects.count(),
        'appointments_today': Appointment.objects.filter(appointment_date=today).count(),
        'appointments_this_week': Appointment.objects.filter(appointment_date__gte=week_ago).count(),
        'appointments_this_month': Appointment.objects.filter(appointment_date__gte=month_ago).count(),
        'pending_appointments': Appointment.objects.filter(status='pending').count(),
        'confirmed_appointments': Appointment.objects.filter(status='confirmed').count(),
        'cancelled_appointments': Appointment.objects.filter(status='cancelled').count(),
        'total_articles': Article.objects.count(),
        'total_glucose_measures': MesureGlycemie.objects.count(),
        'new_patients_this_month': Patient.objects.filter(user__date_joined__gte=month_ago).count(),
        'new_doctors_this_month': Doctor.objects.filter(user__date_joined__gte=month_ago).count(),
    }
    
    # Get appointments trend (last 7 days)
    appointments_trend = []
    for i in range(7):
        date = today - timedelta(days=6-i)
        count = Appointment.objects.filter(appointment_date=date).count()
        appointments_trend.append({
            'date': date.strftime('%d/%m'),
            'count': count
        })
    stats['appointments_trend'] = appointments_trend
    
    # Get user type distribution
    stats['user_distribution'] = {
        'patients': Patient.objects.count(),
        'doctors': Doctor.objects.count()
    }
    
    return Response(stats)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_list_patients(request):
    """List all patients for admin"""
    if not is_admin(request.user):
        return Response({'error': 'Accès non autorisé'}, status=status.HTTP_403_FORBIDDEN)
    
    patients = Patient.objects.select_related('user').all()
    data = []
    for p in patients:
        # Get latest glucose
        latest_glucose = MesureGlycemie.objects.filter(user=p.user).order_by('-date_mesure').first()
        # Get appointment count
        apt_count = Appointment.objects.filter(patient=p).count()
        
        data.append({
            'id': p.pk,
            'user_id': p.user.id,
            'first_name': p.user.first_name,
            'last_name': p.user.last_name,
            'email': p.user.email,
            'date_joined': p.user.date_joined,
            'date_naissance': p.date_naissance,
            'genre': p.genre,
            'taille': p.taille,
            'poids': p.poids,
            'latest_glucose': latest_glucose.valeur if latest_glucose else None,
            'appointment_count': apt_count,
            'is_active': p.user.is_active
        })
    
    return Response(data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_list_doctors(request):
    """List all doctors for admin"""
    if not is_admin(request.user):
        return Response({'error': 'Accès non autorisé'}, status=status.HTTP_403_FORBIDDEN)
    
    doctors = Doctor.objects.select_related('user').all()
    data = []
    for d in doctors:
        # Get patient count
        patient_count = Appointment.objects.filter(doctor=d).values('patient').distinct().count()
        # Get appointment count
        apt_count = Appointment.objects.filter(doctor=d).count()
        
        data.append({
            'id': d.pk,
            'user_id': d.user.id,
            'first_name': d.user.first_name,
            'last_name': d.user.last_name,
            'email': d.user.email,
            'date_joined': d.user.date_joined,
            'specialization': d.specialization,
            'license_number': d.license_number,
            'patient_count': patient_count,
            'appointment_count': apt_count,
            'is_active': d.user.is_active
        })
    
    return Response(data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_doctors(request):
    """List all doctors for patients to choose from"""
    doctors = Doctor.objects.select_related('user').filter(user__is_active=True)
    data = []
    
    for d in doctors:
        data.append({
            'id': d.user.id, # Use User ID for room creation
            'first_name': d.user.first_name,
            'last_name': d.user.last_name,
            'specialization': d.specialization,
        })
    return Response(data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_list_appointments(request):
    """List all appointments for admin"""
    if not is_admin(request.user):
        return Response({'error': 'Accès non autorisé'}, status=status.HTTP_403_FORBIDDEN)
    
    appointments = Appointment.objects.select_related('patient__user', 'doctor__user').all().order_by('-appointment_date', '-appointment_time')
    data = []
    for apt in appointments:
        data.append({
            'id': apt.id,
            'patient_id': apt.patient.pk if apt.patient else None,
            'patient_name': apt.patient.user.get_full_name() if apt.patient else 'N/A',
            'doctor_id': apt.doctor.pk if apt.doctor else None,
            'doctor_name': f"Dr. {apt.doctor.user.get_full_name()}" if apt.doctor else 'N/A',
            'appointment_date': apt.appointment_date,
            'appointment_time': apt.appointment_time,
            'appointment_type': apt.appointment_type,
            'status': apt.status,
            'notes': apt.notes
        })
    
    return Response(data)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def admin_delete_user(request, user_id):
    """Delete a user (admin only)"""
    if not is_admin(request.user):
        return Response({'error': 'Accès non autorisé'}, status=status.HTTP_403_FORBIDDEN)
    
    try:
        user = User.objects.get(id=user_id)
        if user.user_type == 'admin' or user.is_superuser:
            return Response({'error': 'Impossible de supprimer un admin'}, status=status.HTTP_400_BAD_REQUEST)
        user.delete()
        return Response({'message': 'Utilisateur supprimé'})
    except User.DoesNotExist:
        return Response({'error': 'Utilisateur non trouvé'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def admin_toggle_user_status(request, user_id):
    """Toggle user active status (admin only)"""
    if not is_admin(request.user):
        return Response({'error': 'Accès non autorisé'}, status=status.HTTP_403_FORBIDDEN)
    
    try:
        user = User.objects.get(id=user_id)
        if user.user_type == 'admin' or user.is_superuser:
            return Response({'error': 'Impossible de modifier un admin'}, status=status.HTTP_400_BAD_REQUEST)
        user.is_active = not user.is_active
        user.save()
        return Response({'message': 'Statut modifié', 'is_active': user.is_active})
    except User.DoesNotExist:
        return Response({'error': 'Utilisateur non trouvé'}, status=status.HTTP_404_NOT_FOUND)




@api_view(['GET'])
@permission_classes([AllowAny])
def search_pharmacies(request):
    # Get all parameters
    lat_param = request.query_params.get('lat')
    lng_param = request.query_params.get('lng')
    ville_param = request.query_params.get('ville')
    quartier_param = request.query_params.get('quartier')
    duty_type_param = request.query_params.get('duty_type')

    user_lat = None
    user_lng = None
    
    # Parse Coordinates if available
    if lat_param and lng_param:
        try:
            user_lat = float(lat_param)
            user_lng = float(lng_param)
        except ValueError:
            pass # Ignore invalid coords

    # Start with base queryset
    queryset = Pharmacy.objects.all()

    # Apply Filters (Manual Mode)
    if ville_param:
        queryset = queryset.filter(ville__nom=ville_param)
    if quartier_param:
        queryset = queryset.filter(quartier__nom_quartier=quartier_param)
    if duty_type_param:
        queryset = queryset.filter(duty_type=duty_type_param)

    # Scrape Logic: If filters provided but valid DB results are empty
    # Valid results means results that have addresses/names.
    # If generic search (no geo), we need data.
    if ville_param and not queryset.exists():
        # Trigger scraping
        scrape_pharmacies(ville_param, quartier_param, duty_type_param)
        # Reload queryset
        queryset = Pharmacy.objects.filter(ville__nom=ville_param)
        if quartier_param:
            queryset = queryset.filter(quartier__nom_quartier=quartier_param)
        if duty_type_param:
            queryset = queryset.filter(duty_type=duty_type_param)

    # If we have User Location -> Calculate Distance & Sort
    if user_lat is not None and user_lng is not None:
        import math
        
        # Haversine distance function using math module
        def haversine_distance(lat1, lon1, lat2, lon2):
            if lat2 is None or lon2 is None: return float('inf')
            R = 6371  # Earth radius in km
            dlat = math.radians(lat2 - lat1)
            dlon = math.radians(lon2 - lon1)
            a = math.sin(dlat/2) * math.sin(dlat/2) + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2) * math.sin(dlon/2)
            c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
            return R * c

        results = []
        for p in queryset:
            dist = haversine_distance(user_lat, user_lng, p.latitude, p.longitude)
            
            # User Request: Filter out pharmacies > 3km
            if dist > 3.0:
                continue

            pharmacy_data = {
                'id': p.id,
                'name': p.name,
                'address': p.address,
                'phone': p.phone,
                'ville': p.ville.nom,
                'quartier': p.quartier.nom_quartier if p.quartier else '',
                'latitude': p.latitude,
                'longitude': p.longitude,
                'duty_type': p.duty_type,
                'distance_km': round(dist, 2),
                'google_maps_url': p.google_maps_url
            }
            results.append(pharmacy_data)
        
        # Sort by distance
        results.sort(key=lambda x: x['distance_km'])
        
        # If no results found within 3km, maybe return empty list
        return Response(results)

    else:
        # No location provided. Just return filtered list.
        # Ensure we have data
        if not ville_param and not queryset.exists():
             return Response({'message': 'Veuillez sélectionner une ville ou utiliser votre position.'}, status=400)

        data = []
        for p in queryset:
            data.append({
                'id': p.id,
                'name': p.name,
                'address': p.address,
                'phone': p.phone,
                'ville': p.ville.nom,
                'quartier': p.quartier.nom_quartier if p.quartier else '',
                'latitude': p.latitude,
                'longitude': p.longitude,
                'duty_type': p.duty_type,
                'google_maps_url': p.google_maps_url
            })
        return Response(data)
