import requests

BASE_URL = "http://localhost:5001"
LOGIN_ENDPOINT = "/api/auth/login"
FINANCE_SUMMARY_ENDPOINT = "/api/finance/summary"
TIMEOUT = 30

def test_get_api_finance_summary_with_authorization():
    login_url = BASE_URL + LOGIN_ENDPOINT
    summary_url = BASE_URL + FINANCE_SUMMARY_ENDPOINT

    credentials = {
        "email": "testuser@test.com",
        "password": "Password123"
    }

    try:
        # Login to get JWT token
        login_resp = requests.post(login_url, json=credentials, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
        login_data = login_resp.json()
        assert "token" in login_data, "JWT token not found in login response"
        token = login_data["token"]

        headers = {
            "Authorization": f"Bearer {token}"
        }

        # Get finance summary with authorization header
        summary_resp = requests.get(summary_url, headers=headers, timeout=TIMEOUT)
        assert summary_resp.status_code == 200, f"Expected 200 but got {summary_resp.status_code}"

        summary_data = summary_resp.json()
        assert isinstance(summary_data, dict), "Summary response is not a JSON object"
        # We expect aggregated financial summary keys, but since schema is not detailed,
        # just check that the response contains some keys
        assert len(summary_data) > 0, "Summary data is empty"

    except requests.exceptions.RequestException as e:
        assert False, f"Request failed: {e}"

test_get_api_finance_summary_with_authorization()