import os
from dotenv import load_dotenv
from app import send_sms

load_dotenv()

def test_sms():
    print("Testing SMS sending...")
    
    # Test with a dummy number
    phone = "+254700000000"
    message = "Test SMS from T-Safety"
    
    success = send_sms(phone, message)
    
    if success:
        print("✅ SMS sending function returned Success")
        if not os.getenv('TWILIO_ACCOUNT_SID'):
            print("ℹ️  (Mock mode expected if no credentials)")
    else:
        print("❌ SMS sending failed")

if __name__ == "__main__":
    test_sms()
