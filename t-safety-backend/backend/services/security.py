from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from models import User

def roles_required(*roles):
    """
    Decorator to restrict access to specific roles.
    Example: @roles_required('admin')
    """
    def wrapper(fn):
        @wraps(fn)
        def decorated_view(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            
            if not user or user.role not in roles:
                return jsonify({
                    'success': False, 
                    'error': 'Access denied. Insufficient permissions.'
                }), 403
            
            return fn(*args, **kwargs)
        return decorated_view
    return wrapper

def sanitize_input(data):
    """
    Basic input sanitization to prevent common injection attacks.
    In a real app, use a proper library like bleach or marshmallow schemas.
    """
    if isinstance(data, str):
        # Very basic escaping
        return data.strip().replace("<", "&lt;").replace(">", "&gt;")
    if isinstance(data, dict):
        return {k: sanitize_input(v) for k, v in data.items()}
    if isinstance(data, list):
        return [sanitize_input(i) for i in data]
    return data
