import requests

BASE_URL = "http://localhost:5001"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
CLIENTS_URL = f"{BASE_URL}/api/clients"
TIMEOUT = 30

def test_post_api_clients_with_valid_payload():
    # Login to get JWT token
    login_payload = {
        "email": "testuser@test.com",
        "password": "Password123"
    }
    try:
        login_resp = requests.post(LOGIN_URL, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        token = login_resp.json().get("token")
        assert token, "No token found in login response"
    except Exception as e:
        assert False, f"Login request failed: {e}"

    # Define valid client data payload (example valid fields)
    client_payload = {
        "name": "Test Client Inc",
        "email": f"testclient_{int(login_resp.elapsed.total_seconds()*1000)}@example.com",
        "phone": "+1234567890",
        "address": "123 Test Lane, Testville, TX",
        "website": "https://testclient.example.com"
    }

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    created_client_id = None

    try:
        # Create new client
        response = requests.post(CLIENTS_URL, headers=headers, json=client_payload, timeout=TIMEOUT)
        assert response.status_code == 201, f"Expected 201 Created, got {response.status_code}: {response.text}"
        data = response.json()
        created_client_id = data.get("id")
        assert created_client_id is not None, "No client id returned"
        assert isinstance(data.get("id"), int), "Client id field missing or not an integer"
        assert isinstance(data.get("name"), str), "Client name field missing or not a string"
        assert isinstance(data.get("email"), str), "Client email field missing or not a string"
        assert data.get("name") == client_payload["name"], "Client name mismatch"
        assert data.get("email") == client_payload["email"], "Client email mismatch"
    finally:
        # Cleanup - delete the created client if created
        if created_client_id:
            try:
                delete_url = f"{CLIENTS_URL}/{created_client_id}"
                del_resp = requests.delete(delete_url, headers=headers, timeout=TIMEOUT)
                assert del_resp.status_code in [200, 204], f"Client deletion failed with status {del_resp.status_code}"
            except Exception as e:
                # Log the cleanup failure but do not fail the test for this
                print(f"Cleanup failed: could not delete client {created_client_id}. Error: {e}")

test_post_api_clients_with_valid_payload()
