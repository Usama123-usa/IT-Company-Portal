import requests

BASE_URL = "http://localhost:5001"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
INVOICES_URL = f"{BASE_URL}/api/finance/invoices"
TIMEOUT = 30

def test_get_api_finance_invoices_with_authorization():
    credentials = {
        "email": "testuser@test.com",
        "password": "Password123"
    }

    # Authenticate and get JWT token
    try:
        login_response = requests.post(LOGIN_URL, json=credentials, timeout=TIMEOUT)
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        login_json = login_response.json()
        token = login_json.get("token")
        assert token is not None and isinstance(token, str) and len(token) > 0, "JWT token not found in login response"
    except (requests.RequestException, AssertionError) as e:
        raise AssertionError(f"Authentication failed or invalid response: {e}")

    headers = {
        "Authorization": f"Bearer {token}"
    }

    # Get list of internal invoices
    try:
        invoices_response = requests.get(INVOICES_URL, headers=headers, timeout=TIMEOUT)
        assert invoices_response.status_code == 200, f"Failed to get invoices: {invoices_response.text}"
        invoices_json = invoices_response.json()
        assert isinstance(invoices_json, (list, dict)), "Invoices response is not a JSON list or dict"
        # Optionally check if invoices list present if JSON is dict with data key
        if isinstance(invoices_json, dict):
            assert "invoices" in invoices_json or "data" in invoices_json or len(invoices_json) > 0, "Invoice data missing or empty"
    except (requests.RequestException, AssertionError) as e:
        raise AssertionError(f"Error retrieving invoices: {e}")

test_get_api_finance_invoices_with_authorization()