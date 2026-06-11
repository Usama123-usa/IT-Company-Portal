import requests

BASE_URL = "http://localhost:5001"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
CLIENTS_URL = f"{BASE_URL}/api/clients"
PROJECTS_URL = f"{BASE_URL}/api/projects"
TIMEOUT = 30

def test_post_api_projects_with_valid_payload():
    # Login to get JWT token
    login_payload = {"email": "testuser@test.com", "password": "Password123"}
    login_resp = requests.post(LOGIN_URL, json=login_payload, timeout=TIMEOUT)
    assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
    token = login_resp.json().get("token")
    assert token, "JWT token not found in login response"
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    # Create a new client to reference from project payload
    client_payload = {
        "name": "Test Client for Project",
        "email": "testclient_proj@test.com",
        "phone": "1234567890"
    }
    client_resp = requests.post(CLIENTS_URL, json=client_payload, headers=headers, timeout=TIMEOUT)
    assert client_resp.status_code == 201, f"Client creation failed: {client_resp.text}"
    client_data = client_resp.json()
    client_id = client_data.get("id")
    assert client_id, "Client ID missing in response"

    project_id = None
    try:
        # Prepare valid project payload with client reference
        project_payload = {
            "name": "Test Project from TC010",
            "description": "A project created during automated testing.",
            "clientId": client_id,  # valid client reference
            "startDate": "2026-05-01",
            "endDate": "2026-12-31",
            "status": "active"
        }
        project_resp = requests.post(PROJECTS_URL, json=project_payload, headers=headers, timeout=TIMEOUT)
        assert project_resp.status_code == 201, f"Project creation failed: {project_resp.text}"
        project_data = project_resp.json()
        project_id = project_data.get("id")
        assert project_id, "Project ID missing in creation response"
        response_name = str(project_data.get("name") or "").strip().lower()
        expected_name = project_payload["name"].strip().lower()
        assert response_name == expected_name, f"Project name mismatch: expected '{expected_name}', got '{response_name}'"
        response_client_id = project_data.get("clientId")
        assert response_client_id is not None, "Project clientId missing in response"
        assert int(response_client_id) == int(client_id), f"Project clientId mismatch: expected {client_id}, got {response_client_id}"

    finally:
        # Cleanup: delete created project if exists
        if project_id:
            requests.delete(f"{PROJECTS_URL}/{project_id}", headers=headers, timeout=TIMEOUT)
        # Cleanup: delete created client
        if client_id:
            requests.delete(f"{CLIENTS_URL}/{client_id}", headers=headers, timeout=TIMEOUT)

test_post_api_projects_with_valid_payload()
