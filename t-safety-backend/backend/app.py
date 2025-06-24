from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_cors import CORS
from flask_jwt_extended import JWTManager, jwt_required, create_access_token, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
import requests
import base64
import json
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import smtplib

load_dotenv()

app = Flask(__name__)

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///tsafety.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=30)

# Initialize extensions
db = SQLAlchemy(app)
migrate = Migrate(app, db)
jwt = JWTManager(app)

# Configure CORS for frontend
CORS(app, origins=['http://localhost:5173', 'http://127.0.0.1:5173'], 
     allow_headers=['Content-Type', 'Authorization'],
     methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'])

# Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    country = db.Column(db.String(2), nullable=False)
    country_name = db.Column(db.String(100), nullable=False)
    phone_prefix = db.Column(db.String(10), nullable=False)
    currency = db.Column(db.String(3), nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    is_paid = db.Column(db.Boolean, default=False)
    subscription_status = db.Column(db.String(20), default='pending')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    emergency_contacts = db.relationship('EmergencyContact', backref='user', lazy=True, cascade='all, delete-orphan')
    payments = db.relationship('Payment', backref='user', lazy=True, cascade='all, delete-orphan')
    location_shares = db.relationship('LocationShare', backref='user', lazy=True, cascade='all, delete-orphan')

class EmergencyContact(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    relationship = db.Column(db.String(50), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Payment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    transaction_id = db.Column(db.String(100), unique=True, nullable=False)
    amount = db.Column(db.Float, nullable=False)
    currency = db.Column(db.String(3), nullable=False)
    payment_method = db.Column(db.String(50), nullable=False)
    plan_type = db.Column(db.String(20), nullable=False)  # 'initial' or 'monthly'
    status = db.Column(db.String(20), default='pending')  # 'pending', 'completed', 'failed'
    mpesa_checkout_request_id = db.Column(db.String(100), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)

class LocationShare(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    address = db.Column(db.String(255), nullable=True)
    shared_with = db.Column(db.Text, nullable=False)  # JSON string of contact IDs
    message = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

# Daraja API Configuration
DARAJA_CONSUMER_KEY = os.getenv('DARAJA_CONSUMER_KEY')
DARAJA_CONSUMER_SECRET = os.getenv('DARAJA_CONSUMER_SECRET')
DARAJA_PASSKEY = os.getenv('DARAJA_PASSKEY')
DARAJA_SHORTCODE = os.getenv('DARAJA_SHORTCODE', '174379')
DARAJA_BASE_URL = 'https://sandbox.safaricom.co.ke'

# Email Configuration
SMTP_SERVER = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
SMTP_PORT = int(os.getenv('SMTP_PORT', '587'))
EMAIL_ADDRESS = os.getenv('EMAIL_ADDRESS')
EMAIL_PASSWORD = os.getenv('EMAIL_PASSWORD')

def get_daraja_access_token():
    """Get access token from Daraja API"""
    try:
        api_url = f"{DARAJA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials"
        
        # Create credentials
        credentials = f"{DARAJA_CONSUMER_KEY}:{DARAJA_CONSUMER_SECRET}"
        encoded_credentials = base64.b64encode(credentials.encode()).decode()
        
        headers = {
            'Authorization': f'Basic {encoded_credentials}',
            'Content-Type': 'application/json'
        }
        
        response = requests.get(api_url, headers=headers)
        response.raise_for_status()
        
        return response.json().get('access_token')
    except Exception as e:
        print(f"Error getting Daraja access token: {e}")
        return None

def send_email(to_email, subject, body):
    """Send email notification"""
    try:
        if not EMAIL_ADDRESS or not EMAIL_PASSWORD:
            print("Email credentials not configured")
            return False
            
        msg = MIMEMultipart()
        msg['From'] = EMAIL_ADDRESS
        msg['To'] = to_email
        msg['Subject'] = subject
        
        msg.attach(MIMEText(body, 'html'))
        
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(EMAIL_ADDRESS, EMAIL_PASSWORD)
        text = msg.as_string()
        server.sendmail(EMAIL_ADDRESS, to_email, text)
        server.quit()
        
        return True
    except Exception as e:
        print(f"Error sending email: {e}")
        return False

# Routes

@app.route('/api/auth/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'email', 'phone', 'country', 'countryName', 'phonePrefix', 'currency', 'password']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'{field} is required'}), 400
        
        # Check if user already exists
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Email already registered'}), 400
        
        # Create new user
        user = User(
            name=data['name'],
            email=data['email'],
            phone=data['phone'],
            country=data['country'],
            country_name=data['countryName'],
            phone_prefix=data['phonePrefix'],
            currency=data['currency'],
            password_hash=generate_password_hash(data['password'])
        )
        
        db.session.add(user)
        db.session.commit()
        
        # Create access token
        access_token = create_access_token(identity=user.id)
        
        return jsonify({
            'message': 'User registered successfully',
            'access_token': access_token,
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
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return jsonify({'error': 'Email and password are required'}), 400
        
        user = User.query.filter_by(email=data['email']).first()
        
        if not user or not check_password_hash(user.password_hash, data['password']):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        access_token = create_access_token(identity=user.id)
        
        # Get emergency contacts
        contacts = EmergencyContact.query.filter_by(user_id=user.id).all()
        emergency_contacts = [{
            'id': contact.id,
            'name': contact.name,
            'phone': contact.phone,
            'email': contact.email,
            'relationship': contact.relationship,
            'addedAt': contact.created_at.isoformat()
        } for contact in contacts]
        
        # Get payment history
        payments = Payment.query.filter_by(user_id=user.id, status='completed').all()
        payment_history = [{
            'id': payment.id,
            'transactionId': payment.transaction_id,
            'amount': payment.amount,
            'currency': payment.currency,
            'planType': payment.plan_type,
            'date': payment.completed_at.isoformat() if payment.completed_at else None
        } for payment in payments]
        
        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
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
                'emergencyContacts': emergency_contacts,
                'paymentHistory': payment_history,
                'joinedAt': user.created_at.isoformat()
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/emergency-contacts', methods=['GET'])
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

@app.route('/api/emergency-contacts', methods=['POST'])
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
        
        # Send email notification to the contact
        email_subject = "You've been added as an Emergency Contact on T-Safety"
        email_body = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #10b981; text-align: center;">T-Safety Emergency Contact Notification</h2>
                <p>Hello <strong>{data['name']}</strong>,</p>
                <p>You have been added as an emergency contact by <strong>{user.name}</strong> on T-Safety.</p>
                <p>This means they trust you to be notified in case of emergencies. You can now receive safety alerts and location updates from {user.name} when needed.</p>
                
                <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Your relationship:</strong> {data['relationship']}</p>
                    <p><strong>Added by:</strong> {user.name} ({user.email})</p>
                    <p><strong>Phone:</strong> {user.phone}</p>
                </div>
                
                <p>Thank you for being part of {user.name}'s safety network.</p>
                <br>
                <p style="color: #6b7280;">Best regards,<br><strong>T-Safety Team</strong></p>
                
                <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
                <p style="font-size: 12px; color: #9ca3af; text-align: center;">
                    This is an automated message from T-Safety. Please do not reply to this email.
                </p>
            </div>
        </body>
        </html>
        """
        
        send_email(data['email'], email_subject, email_body)
        
        return jsonify({
            'message': 'Emergency contact added successfully',
            'contact': {
                'id': contact.id,
                'name': contact.name,
                'phone': contact.phone,
                'email': contact.email,
                'relationship': contact.relationship,
                'addedAt': contact.created_at.isoformat()
            }
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/emergency-contacts/<int:contact_id>', methods=['PUT'])
@jwt_required()
def update_emergency_contact(contact_id):
    try:
        user_id = get_jwt_identity()
        contact = EmergencyContact.query.filter_by(id=contact_id, user_id=user_id).first()
        
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404
        
        data = request.get_json()
        
        contact.name = data.get('name', contact.name)
        contact.phone = data.get('phone', contact.phone)
        contact.email = data.get('email', contact.email)
        contact.relationship = data.get('relationship', contact.relationship)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Contact updated successfully',
            'contact': {
                'id': contact.id,
                'name': contact.name,
                'phone': contact.phone,
                'email': contact.email,
                'relationship': contact.relationship,
                'addedAt': contact.created_at.isoformat()
            }
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/emergency-contacts/<int:contact_id>', methods=['DELETE'])
@jwt_required()
def delete_emergency_contact(contact_id):
    try:
        user_id = get_jwt_identity()
        contact = EmergencyContact.query.filter_by(id=contact_id, user_id=user_id).first()
        
        if not contact:
            return jsonify({'error': 'Contact not found'}), 404
        
        db.session.delete(contact)
        db.session.commit()
        
        return jsonify({'message': 'Contact deleted successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/payments/initiate', methods=['POST'])
@jwt_required()
def initiate_payment():
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        data = request.get_json()
        
        required_fields = ['amount', 'currency', 'planType', 'method']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'{field} is required'}), 400
        
        # Create payment record
        payment = Payment(
            user_id=user_id,
            transaction_id=f"TXN{datetime.utcnow().strftime('%Y%m%d%H%M%S')}{user_id}",
            amount=data['amount'],
            currency=data['currency'],
            payment_method=data['method'],
            plan_type=data['planType']
        )
        
        db.session.add(payment)
        db.session.commit()
        
        if data['method'] == 'mpesa':
            # Initiate M-Pesa STK Push
            access_token = get_daraja_access_token()
            
            if not access_token:
                return jsonify({'error': 'Failed to get payment gateway access'}), 500
            
            # STK Push request
            timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
            password = base64.b64encode(f"{DARAJA_SHORTCODE}{DARAJA_PASSKEY}{timestamp}".encode()).decode()
            
            # Clean phone number (remove + and ensure it starts with 254)
            phone_number = data.get('phoneNumber', user.phone).replace('+', '')
            if phone_number.startswith('0'):
                phone_number = '254' + phone_number[1:]
            elif not phone_number.startswith('254'):
                phone_number = '254' + phone_number
            
            stk_push_data = {
                "BusinessShortCode": DARAJA_SHORTCODE,
                "Password": password,
                "Timestamp": timestamp,
                "TransactionType": "CustomerPayBillOnline",
                "Amount": int(data['amount']),
                "PartyA": phone_number,
                "PartyB": DARAJA_SHORTCODE,
                "PhoneNumber": phone_number,
                "CallBackURL": f"http://localhost:5000/api/payments/callback",
                "AccountReference": f"T-Safety-{payment.transaction_id}",
                "TransactionDesc": f"T-Safety {data['planType']} payment"
            }
            
            headers = {
                'Authorization': f'Bearer {access_token}',
                'Content-Type': 'application/json'
            }
            
            response = requests.post(
                f"{DARAJA_BASE_URL}/mpesa/stkpush/v1/processrequest",
                json=stk_push_data,
                headers=headers
            )
            
            if response.status_code == 200:
                response_data = response.json()
                payment.mpesa_checkout_request_id = response_data.get('CheckoutRequestID')
                db.session.commit()
                
                return jsonify({
                    'success': True,
                    'message': 'Payment initiated successfully. Please check your phone for M-Pesa prompt.',
                    'transactionId': payment.transaction_id,
                    'checkoutRequestId': response_data.get('CheckoutRequestID')
                }), 200
            else:
                payment.status = 'failed'
                db.session.commit()
                return jsonify({'error': 'Failed to initiate M-Pesa payment'}), 500
        
        else:
            # For other payment methods, simulate success after 3 seconds
            payment.status = 'completed'
            payment.completed_at = datetime.utcnow()
            
            # Update user payment status
            user.is_paid = True
            user.subscription_status = 'active'
            
            db.session.commit()
            
            # Send confirmation email
            email_subject = "T-Safety Payment Confirmation"
            email_body = f"""
            <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #10b981; text-align: center;">Payment Confirmation - T-Safety</h2>
                    <p>Hello <strong>{user.name}</strong>,</p>
                    <p>Your payment has been successfully processed!</p>
                    
                    <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #10b981; margin-top: 0;">Payment Details</h3>
                        <p><strong>Transaction ID:</strong> {payment.transaction_id}</p>
                        <p><strong>Amount:</strong> {payment.currency} {payment.amount}</p>
                        <p><strong>Plan:</strong> {payment.plan_type.title()}</p>
                        <p><strong>Status:</strong> ✅ Completed</p>
                        <p><strong>Date:</strong> {payment.completed_at.strftime('%Y-%m-%d %H:%M:%S')} UTC</p>
                    </div>
                    
                    <p>🎉 You now have full access to all T-Safety features including:</p>
                    <ul>
                        <li>Emergency contact management</li>
                        <li>Real-time location sharing</li>
                        <li>Safety alerts and notifications</li>
                        <li>24/7 monitoring capabilities</li>
                    </ul>
                    
                    <p>Thank you for choosing T-Safety to keep you and your loved ones safe!</p>
                    <br>
                    <p style="color: #6b7280;">Best regards,<br><strong>T-Safety Team</strong></p>
                    
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
                    <p style="font-size: 12px; color: #9ca3af; text-align: center;">
                        This is an automated confirmation from T-Safety. Keep this email for your records.
                    </p>
                </div>
            </body>
            </html>
            """
            send_email(user.email, email_subject, email_body)
            
            return jsonify({
                'success': True,
                'message': 'Payment completed successfully',
                'transactionId': payment.transaction_id,
                'confirmationMessage': f'Confirmed payment of {payment.currency} {payment.amount} to T-Safety is successful. Transaction ID: {payment.transaction_id}'
            }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/payments/callback', methods=['POST'])
def payment_callback():
    try:
        data = request.get_json()
        print(f"Payment callback received: {data}")
        
        # Process M-Pesa callback
        if 'Body' in data and 'stkCallback' in data['Body']:
            callback_data = data['Body']['stkCallback']
            checkout_request_id = callback_data.get('CheckoutRequestID')
            result_code = callback_data.get('ResultCode')
            
            payment = Payment.query.filter_by(mpesa_checkout_request_id=checkout_request_id).first()
            
            if payment:
                if result_code == 0:  # Success
                    payment.status = 'completed'
                    payment.completed_at = datetime.utcnow()
                    
                    # Update user payment status
                    user = User.query.get(payment.user_id)
                    user.is_paid = True
                    user.subscription_status = 'active'
                    
                    # Send confirmation email
                    email_subject = "T-Safety Payment Confirmation"
                    email_body = f"""
                    <html>
                    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                            <h2 style="color: #10b981; text-align: center;">Payment Confirmation - T-Safety</h2>
                            <p>Hello <strong>{user.name}</strong>,</p>
                            <p>Your M-Pesa payment has been successfully processed!</p>
                            
                            <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                                <h3 style="color: #10b981; margin-top: 0;">Payment Details</h3>
                                <p><strong>Transaction ID:</strong> {payment.transaction_id}</p>
                                <p><strong>Amount:</strong> {payment.currency} {payment.amount}</p>
                                <p><strong>Plan:</strong> {payment.plan_type.title()}</p>
                                <p><strong>Status:</strong> ✅ Completed</p>
                                <p><strong>Payment Method:</strong> M-Pesa</p>
                                <p><strong>Date:</strong> {payment.completed_at.strftime('%Y-%m-%d %H:%M:%S')} UTC</p>
                            </div>
                            
                            <p>🎉 You now have full access to all T-Safety features!</p>
                            <p>Thank you for choosing T-Safety!</p>
                            <br>
                            <p style="color: #6b7280;">Best regards,<br><strong>T-Safety Team</strong></p>
                        </div>
                    </body>
                    </html>
                    """
                    send_email(user.email, email_subject, email_body)
                    
                else:  # Failed
                    payment.status = 'failed'
                
                db.session.commit()
        
        return jsonify({'message': 'Callback processed'}), 200
        
    except Exception as e:
        print(f"Callback error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/location/share', methods=['POST'])
@jwt_required()
def share_location():
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user.is_paid:
            return jsonify({'error': 'Payment required to share location'}), 403
        
        data = request.get_json()
        required_fields = ['latitude', 'longitude', 'contactIds']
        
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'{field} is required'}), 400
        
        # Create location share record
        location_share = LocationShare(
            user_id=user_id,
            latitude=data['latitude'],
            longitude=data['longitude'],
            address=data.get('address', ''),
            shared_with=json.dumps(data['contactIds']),
            message=data.get('message', 'Location shared via T-Safety')
        )
        
        db.session.add(location_share)
        db.session.commit()
        
        # Send location to emergency contacts
        contacts = EmergencyContact.query.filter(
            EmergencyContact.id.in_(data['contactIds']),
            EmergencyContact.user_id == user_id
        ).all()
        
        for contact in contacts:
            email_subject = "🚨 T-Safety Location Alert"
            email_body = f"""
            <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #ef4444; text-align: center;">🚨 Location Alert from {user.name}</h2>
                    <p>Hello <strong>{contact.name}</strong>,</p>
                    <p><strong>{user.name}</strong> has shared their location with you through T-Safety.</p>
                    
                    <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;">
                        <p><strong>Message:</strong> {data.get('message', 'Location shared via T-Safety')}</p>
                        <p><strong>Coordinates:</strong> {data['latitude']}, {data['longitude']}</p>
                        {f"<p><strong>Address:</strong> {data.get('address', '')}</p>" if data.get('address') else ""}
                        <p><strong>Time:</strong> {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC</p>
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="https://maps.google.com/maps?q={data['latitude']},{data['longitude']}" 
                           target="_blank" 
                           style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                            📍 View on Google Maps
                        </a>
                    </div>
                    
                    <p style="color: #6b7280; font-size: 14px;">
                        This is an automated location alert from T-Safety. If this is an emergency, please contact local authorities immediately.
                    </p>
                    
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
                    <p style="font-size: 12px; color: #9ca3af; text-align: center;">
                        T-Safety - Keeping you connected and protected
                    </p>
                </div>
            </body>
            </html>
            """
            send_email(contact.email, email_subject, email_body)
        
        return jsonify({
            'message': 'Location shared successfully',
            'sharedWith': len(contacts)
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/profile', methods=['GET'])
@jwt_required()
def get_user_profile():
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get emergency contacts
        contacts = EmergencyContact.query.filter_by(user_id=user_id).all()
        emergency_contacts = [{
            'id': contact.id,
            'name': contact.name,
            'phone': contact.phone,
            'email': contact.email,
            'relationship': contact.relationship,
            'addedAt': contact.created_at.isoformat()
        } for contact in contacts]
        
        # Get payment history
        payments = Payment.query.filter_by(user_id=user_id, status='completed').all()
        payment_history = [{
            'id': payment.id,
            'transactionId': payment.transaction_id,
            'amount': payment.amount,
            'currency': payment.currency,
            'planType': payment.plan_type,
            'date': payment.completed_at.isoformat() if payment.completed_at else None
        } for payment in payments]
        
        return jsonify({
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
                'emergencyContacts': emergency_contacts,
                'paymentHistory': payment_history,
                'joinedAt': user.created_at.isoformat()
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'version': '1.0.0',
        'database': 'connected'
    }), 200

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, host='0.0.0.0', port=5000)