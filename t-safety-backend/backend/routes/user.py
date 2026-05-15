from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, EmergencyContact, Payment

user_bp = Blueprint('user', __name__)

@user_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_user_profile():
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if not user: return jsonify({'success': False, 'error': 'User not found'}), 404
        
        contacts = EmergencyContact.query.filter_by(user_id=user_id).all()
        payments = Payment.query.filter_by(user_id=user_id, status='completed').all()
        
        return jsonify({
            'success': True,
            'user': {
                'id': user.id,
                'name': user.name,
                'email': user.email,
                'phone': user.phone,
                'country': user.country,
                'countryName': user.country_name,
                'phonePrefix': user.phone_prefix,
                'currency': user.currency,
                'isPaid': user.is_paid,
                'subscriptionStatus': user.subscription_status,
                'emergencyContacts': [{
                    'id': c.id, 
                    'name': c.name, 
                    'phone': c.phone, 
                    'email': c.email, 
                    'relationship': c.relationship,
                    'addedAt': c.created_at.isoformat()
                } for c in contacts],
                'paymentHistory': [{
                    'id': p.id, 
                    'transactionId': p.transaction_id, 
                    'amount': p.amount, 
                    'currency': p.currency,
                    'planType': p.plan_type,
                    'date': p.completed_at.isoformat() if p.completed_at else None
                } for p in payments],
                'joinedAt': user.created_at.isoformat()
            }
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
