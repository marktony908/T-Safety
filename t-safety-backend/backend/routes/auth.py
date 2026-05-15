import pyotp
import qrcode
import io
import base64
from flask import Blueprint, request, jsonify, make_response
from flask_jwt_extended import (
    create_access_token, create_refresh_token, jwt_required, 
    get_jwt_identity, set_access_cookies, set_refresh_cookies, unset_jwt_cookies
)
from datetime import datetime, timedelta
import random
import os
import zxcvbn
from models import db, User, EmergencyContact, Payment
from services.notifications import send_sms, send_email
from extensions import limiter, bcrypt

auth_bp = Blueprint('auth', __name__)

def validate_password_strength(password):
    results = zxcvbn.zxcvbn(password)
    if results['score'] < 3:
        return False, "Password is too weak. Please use a stronger password with a mix of characters."
    return True, ""

@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        required_fields = ['name', 'email', 'phone', 'country', 'countryName', 'phonePrefix', 'currency', 'password']
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'{field} is required'}), 400
        
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'success': False, 'error': 'Email already registered'}), 400
        
        is_strong, msg = validate_password_strength(data['password'])
        if not is_strong:
            return jsonify({'success': False, 'error': msg}), 400
        
        otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
        otp_expiry = datetime.utcnow() + timedelta(minutes=10)
        
        user = User(
            name=data['name'],
            email=data['email'],
            phone=data['phone'],
            country=data['country'],
            country_name=data['countryName'],
            phone_prefix=data['phonePrefix'],
            currency=data['currency'],
            password_hash=bcrypt.generate_password_hash(data['password']).decode('utf-8'),
            otp_code=otp,
            otp_expiry=otp_expiry,
            is_email_verified=False
        )
        
        db.session.add(user)
        db.session.commit()
        
        sms_body = f"Hello {user.name}, your T-Safety verification code is: {otp}. Valid for 10 minutes."
        # send_sms(user.phone, sms_body)
        
        email_subject = "Verify your T-Safety Account"
        email_body = f"""
        <h1>Welcome to T-Safety</h1>
        <p>Hello {user.name},</p>
        <p>Your verification code is: <strong>{otp}</strong></p>
        <p>This code is valid for 10 minutes.</p>
        """
        send_email(user.email, email_subject, email_body)
        
        return jsonify({
            'success': True,
            'message': 'Registration successful. Please verify your email.',
            'email': user.email
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@auth_bp.route('/verify-email', methods=['POST'])
def verify_email():
    try:
        data = request.get_json()
        email = data.get('email')
        otp = data.get('otp')
        
        if not email or not otp:
            return jsonify({'success': False, 'error': 'Email and OTP are required'}), 400
            
        user = User.query.filter_by(email=email).first()
        if not user: return jsonify({'success': False, 'error': 'User not found'}), 404
        if user.is_email_verified: return jsonify({'success': True, 'message': 'Email already verified'}), 200
        if user.otp_code != otp: return jsonify({'success': False, 'error': 'Invalid OTP'}), 400
        if user.otp_expiry < datetime.utcnow(): return jsonify({'success': False, 'error': 'OTP expired'}), 400
            
        user.is_email_verified = True
        user.otp_code = None
        user.otp_expiry = None
        db.session.commit()
        
        access_token = create_access_token(identity=user.id)
        return jsonify({
            'success': True,
            'message': 'Email verified successfully',
            'token': access_token,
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
                'emergencyContacts': [],
                'paymentHistory': [],
                'joinedAt': user.created_at.isoformat()
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@auth_bp.route('/login', methods=['POST'])
@limiter.limit("5 per minute")
def login():
    try:
        data = request.get_json()
        if not data.get('email') or not data.get('password'):
            return jsonify({'success': False, 'error': 'Email and password are required'}), 400
        
        user = User.query.filter_by(email=data['email']).first()
        if not user or not bcrypt.check_password_hash(user.password_hash, data['password']):
            return jsonify({'success': False, 'error': 'Invalid credentials'}), 401
            
        if not user.is_email_verified:
            if os.getenv("DEV_MODE") == "true":
                # Bypass verification in development
                pass
            else:
                otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
                user.otp_code = otp
                user.otp_expiry = datetime.utcnow() + timedelta(minutes=10)
                db.session.commit()
                
                email_subject = "Verify your T-Safety Account"
                email_body = f"Hello {user.name}, please verify your account. Your code is: {otp}"
                send_email(user.email, email_subject, email_body)
                
                return jsonify({
                    'success': False,
                    'error': 'Email not verified', 
                    'message': 'Please verify your email before logging in',
                    'requireVerification': True, 
                    'email': user.email
                }), 403
        
        if user.mfa_enabled:
            return jsonify({
                'success': True,
                'requiresMFA': True,
                'email': user.email,
                'message': 'MFA token required'
            }), 200

        access_token = create_access_token(identity=user.id)
        refresh_token = create_refresh_token(identity=user.id)
        
        # Get emergency contacts and payments
        from models import EmergencyContact, Payment
        contacts = EmergencyContact.query.filter_by(user_id=user.id).all()
        payments = Payment.query.filter_by(user_id=user.id, status='completed').all()
        
        response = make_response(jsonify({
            'success': True,
            'message': 'Login successful',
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
                    'id': c.id, 'name': c.name, 'phone': c.phone, 'email': c.email, 'relationship': c.relationship
                } for c in contacts],
                'paymentHistory': [{
                    'id': p.id, 'transactionId': p.transaction_id, 'amount': p.amount, 'currency': p.currency, 'planType': p.plan_type, 'date': p.completed_at.isoformat() if p.completed_at else None
                } for p in payments],
                'joinedAt': user.created_at.isoformat()
            }
        }))
        
        set_access_cookies(response, access_token)
        set_refresh_cookies(response, refresh_token)
        return response, 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@auth_bp.route('/resend-otp', methods=['POST'])
def resend_otp():
    try:
        data = request.get_json()
        email = data.get('email')
        if not email: return jsonify({'success': False, 'error': 'Email is required'}), 400
            
        user = User.query.filter_by(email=email).first()
        if not user: return jsonify({'success': False, 'error': 'User not found'}), 404
        if user.is_email_verified: return jsonify({'success': False, 'message': 'Email already verified'}), 400
            
        otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
        user.otp_code = otp
        user.otp_expiry = datetime.utcnow() + timedelta(minutes=10)
        db.session.commit()
        
        send_email(user.email, "New T-Safety Verification Code", f"Hello {user.name}, your new T-Safety verification code is: {otp}. Valid for 10 minutes.")
        return jsonify({
            'success': True,
            'message': 'OTP resent successfully'
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@auth_bp.route('/verify-email-link', methods=['GET'])
def verify_email_link():
    try:
        email = request.args.get('email')
        otp = request.args.get('otp')
        
        if not email or not otp:
            return "Email and OTP are required", 400
            
        user = User.query.filter_by(email=email).first()
        if not user: return "User not found", 404
        if user.is_email_verified: return "Email already verified", 200
        if user.otp_code != otp: return "Invalid OTP", 400
        if user.otp_expiry < datetime.utcnow(): return "OTP expired", 400
            
        user.is_email_verified = True
        user.otp_code = None
        user.otp_expiry = None
        db.session.commit()
        
        return "Email verified successfully. You can now log in.", 200
    except Exception as e:
        return str(e), 500

@auth_bp.route('/mfa/setup', methods=['POST'])
@jwt_required()
def setup_mfa():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if user.mfa_enabled:
        return jsonify({'success': False, 'error': 'MFA already enabled'}), 400
    
    if not user.mfa_secret:
        user.mfa_secret = pyotp.random_base32()
        db.session.commit()
    
    totp = pyotp.TOTP(user.mfa_secret)
    provisioning_url = totp.provisioning_uri(name=user.email, issuer_name="T-Safety")
    
    # Generate QR Code
    img = qrcode.make(provisioning_url)
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode()
    
    return jsonify({
        'success': True,
        'secret': user.mfa_secret,
        'qr_code': f"data:image/png;base64,{img_str}"
    }), 200

@auth_bp.route('/mfa/verify', methods=['POST'])
@jwt_required()
def verify_mfa():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    data = request.get_json()
    token = data.get('token')
    
    if not token:
        return jsonify({'success': False, 'error': 'Token is required'}), 400
        
    totp = pyotp.TOTP(user.mfa_secret)
    if totp.verify(token):
        user.mfa_enabled = True
        db.session.commit()
        return jsonify({'success': True, 'message': 'MFA enabled successfully'}), 200
    else:
        return jsonify({'success': False, 'error': 'Invalid token'}), 400

@auth_bp.route('/mfa/validate', methods=['POST'])
@limiter.limit("5 per minute")
def validate_mfa():
    data = request.get_json()
    email = data.get('email')
    token = data.get('token')
    password = data.get('password') # To re-verify user identity
    
    if not email or not token or not password:
        return jsonify({'success': False, 'error': 'Email, token and password are required'}), 400
        
    user = User.query.filter_by(email=email).first()
    if not user or not bcrypt.check_password_hash(user.password_hash, password):
        return jsonify({'success': False, 'error': 'Invalid credentials'}), 401
        
    if not user.mfa_enabled:
        return jsonify({'success': False, 'error': 'MFA not enabled for this user'}), 400
        
    totp = pyotp.TOTP(user.mfa_secret)
    if totp.verify(token):
        access_token = create_access_token(identity=user.id)
        refresh_token = create_refresh_token(identity=user.id)
        
        from models import EmergencyContact, Payment
        contacts = EmergencyContact.query.filter_by(user_id=user.id).all()
        payments = Payment.query.filter_by(user_id=user.id, status='completed').all()
        
        response = make_response(jsonify({
            'success': True,
            'message': 'MFA validated successfully',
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
                    'id': c.id, 'name': c.name, 'phone': c.phone, 'email': c.email, 'relationship': c.relationship
                } for c in contacts],
                'paymentHistory': [{
                    'id': p.id, 'transactionId': p.transaction_id, 'amount': p.amount, 'currency': p.currency, 'planType': p.plan_type, 'date': p.completed_at.isoformat() if p.completed_at else None
                } for p in payments],
                'joinedAt': user.created_at.isoformat()
            }
        }))
        
        set_access_cookies(response, access_token)
        set_refresh_cookies(response, refresh_token)
        return response, 200
    else:
        return jsonify({'success': False, 'error': 'Invalid MFA token'}), 401

@auth_bp.route('/logout', methods=['POST'])
def logout():
    response = make_response(jsonify({'success': True, 'message': 'Logged out successfully'}))
    unset_jwt_cookies(response)
    return response, 200

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    user_id = get_jwt_identity()
    access_token = create_access_token(identity=user_id)
    response = make_response(jsonify({'success': True}))
    set_access_cookies(response, access_token)
    return response, 200
