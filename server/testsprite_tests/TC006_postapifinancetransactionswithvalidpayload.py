import requests

BASE_URL = "http://localhost:5001"
LOGIN_ENDPOINT = f"{BASE_URL}/api/auth/login"
FINANCE_TRANSACTIONS_ENDPOINT = f"{BASE_URL}/api/finance/transactions"
TIMEOUT = 30

def test_post_api_finance_transactions_with_valid_payload():
    # Login to get JWT token
    login_payload = {
        "email": "testuser@test.com",
        "password": "Password123"
    }
    try:
        login_resp = requests.post(LOGIN_ENDPOINT, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        login_data = login_resp.json()
        token = login_data.get("token")
        assert token and isinstance(token, str), "JWT token missing in login response"

        # Prepare a valid transaction payload
        transaction_payload = {
            "amount": 1250.75,
            "description": "Test transaction for automation",
            "date": "2026-04-04",
            "type": "income",  # assuming 'income' or 'expense'
            "category": "Sales"
        }

        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }

        post_resp = requests.post(
            FINANCE_TRANSACTIONS_ENDPOINT,
            json=transaction_payload,
            headers=headers,
            timeout=TIMEOUT
        )

        assert post_resp.status_code == 201, f"Expected 201 Created but got {post_resp.status_code}: {post_resp.text}"
        transaction_data = post_resp.json()
        # Validate expected keys in the returned transaction record
        assert "id" in transaction_data, "Transaction ID missing in response"
        assert transaction_data.get("amount") == transaction_payload["amount"], "Mismatch in transaction amount"
        assert transaction_data.get("description") == transaction_payload["description"], "Mismatch in description"
        # Compare lowercase to handle case difference
        assert str(transaction_data.get("type")).lower() == transaction_payload["type"].lower(), "Mismatch in type"
        assert transaction_data.get("category") == transaction_payload["category"], "Mismatch in category"
        assert transaction_data.get("date") == transaction_payload["date"], "Mismatch in date"

    except (requests.exceptions.RequestException, AssertionError) as e:
        raise AssertionError(f"Test failed: {str(e)}")

test_post_api_finance_transactions_with_valid_payload()
