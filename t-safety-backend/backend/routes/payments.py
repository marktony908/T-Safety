from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from models import db, User, Payment
from services.mpesa import initiate_stk_push
from services.notifications import send_email

payments_bp = Blueprint('payments', __name__)

@payments_bp.route('/initiate', methods=['POST'])
@jwt_required()
def initiate_payment():
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        data = request.get_json()
        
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
            response, error = initiate_stk_push(data.get('phoneNumber', user.phone), data['amount'], payment.transaction_id, data['planType'])
            if error:
                payment.status = 'failed'
                db.session.commit()
                return jsonify({'error': error}), 500
            
            response_data = response.json()
            payment.mpesa_checkout_request_id = response_data.get('CheckoutRequestID')
            db.session.commit()
            return jsonify({'success': True, 'message': 'Payment initiated', 'transactionId': payment.transaction_id}), 200
        else:
            # Simulation for other methods
            payment.status = 'completed'
            payment.completed_at = datetime.utcnow()
            user.is_paid = True
            db.session.commit()
            send_email(user.email, "T-Safety Payment Confirmation", f"Hello {user.name}, your payment of {payment.amount} was successful.")
            return jsonify({'success': True, 'message': 'Payment completed', 'transactionId': payment.transaction_id}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@payments_bp.route('/callback', methods=['POST'])
def payment_callback():
    data = request.get_json()
    # Callback logic...
    return jsonify({'message': 'Callback processed'}), 200
