import requests

BASE_URL = "http://localhost:5001"
LOGIN_ENDPOINT = f"{BASE_URL}/api/auth/login"
VERIFY_ENDPOINT = f"{BASE_URL}/api/auth/verify"
TIMEOUT = 30

def test_getapiauthverifywithvalidtoken():
    login_payload = {
        "email": "testuser@test.com",
        "password": "Password123"
    }
    try:
        # Login to get valid JWT token
        login_response = requests.post(LOGIN_ENDPOINT, json=login_payload, timeout=TIMEOUT)
        assert login_response.status_code == 200, f"Expected 200 on login, got {login_response.status_code}"
        login_data = login_response.json()
        assert "token" in login_data, "Token not found in login response"
        token = login_data["token"]
        
        headers = {
            "Authorization": f"Bearer {token}"
        }
        # Call verify endpoint with valid token
        verify_response = requests.get(VERIFY_ENDPOINT, headers=headers, timeout=TIMEOUT)
        assert verify_response.status_code == 200, f"Expected 200 on verify, got {verify_response.status_code}"
        verify_data = verify_response.json()
        # Validate token payload fields presence
        assert isinstance(verify_data, dict) and verify_data, "Verify response payload is empty or not a dict"
    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_getapiauthverifywithvalidtoken()