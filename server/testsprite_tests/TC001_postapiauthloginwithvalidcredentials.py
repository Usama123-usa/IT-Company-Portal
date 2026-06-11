import requests

def test_postapiauthloginwithvalidcredentials():
    url = "http://localhost:5001/api/auth/login"
    headers = {"Content-Type": "application/json"}
    payload = {
        "email": "testuser@test.com",
        "password": "Password123"
    }
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=30)
        assert response.status_code == 200, f"Expected status code 200, got {response.status_code}"
        json_response = response.json()
        assert "token" in json_response, "JWT token not found in response"
        token = json_response["token"]
        assert isinstance(token, str) and len(token) > 0, "Token is empty or not a string"
    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_postapiauthloginwithvalidcredentials()