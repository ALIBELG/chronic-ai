from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    Patient, Doctor, MesureGlycemie,
    Ville, Quartier, Article, Appointment, PatientNote,
    Room, Message
)

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Serializer pour le modèle User"""
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 
                  'user_type', 'date_joined', 'profile_picture']
        read_only_fields = ['id', 'date_joined']


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer pour l'inscription des utilisateurs"""
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    password_confirm = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})
    user_type = serializers.ChoiceField(choices=['patient', 'doctor'], required=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'first_name', 'last_name', 
                  'password', 'password_confirm', 'user_type']

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password": "Les mots de passe ne correspondent pas."})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            user_type=validated_data['user_type'],
            password=validated_data['password']
        )
        return user


class PatientSerializer(serializers.ModelSerializer):
    """Serializer pour le modèle Patient"""
    user = UserSerializer(read_only=True)

    class Meta:
        model = Patient
        fields = ['user', 'date_naissance', 'genre', 'taille', 'poids']


class DoctorSerializer(serializers.ModelSerializer):
    """Serializer pour le modèle Doctor"""
    user = UserSerializer(read_only=True)

    class Meta:
        model = Doctor
        fields = ['user', 'specialization', 'license_number']


class MesureGlycemieSerializer(serializers.ModelSerializer):
    """Serializer pour les mesures de glycémie"""
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = MesureGlycemie
        fields = ['id', 'user', 'user_name', 'valeur', 'date_mesure']
        read_only_fields = ['id', 'user']

    def get_user_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def validate_valeur(self, value):
        if value < 0 or value > 600:
            raise serializers.ValidationError("Le niveau de glycémie doit être entre 0 et 600 mg/dL")
        return value


class MesureGlycemieCreateSerializer(serializers.ModelSerializer):
    """Serializer pour créer une mesure de glycémie"""
    class Meta:
        model = MesureGlycemie
        fields = ['valeur', 'date_mesure']



class VilleSerializer(serializers.ModelSerializer):
    """Serializer pour les villes"""
    class Meta:
        model = Ville
        fields = ['id', 'nom']


class QuartierSerializer(serializers.ModelSerializer):
    """Serializer pour les quartiers"""
    ville_name = serializers.CharField(source='ville.nom', read_only=True)

    class Meta:
        model = Quartier
        fields = ['id', 'nom_quartier', 'ville', 'ville_name']


class DiabetesRiskAssessmentSerializer(serializers.Serializer):
    """Serializer pour l'évaluation du risque de diabète"""
    age = serializers.IntegerField(min_value=1, max_value=120)
    gender = serializers.ChoiceField(choices=['male', 'female'])
    polyuria = serializers.BooleanField()
    polydipsia = serializers.BooleanField()
    sudden_weight_loss = serializers.BooleanField()
    weakness = serializers.BooleanField()
    polyphagia = serializers.BooleanField()
    genital_thrush = serializers.BooleanField()
    visual_blurring = serializers.BooleanField()
    itching = serializers.BooleanField()
    irritability = serializers.BooleanField()
    delayed_healing = serializers.BooleanField()
    partial_paresis = serializers.BooleanField()
    muscle_stiffness = serializers.BooleanField()
    alopecia = serializers.BooleanField()
    obesity = serializers.BooleanField()


class GlucoseStatisticsSerializer(serializers.Serializer):
    """Serializer pour les statistiques de glycémie"""
    average = serializers.FloatField()
    min = serializers.FloatField()
    max = serializers.FloatField()
    count = serializers.IntegerField()
    last_7_days_avg = serializers.FloatField()
    last_30_days_avg = serializers.FloatField()
    normal_count = serializers.IntegerField()
    high_count = serializers.IntegerField()
    low_count = serializers.IntegerField()


class ArticleSerializer(serializers.ModelSerializer):
    """Serializer pour les articles"""
    author = UserSerializer(read_only=True)
    
    class Meta:
        model = Article
        fields = ['id', 'title', 'content', 'author', 'created_at', 'updated_at']
        read_only_fields = ['id', 'author', 'created_at', 'updated_at']


