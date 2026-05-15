from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, User, EmergencyContact
from services.notifications import send_email

emergency_bp = Blueprint('emergency', __name__)

@emergency_bp.route('', methods=['GET'])
@jwt_required()
def get_emergency_contacts():
    try:
        user_id = get_jwt_identity()
        contacts = EmergencyContact.query.filter_by(user_id=user_id).all()
        return jsonify({
            'contacts': [{
                'id': contact.id,
                'name': contact.name,
                'phone': contact.phone,
                'email': contact.email,
                'relationship': contact.relationship,
                'addedAt': contact.created_at.isoformat()
            } for contact in contacts]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@emergency_bp.route('', methods=['POST'])
@jwt_required()
def add_emergency_contact():
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if not user.is_paid:
            return jsonify({'error': 'Payment required to add emergency contacts'}), 403
        
        data = request.get_json()
        required_fields = ['name', 'phone', 'email', 'relationship']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'{field} is required'}), 400
        
        contact = EmergencyContact(
            user_id=user_id,
            name=data['name'],
            phone=data['phone'],
            email=data['email'],
            relationship=data['relationship']
        )
        db.session.add(contact)
        db.session.commit()
        
        # Email subject/body logic...
        send_email(data['email'], "You've been added as an Emergency Contact", f"Hello {data['name']}, you've been added by {user.name}.")
        
        return jsonify({'message': 'Emergency contact added successfully', 'contact': { 'id': contact.id, 'name': contact.name }}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@emergency_bp.route('/<int:contact_id>', methods=['PUT', 'DELETE'])
@jwt_required()
def handle_contact(contact_id):
    user_id = get_jwt_identity()
    contact = EmergencyContact.query.filter_by(id=contact_id, user_id=user_id).first()
    if not contact: return jsonify({'error': 'Contact not found'}), 404
    
    if request.method == 'DELETE':
        db.session.delete(contact)
        db.session.commit()
        return jsonify({'message': 'Contact deleted successfully'}), 200
    
    data = request.get_json()
    contact.name = data.get('name', contact.name)
    contact.phone = data.get('phone', contact.phone)
    contact.email = data.get('email', contact.email)
    contact.relationship = data.get('relationship', contact.relationship)
    db.session.commit()
    return jsonify({'message': 'Contact updated successfully'}), 200
