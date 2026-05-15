import requests
import os
import time

BASE_URL = "http://127.0.0.1:5000/api"

def test_auth_flow():
    print("--- Starting Auth Flow Verification ---")
    
    # 1. Register a new user
    email = f"test_{int(time.time())}@example.com"
    reg_data = {
        "name": "Test User",
        "email": email,
        "phone": "+254700000000",
        "country": "KE",
        "countryName": "Kenya",
        "phonePrefix": "+254",
        "currency": "KES",
        "password": "password123"
    }
    
    print(f"1. Registering user: {email}...")
    r = requests.post(f"{BASE_URL}/auth/register", json=reg_data)
    json_data = r.json()
    print(f"Status: {r.status_code}, Body: {json_data}")
    if not json_data.get("success"):
        print("❌ Registration failed to return success: True")
    
    # 2. Try login (expect verification required if DEV_MODE is false)
    print("\n2. Attempting login (expecting 403 or bypass)...")
    login_data = {"email": email, "password": "password123"}
    r = requests.post(f"{BASE_URL}/auth/login", json=login_data)
    
    if r.status_code == 403:
        print("✅ Login blocked as expected (Email not verified)")
        json_data = r.json()
        print(f"Body: {json_data}")
        if json_data.get("success") is not False:
            print("❌ Expected success: False in error response")
        
    elif r.status_code == 200:
        json_data = r.json()
        if os.getenv("DEV_MODE") == "true":
            print("✅ Login bypassed verification (DEV_MODE is true)")
            if json_data.get("success") and json_data.get("token"):
                print("✅ Found success flag and token")
            else:
                print(f"❌ Missing success flag or token in 200 response: {json_data}")
        else:
            print("❌ Login succeeded but DEV_MODE is false (Check logic)")
    else:
        print(f"❌ Unexpected status code: {r.status_code}")
        print(r.text)

if __name__ == "__main__":
    test_auth_flow()
