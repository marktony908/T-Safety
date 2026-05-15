from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
import json
from models import db, User, LocationShare, EmergencyContact
from services.notifications import send_email, send_sms

location_bp = Blueprint('location', __name__)

@location_bp.route('/share', methods=['POST'])
@jwt_required()
def share_location():
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if not user.is_paid:
            return jsonify({'error': 'Payment required to share location'}), 403
        
        data = request.get_json()
        contact_ids = data.get('contactIds', [])
        message_body = data.get('message', 'Location shared via T-Safety')
        
        location = LocationShare(
            user_id=user_id,
            latitude=data['latitude'],
            longitude=data['longitude'],
            address=data.get('address'),
            shared_with=json.dumps(contact_ids),
            message=message_body
        )
        db.session.add(location)
        db.session.commit()
        
        # SMS/Email notification logic for contacts
        contacts = EmergencyContact.query.filter(EmergencyContact.id.in_(contact_ids)).all()
        
        notification_message = f"🚨 T-Safety Alert from {user.name}: {message_body}. Location: https://www.google.com/maps?q={data['latitude']},{data['longitude']}"
        
        for contact in contacts:
            if contact.email:
                send_email(contact.email, f"T-Safety Alert: {user.name}", notification_message)
            if contact.phone:
                send_sms(contact.phone, notification_message)
                
        return jsonify({'message': 'Location shared successfully and contacts notified'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
