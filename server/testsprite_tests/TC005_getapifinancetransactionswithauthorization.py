import requests

BASE_URL = "http://localhost:5001"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
TRANSACTIONS_URL = f"{BASE_URL}/api/finance/transactions"
TIMEOUT = 30

def test_get_api_finance_transactions_with_authorization():
    # Login to get JWT token
    login_payload = {
        "email": "testuser@test.com",
        "password": "Password123"
    }
    try:
        login_resp = requests.post(LOGIN_URL, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed with status: {login_resp.status_code}"
        login_data = login_resp.json()
        token = login_data.get("token") or login_data.get("jwt") or login_data.get("accessToken")
        assert token is not None, "JWT token not found in login response"

        headers = {
            "Authorization": f"Bearer {token}"
        }

        # Get the financial transactions
        resp = requests.get(TRANSACTIONS_URL, headers=headers, timeout=TIMEOUT)
        assert resp.status_code == 200, f"Expected status 200, got {resp.status_code}"

        data = resp.json()
        # We expect data to be a list or contain a list of transactions
        # The PRD does not specify exact response schema, assume list or key "transactions"
        assert isinstance(data, (list, dict)), "Response JSON is neither list nor dict"
        if isinstance(data, dict):
            # If dict, expect a transactions list key or similar
            transactions = data.get("transactions")
            assert transactions is not None and isinstance(transactions, list), "Expected 'transactions' list in response"
        else:
            # If list, assert it contains any number of transaction records (can be empty)
            for item in data:
                assert isinstance(item, dict), "Each transaction should be a dict"

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_get_api_finance_transactions_with_authorization()