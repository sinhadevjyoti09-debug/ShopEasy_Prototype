"""
CORS and Authentication Middleware for ShopEasy.
"""
from django.http import JsonResponse
from django.contrib.auth.models import User
from django.core import signing
import json


class CORSMiddleware:
    """
    Handles Cross-Origin Resource Sharing (CORS) headers.
    Allows the frontend (served on a different port) to make API calls.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Handle preflight OPTIONS requests
        if request.method == 'OPTIONS':
            response = JsonResponse({'status': 'ok'})
        else:
            response = self.get_response(request)

        # Add CORS headers to every response
        response['Access-Control-Allow-Origin'] = '*'
        response['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
        response['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        response['Access-Control-Max-Age'] = '86400'

        return response


def generate_token(user):
    """Generate a signed token for the user."""
    return signing.dumps({
        'user_id': user.id,
        'email': user.email,
    })


def verify_token(token):
    """Verify a signed token and return the user."""
    try:
        data = signing.loads(token, max_age=86400 * 7)  # 7 days expiry
        user = User.objects.get(id=data['user_id'])
        return user
    except (signing.BadSignature, User.DoesNotExist, KeyError):
        return None


def get_authenticated_user(request):
    """Extract and verify the user from the Authorization header."""
    auth_header = request.META.get('HTTP_AUTHORIZATION', '')
    if auth_header.startswith('Bearer '):
        token = auth_header[7:]
        return verify_token(token)
    return None


def login_required_api(view_func):
    """Decorator to require authentication for API views."""
    def wrapper(request, *args, **kwargs):
        user = get_authenticated_user(request)
        if user is None:
            return JsonResponse({'error': 'Authentication required'}, status=401)
        request.auth_user = user
        return view_func(request, *args, **kwargs)
    return wrapper


def admin_required_api(view_func):
    """Decorator to require admin privileges for API views."""
    def wrapper(request, *args, **kwargs):
        user = get_authenticated_user(request)
        if user is None:
            return JsonResponse({'error': 'Authentication required'}, status=401)
        if not user.is_staff:
            return JsonResponse({'error': 'Admin access required'}, status=403)
        request.auth_user = user
        return view_func(request, *args, **kwargs)
    return wrapper
