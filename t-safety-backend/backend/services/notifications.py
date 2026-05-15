import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from twilio.rest import Client

def send_email(to_email, subject, body):
    """Send email notification"""
    try:
        email_address = os.getenv('EMAIL_ADDRESS')
        email_password = os.getenv('EMAIL_PASSWORD')
        smtp_server = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
        smtp_port = int(os.getenv('SMTP_PORT', '587'))

        if not email_address or not email_password or email_address == 'your_email@gmail.com':
            print("==================================================")
            print(f"MOCK EMAIL DETECTED - Sending to {to_email}")
            print(f"Subject: {subject}")
            print("Body (Preview):")
            print(body[:100] + "...")
            print("==================================================")
            return True
            
        msg = MIMEMultipart()
        msg['From'] = email_address
        msg['To'] = to_email
        msg['Subject'] = subject
        
        msg.attach(MIMEText(body, 'html'))
        
        server = smtplib.SMTP(smtp_server, smtp_port)
        server.starttls()
        server.login(email_address, email_password)
        text = msg.as_string()
        server.sendmail(email_address, to_email, text)
        server.quit()
        
        return True
    except Exception as e:
        print(f"Error sending email: {e}")
        return False

def send_sms(to_phone, body):
    """Send SMS notification"""
    try:
        account_sid = os.getenv('TWILIO_ACCOUNT_SID')
        auth_token = os.getenv('TWILIO_AUTH_TOKEN')
        phone_number = os.getenv('TWILIO_PHONE_NUMBER')

        if not account_sid or not auth_token or not phone_number:
            print("==================================================")
            print(f"MOCK SMS DETECTED - Sending to {to_phone}")
            print(f"Body: {body}")
            print("==================================================")
            return True
            
        client = Client(account_sid, auth_token)
        
        message = client.messages.create(
            body=body,
            from_=phone_number,
            to=to_phone
        )
        
        return True
    except Exception as e:
        print(f"Error sending SMS: {e}")
        return False
