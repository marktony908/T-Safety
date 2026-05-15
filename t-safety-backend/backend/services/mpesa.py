import os
import base64
import requests
from datetime import datetime

DARAJA_BASE_URL = 'https://sandbox.safaricom.co.ke'

def get_daraja_access_token():
    """Get access token from Daraja API"""
    try:
        consumer_key = os.getenv('DARAJA_CONSUMER_KEY')
        consumer_secret = os.getenv('DARAJA_CONSUMER_SECRET')
        
        api_url = f"{DARAJA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials"
        
        credentials = f"{consumer_key}:{consumer_secret}"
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

def initiate_stk_push(phone_number, amount, transaction_id, plan_type):
    """Initiate M-Pesa STK Push"""
    try:
        access_token = get_daraja_access_token()
        if not access_token:
            return None, "Failed to get payment gateway access"

        shortcode = os.getenv('DARAJA_SHORTCODE', '174379')
        passkey = os.getenv('DARAJA_PASSKEY')
        timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
        password = base64.b64encode(f"{shortcode}{passkey}{timestamp}".encode()).decode()
        
        # Clean phone number
        phone_number = phone_number.replace('+', '')
        if phone_number.startswith('0'):
            phone_number = '254' + phone_number[1:]
        elif not phone_number.startswith('254'):
            phone_number = '254' + phone_number
            
        stk_push_data = {
            "BusinessShortCode": shortcode,
            "Password": password,
            "Timestamp": timestamp,
            "TransactionType": "CustomerPayBillOnline",
            "Amount": int(amount),
            "PartyA": phone_number,
            "PartyB": shortcode,
            "PhoneNumber": phone_number,
            "CallBackURL": os.getenv('PAYMENT_CALLBACK_URL', 'http://localhost:5000/api/payments/callback'),
            "AccountReference": f"T-Safety-{transaction_id}",
            "TransactionDesc": f"T-Safety {plan_type} payment"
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
        
        return response, None
    except Exception as e:
        return None, str(e)
