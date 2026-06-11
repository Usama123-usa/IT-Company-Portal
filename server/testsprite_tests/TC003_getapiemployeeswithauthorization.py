import requests

BASE_URL = "http://localhost:5001"
LOGIN_ENDPOINT = "/api/auth/login"
EMPLOYEES_ENDPOINT = "/api/employees"
TIMEOUT = 30

def test_get_api_employees_with_authorization():
    login_url = f"{BASE_URL}{LOGIN_ENDPOINT}"
    employees_url = f"{BASE_URL}{EMPLOYEES_ENDPOINT}"

    credentials = {
        "email": "testuser@test.com",
        "password": "Password123"
    }

    try:
        # Login to get JWT token
        login_response = requests.post(login_url, json=credentials, timeout=TIMEOUT)
        assert login_response.status_code == 200, f"Login failed with status {login_response.status_code}"
        login_data = login_response.json()
        assert "token" in login_data, "Token not found in login response"
        token = login_data["token"]

        # Use the token to get list of employees
        headers = {
            "Authorization": f"Bearer {token}"
        }
        employees_response = requests.get(employees_url, headers=headers, timeout=TIMEOUT)
        assert employees_response.status_code == 200, f"Expected 200, got {employees_response.status_code}"
        employees_data = employees_response.json()
        assert isinstance(employees_data, list), "Employees data should be a list"

    except requests.RequestException as e:
        assert False, f"RequestException occurred: {e}"

test_get_api_employees_with_authorization()