@csrf_exempt
def clear_chat_history(request):
    if request.method == 'POST':
        # Authentication is handled via JWT or session
        if request.user.is_authenticated:
            try:
                # Delete all messages for this user
                deleted_count, _ = ChatMessage.objects.filter(user=request.user).delete()
                print(f"[CHAT_BOT] Cleared {deleted_count} messages for user {request.user.username}")
                return JsonResponse({'message': 'History cleared successfully', 'count': deleted_count})
            except Exception as e:
                print(f"[CHAT_BOT] Error clearing history: {e}")
                return JsonResponse({'error': str(e)}, status=500)
        else:
             # Handle JWT auth manually if needed, similar to chat_bot
            try:
                jwt_auth = JWTAuthentication()
                user_auth = jwt_auth.authenticate(request)
                if user_auth:
                    user, _ = user_auth
                    deleted_count, _ = ChatMessage.objects.filter(user=user).delete()
                    return JsonResponse({'message': 'History cleared', 'count': deleted_count})
            except:
                pass
            return JsonResponse({'error': 'Authentication required'}, status=401)
    return JsonResponse({'error': 'Method not allowed'}, status=405)
