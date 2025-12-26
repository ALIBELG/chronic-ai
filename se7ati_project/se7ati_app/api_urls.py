from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)
from .api_views import (
    RegisterView, UserProfileView, change_password, upload_profile_picture,
    start_video_call,
    PatientViewSet, DoctorViewSet,
    MesureGlycemieViewSet,
    VilleViewSet, QuartierViewSet,
    assess_diabetes_risk, predict_diabetes_ml, search_pharmacies,
    doctor_stats, doctor_appointments, doctor_patients, doctor_alerts,
    ArticleViewSet, AppointmentViewSet,
    RoomViewSet, MessageViewSet,
    create_appointment_api, patient_appointments_api,
    create_patient_note, get_patient_notes, get_patient_profile,
    get_user_conversations, get_room_messages, send_message, create_or_get_room,
    list_doctors,
    admin_dashboard_stats, admin_list_patients, admin_list_doctors,
    admin_list_appointments, admin_delete_user, admin_toggle_user_status
)
from .views import clear_chat_history

# Créer un routeur pour les ViewSets
router = DefaultRouter()
router.register(r'patients', PatientViewSet, basename='patient')
router.register(r'doctors', DoctorViewSet, basename='doctor')
router.register(r'glucose-measures', MesureGlycemieViewSet, basename='glucose-measure')
router.register(r'villes', VilleViewSet, basename='ville')
router.register(r'quartiers', QuartierViewSet, basename='quartier')
router.register(r'articles', ArticleViewSet, basename='article')
router.register(r'appointments', AppointmentViewSet, basename='appointment')
router.register(r'rooms', RoomViewSet, basename='room')
router.register(r'messages', MessageViewSet, basename='message')

urlpatterns = [
    # Authentication endpoints
    path('auth/register/', RegisterView.as_view(), name='api-register'),
    path('auth/login/', TokenObtainPairView.as_view(), name='api-login'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='api-token-refresh'),
    path('auth/token/verify/', TokenVerifyView.as_view(), name='api-token-verify'),
    
    # User profile
    path('auth/profile/', UserProfileView.as_view(), name='api-profile'),
    path('auth/change-password/', change_password, name='api-change-password'),
    path('auth/upload-profile-picture/', upload_profile_picture, name='api-upload-profile-picture'),
    
    # Video call
    path('start-video-call/', start_video_call, name='api-start-video-call'),
    
    # Diabetes risk assessment
    path('diabetes/assess/', assess_diabetes_risk, name='api-diabetes-assess'),
    path('predict-diabetes/', predict_diabetes_ml, name='api-predict-diabetes'),
    path('pharmacies/search/', search_pharmacies, name='api-search-pharmacies'),
    
    # Doctor dashboard endpoints
    path('doctor/stats/', doctor_stats, name='api-doctor-stats'),
    path('doctor/appointments/', doctor_appointments, name='api-doctor-appointments'),
    path('doctor/patients/', doctor_patients, name='api-doctor-patients'),
    path('doctor/alerts/', doctor_alerts, name='api-doctor-alerts'),
    
    # Appointments
    path('appointments/create/', create_appointment_api, name='api-create-appointment'),
    path('patient/appointments/', patient_appointments_api, name='api-patient-appointments'),
    
    # Patient Notes
    path('patient-notes/create/', create_patient_note, name='api-create-patient-note'),
    path('patient-notes/<int:patient_id>/', get_patient_notes, name='api-get-patient-notes'),
    path('patient/profile/<int:patient_id>/', get_patient_profile, name='api-patient-profile'),
    
    # AI Assistant
    path('clear-chat/', clear_chat_history, name='api-clear-chat'),

    # Messaging APIs
    path('conversations/', get_user_conversations, name='api-conversations'),
    path('conversations/<int:room_id>/messages/', get_room_messages, name='api-room-messages'),
    path('messages/send/', send_message, name='api-send-message'),
    path('conversations/create/', create_or_get_room, name='api-create-room'),
    path('doctors/list/', list_doctors, name='api-list-doctors'),
    
    # Admin APIs
    path('admin/stats/', admin_dashboard_stats, name='api-admin-stats'),
    path('admin/patients/', admin_list_patients, name='api-admin-patients'),
    path('admin/doctors/', admin_list_doctors, name='api-admin-doctors'),
    path('admin/appointments/', admin_list_appointments, name='api-admin-appointments'),
    path('admin/users/<int:user_id>/delete/', admin_delete_user, name='api-admin-delete-user'),
    path('admin/users/<int:user_id>/toggle-status/', admin_toggle_user_status, name='api-admin-toggle-status'),
    
    # Include router URLs
    path('', include(router.urls)),
]

