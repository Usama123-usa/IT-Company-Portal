import requests
import uuid

BASE_URL = "http://localhost:5001"
LOGIN_ENDPOINT = "/api/auth/login"
EMPLOYEES_ENDPOINT = "/api/employees"
TIMEOUT = 30


def test_post_api_employees_with_valid_payload():
    login_payload = {
        "email": "testuser@test.com",
        "password": "Password123"
    }
    token = None
    employee_id = None

    try:
        # Authenticate and get JWT token
        login_response = requests.post(
            f"{BASE_URL}{LOGIN_ENDPOINT}",
            json=login_payload,
            timeout=TIMEOUT
        )
        assert login_response.status_code == 200, f"Login failed with status {login_response.status_code}"
        login_data = login_response.json()
        token = login_data.get("token")
        assert token, "Token not found in login response"

        # Prepare the employee creation payload with unique email
        unique_email = f"john.doe.{uuid.uuid4().hex}@example.com"
        employee_payload = {
            "first_name": "John",
            "last_name": "Doe",
            "email": unique_email,
            "phone": "123-456-7890",
            "position": "Developer",
            "department": "Engineering",
            "salary": 75000
        }

        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }

        # Create new employee
        create_response = requests.post(
            f"{BASE_URL}{EMPLOYEES_ENDPOINT}",
            json=employee_payload,
            headers=headers,
            timeout=TIMEOUT
        )
        assert create_response.status_code == 201, f"Expected status 201, got {create_response.status_code}"
        created_employee = create_response.json()

        # Validate returned employee data contains expected fields and matches input
        assert "id" in created_employee, "Created employee ID not found"
        employee_id = created_employee["id"]

        for key in employee_payload:
            assert key in created_employee, f"Field '{key}' missing in response"
            assert created_employee[key] == employee_payload[key], f"Field '{key}' mismatch"

    finally:
        # Cleanup: delete the created employee if exists
        if token and employee_id:
            headers = {
                "Authorization": f"Bearer {token}"
            }
            requests.delete(
                f"{BASE_URL}{EMPLOYEES_ENDPOINT}/{employee_id}",
                headers=headers,
                timeout=TIMEOUT
            )


test_post_api_employees_with_valid_payload()