class AppointmentSerializer(serializers.ModelSerializer):
    """Serializer pour les rendez-vous"""
    patient_name = serializers.CharField(source='patient.user.get_full_name', read_only=True)
    patient_email = serializers.EmailField(source='patient.user.email', read_only=True)
    doctor_name = serializers.CharField(source='doctor.user.get_full_name', read_only=True)
    patient = serializers.SerializerMethodField(read_only=True)
    
    class Meta:
        model = Appointment
        fields = ['id', 'patient', 'patient_name', 'patient_email', 'doctor', 
                  'doctor_name', 'appointment_date', 'appointment_time', 
                  'appointment_type', 'status', 'notes', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_patient(self, obj):
        return {
            'first_name': obj.patient.user.first_name,
            'last_name': obj.patient.user.last_name,
            'email': obj.patient.user.email
        }


class AppointmentCreateSerializer(serializers.ModelSerializer):
    """Serializer pour créer un rendez-vous"""
    patient_id = serializers.IntegerField(write_only=True, required=True)
    
    class Meta:
        model = Appointment
        fields = ['patient_id', 'appointment_date', 'appointment_time', 
                  'appointment_type', 'notes']
    
    def validate_patient_id(self, value):
        """Valider que le patient existe"""
        try:
            Patient.objects.get(pk=value)
        except Patient.DoesNotExist:
            raise serializers.ValidationError("Patient non trouvé")
        return value


class PatientNoteSerializer(serializers.ModelSerializer):
    """Serializer pour les notes patient"""
    doctor_name = serializers.CharField(source='doctor.user.get_full_name', read_only=True)
    patient_name = serializers.CharField(source='patient.user.get_full_name', read_only=True)
    
    class Meta:
        model = PatientNote
        fields = ['id', 'patient', 'patient_name', 'doctor', 'doctor_name', 
                  'title', 'content', 'created_at', 'updated_at']
        read_only_fields = ['id', 'doctor', 'doctor_name', 'patient_name', 
                           'created_at', 'updated_at']


class PatientNoteCreateSerializer(serializers.ModelSerializer):
    """Serializer pour créer une note patient"""
    patient_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = PatientNote
        fields = ['patient_id', 'title', 'content']


class MessageSerializer(serializers.ModelSerializer):
    """Serializer pour les messages"""
    user_name = serializers.SerializerMethodField()
    is_current_user = serializers.SerializerMethodField()
    
    class Meta:
        model = Message
        fields = ['id', 'value', 'date', 'user', 'user_name', 'room', 'is_current_user']
        read_only_fields = ['id', 'date', 'user_name', 'is_current_user']
    
    def get_user_name(self, obj):
        if obj.user:
            return obj.user.get_full_name() or obj.user.username
        return 'Anonyme'
    
    def get_is_current_user(self, obj):
        request = self.context.get('request')
        if request and obj.user:
            return obj.user.id == request.user.id
        return False


class MessageCreateSerializer(serializers.ModelSerializer):
    """Serializer pour créer un message"""
    class Meta:
        model = Message
        fields = ['value', 'room']


class RoomSerializer(serializers.ModelSerializer):
    """Serializer pour les salles de discussion"""
    patient_name = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    other_user = serializers.SerializerMethodField()
    
    class Meta:
        model = Room
        fields = ['id', 'name', 'patient_room', 'doctor_room', 
                  'patient_name', 'doctor_name', 'last_message', 
                  'unread_count', 'other_user']
        read_only_fields = ['id']
    
    def get_patient_name(self, obj):
        if obj.patient_room:
            return obj.patient_room.get_full_name() or obj.patient_room.username
        return ''
    
    def get_doctor_name(self, obj):
        if obj.doctor_room:
            return obj.doctor_room.get_full_name() or obj.doctor_room.username
        return ''
    
    def get_last_message(self, obj):
        last_msg = obj.message_set.order_by('-date').first()
        if last_msg:
            return {
                'value': last_msg.value[:50] + '...' if len(last_msg.value) > 50 else last_msg.value,
                'date': last_msg.date,
                'user_name': last_msg.user.get_full_name() if last_msg.user else 'Anonyme'
            }
        return None
    
    def get_unread_count(self, obj):
        # Cette fonctionnalité peut être améliorée avec un système de lecture
        return 0
    
    def get_other_user(self, obj):
        request = self.context.get('request')
        if not request:
            return None
        
        current_user = request.user
        if obj.patient_room and obj.patient_room.id == current_user.id:
            # User is patient, return doctor info
            if obj.doctor_room:
                return {
                    'id': obj.doctor_room.id,
                    'name': obj.doctor_room.get_full_name() or obj.doctor_room.username,
                    'user_type': obj.doctor_room.user_type
                }
        elif obj.doctor_room and obj.doctor_room.id == current_user.id:
            # User is doctor, return patient info
            if obj.patient_room:
                return {
                    'id': obj.patient_room.id,
                    'name': obj.patient_room.get_full_name() or obj.patient_room.username,
                    'user_type': obj.patient_room.user_type
                }
        return None


class RoomCreateSerializer(serializers.Serializer):
    """Serializer pour créer ou obtenir une salle de discussion"""
    other_user_id = serializers.IntegerField()
    
    def validate_other_user_id(self, value):
        try:
            User.objects.get(id=value)
        except User.DoesNotExist:
            raise serializers.ValidationError("L'utilisateur n'existe pas.")
        return value    
    def create(self, validated_data):
        patient_id = validated_data.pop('patient_id')
        try:
            patient = Patient.objects.get(pk=patient_id)
        except Patient.DoesNotExist:
            raise serializers.ValidationError({'patient_id': 'Patient non trouvé'})
        
        # Le docteur sera ajouté dans la vue
        return Appointment.objects.create(patient=patient, **validated_data)


class PatientDetailSerializer(serializers.ModelSerializer):
    """Serializer détaillé pour les patients avec données médicales"""
    id = serializers.SerializerMethodField()
    user = UserSerializer(read_only=True)
    telephone = serializers.SerializerMethodField()
    latest_glucose = serializers.SerializerMethodField()
    risk_level = serializers.SerializerMethodField()
    
    class Meta:
        model = Patient
        fields = ['id', 'user', 'telephone', 'date_naissance', 'genre', 
                  'taille', 'poids', 'latest_glucose', 'risk_level']
    
    def get_id(self, obj):
        # Patient uses user as primary key, so obj.pk == obj.user.id
        return obj.pk
    
    def get_telephone(self, obj):
        # Retourner le téléphone depuis le modèle User ou une valeur par défaut
        return getattr(obj.user, 'phone', 'Non renseigné')
    
    def get_latest_glucose(self, obj):
        latest = MesureGlycemie.objects.filter(user=obj.user).order_by('-date_mesure').first()
        return latest.valeur if latest else None
    
    def get_risk_level(self, obj):
        # Calcul simple du niveau de risque basé sur la dernière glycémie
        latest = MesureGlycemie.objects.filter(user=obj.user).order_by('-date_mesure').first()
        if not latest:
            return None
        if latest.valeur > 140:
            return 'high'
        elif latest.valeur < 70:
            return 'medium'
        return 'low'
