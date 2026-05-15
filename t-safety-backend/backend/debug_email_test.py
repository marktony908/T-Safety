
import os
from dotenv import load_dotenv
import smtplib

# Explicitly load the .env file
load_dotenv()

SMTP_SERVER = os.getenv('SMTP_SERVER', 'smtp.gmail.com')
SMTP_PORT = int(os.getenv('SMTP_PORT', '587'))
EMAIL_ADDRESS = os.getenv('EMAIL_ADDRESS')
EMAIL_PASSWORD = os.getenv('EMAIL_PASSWORD')

print(f"DEBUG: Checking Email Configuration")
print(f"SMTP Server: {SMTP_SERVER}:{SMTP_PORT}")
print(f"Email Address: {EMAIL_ADDRESS}")

if not EMAIL_ADDRESS or "your_email" in EMAIL_ADDRESS:
    print("CRITICAL ERROR: EMAIL_ADDRESS is set to a placeholder or missing. Please update .env with valid credentials.")
elif not EMAIL_PASSWORD or "your_app_password" in EMAIL_PASSWORD:
    print("CRITICAL ERROR: EMAIL_PASSWORD is set to a placeholder or missing. Please update .env with valid credentials.")
else:
    print("Attempting to connect to SMTP server...")
    try:
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        print("Connection established. Attempting login...")
        server.login(EMAIL_ADDRESS, EMAIL_PASSWORD)
        print("SUCCESS: SMTP Login successful!")
        server.quit()
    except Exception as e:
        print(f"SMTP ERROR: {e}")
