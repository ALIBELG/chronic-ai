from django.db import models
from datetime import datetime

from django.contrib.auth.models import AbstractUser

class User(AbstractUser): 
    USER_TYPE_CHOICES = (
        ('patient', 'Patient'),
        ('doctor', 'Doctor'),
        ('admin', 'Administrator'),
    )
    user_type = models.CharField(max_length=10, choices=USER_TYPE_CHOICES, default='patient')
    stream_chat_token = models.CharField(max_length=255, blank=True, null=True)
    profile_picture = models.ImageField(upload_to='profile_pictures/', blank=True, null=True)

    def __str__(self):
        return self.username

class Patient(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True)
    date_naissance = models.DateField(null=True, blank=True, verbose_name="Date de naissance")
    genre = models.CharField(
        max_length=30,
        verbose_name="Genre",
        choices=[
            ('homme', 'Homme'),
            ('femme', 'Femme'),
            ('non-specifie', 'Non spécifié'),  # Ou "Non spécifié"
        ],
    )
    taille = models.FloatField(null=True, blank=True, verbose_name="Taille (en cm)")
    poids = models.FloatField(null=True, blank=True, verbose_name="Poids (en kg)")
    def __str__(self):
        return self.user.username

class Doctor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True)
    specialization = models.CharField(max_length=255)
    license_number = models.CharField(max_length=50)
    def __str__(self):
        return "DR "+self.user.username
    
class Ville(models.Model):
    nom = models.CharField(max_length=100, verbose_name="Nom de la ville")
    def __str__(self):
        return self.nom
    
    
class Quartier(models.Model):
    nom_quartier = models.CharField(max_length=100, verbose_name="Nom du quartier")
    ville = models.ForeignKey(Ville, on_delete=models.CASCADE, related_name="quartiers", verbose_name="Ville")
    def __str__(self):
        return f"{self.nom_quartier} ({self.ville.nom})"
    
    
class ChatMessage(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    message = models.TextField()
    response = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Chat by {self.user.username} at {self.created_at}" 
    
    
class MesureGlycemie (models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    valeur = models.FloatField()
    date_mesure  = models.DateTimeField(default=datetime.now)
    
    def __str__(self):  
        return f"Suivi Glycémie : {self.valeur} mmol/L le {self.date_mesure.strftime('%d-%m-%Y %H:%M')}"  
    
class Room(models.Model):
    name = models.CharField(max_length=2000)
    patient_room = models.ForeignKey(User, on_delete=models.CASCADE,related_name='rooms_as_patient', null=True, blank=True )
    doctor_room = models.ForeignKey(User, on_delete=models.CASCADE,related_name='rooms_as_doctor', null=True, blank=True)
    
class Message(models.Model):
    value = models.CharField(max_length=1000000)
    date = models.DateTimeField(default=datetime.now , blank= True) 
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    room = models.ForeignKey(Room, on_delete=models.CASCADE, null=True, blank=True)
    is_read = models.BooleanField(default=False)


class Article(models.Model):
    title = models.CharField(max_length=255, verbose_name="Titre")
    content = models.TextField(verbose_name="Contenu")
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='articles')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return self.title


class Appointment(models.Model):
    STATUS_CHOICES = (
        ('pending', 'En attente'),
        ('confirmed', 'Confirmé'),
        ('completed', 'Terminé'),
        ('cancelled', 'Annulé'),
    )
    
    TYPE_CHOICES = (
        ('consultation', 'Consultation'),
        ('suivi', 'Suivi'),
        ('urgence', 'Urgence'),
    )
    
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='appointments')
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='appointments')
    appointment_date = models.DateField(verbose_name="Date du rendez-vous")
    appointment_time = models.TimeField(verbose_name="Heure du rendez-vous")
    appointment_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='consultation')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True, null=True, verbose_name="Notes")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-appointment_date', '-appointment_time']
    
    def __str__(self):
        return f"RDV {self.patient.user.get_full_name()} - Dr. {self.doctor.user.get_full_name()} le {self.appointment_date}"


class PatientNote(models.Model):
    """Modèle pour les notes sur les patients"""
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='notes')
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='patient_notes')
    title = models.CharField(max_length=200, verbose_name="Titre")
    content = models.TextField(verbose_name="Contenu")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Note de Dr. {self.doctor.user.get_full_name()} pour {self.patient.user.get_full_name()}"

class Pharmacy(models.Model):
    name = models.CharField(max_length=255, verbose_name="Nom de la pharmacie")
    address = models.TextField(verbose_name="Adresse")
    phone = models.CharField(max_length=50, blank=True, null=True, verbose_name="Téléphone")
    ville = models.ForeignKey(Ville, on_delete=models.CASCADE, related_name='pharmacies')
    quartier = models.ForeignKey(Quartier, on_delete=models.CASCADE, related_name='pharmacies', null=True, blank=True)
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    google_maps_url = models.URLField(max_length=500, blank=True, null=True)
    duty_type = models.CharField(max_length=20, choices=[('jour', 'Garde de Jour'), ('nuit', 'Garde de Nuit')], default='jour')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name
