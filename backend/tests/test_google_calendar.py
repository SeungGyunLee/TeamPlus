import base64
import hashlib
import json
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest

from app.config import get_settings
from app.routers import calendar
from app.services import google_calendar
from tests.conftest import signup


BASE = "https://teamplus.example.test"
EVENT_LINK = "https://calendar.google.com/calendar/event?eid=test"
EVENT = {
    "kind": "reservation", "location": "집현전 4실",
    "start": "2027-01-02T05:00:00Z", "end": "2027-01-02T07:00:00Z",
}


@pytest.fixture
def oauth(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "google_calendar_client_id", "test-client")
    monkeypatch.setattr(settings, "google_calendar_client_secret", "test-secret")
    monkeypatch.setattr(settings, "google_calendar_redirect_uri", BASE + calendar.CALLBACK_PATH)
    return settings


def begin(client, headers):
    response = client.post("/api/calendar/google", headers=headers, json=EVENT)
    assert response.status_code == 201
    save = response.json()
    consent = client.get(save["authorizationUrl"], follow_redirects=False)
    assert consent.status_code == 303
    query = parse_qs(urlsplit(consent.headers["location"]).query)
    assert query["scope"] == [google_calendar.SCOPE]
    assert query["access_type"] == ["online"]
    return f"/api/calendar/google/{save['id']}", query, consent


def test_save_reservation_after_browser_consent(client, oauth, monkeypatch):
    owner = signup(client)
    outsider = signup(client, email="other@example.com")
    status_path, query, consent = begin(client, owner)
    calls = []
    original_save_event = google_calendar.save_event

    def google(request):
        calls.append(request.method)
        if str(request.url) == google_calendar.TOKEN_URL:
            params = parse_qs(request.content.decode())
            verifier = params["code_verifier"][0]
            digest = hashlib.sha256(verifier.encode()).digest()
            challenge = base64.urlsafe_b64encode(digest).decode().rstrip("=")
            assert query["code_challenge"] == [challenge]
            assert params["code"] == ["one-time-code"]
            return httpx.Response(200, json={"access_token": "test-access"})
        assert str(request.url) == google_calendar.EVENTS_URL
        assert request.headers["authorization"] == "Bearer test-access"
        event = json.loads(request.content)
        assert event["summary"] == "집현전 예약 · KW Meet"
        assert event["location"] == "집현전 4실"
        assert event["start"] == {"dateTime": "2027-01-02T14:00:00+09:00", "timeZone": "Asia/Seoul"}
        assert event["end"] == {"dateTime": "2027-01-02T16:00:00+09:00", "timeZone": "Asia/Seoul"}
        return httpx.Response(200, json={"id": event["id"], "htmlLink": EVENT_LINK})

    def mock_google(_client, *args):
        with httpx.Client(transport=httpx.MockTransport(google)) as mock:
            return original_save_event(mock, *args)

    monkeypatch.setattr(google_calendar, "save_event", mock_google)
    assert client.get(status_path, headers=owner).json()["status"] == "pending"
    assert client.get(status_path, headers=outsider).status_code == 404
    assert "HttpOnly" in consent.headers["set-cookie"] and "Secure" in consent.headers["set-cookie"]
    params = {"state": query["state"][0], "code": "one-time-code"}
    assert client.get(calendar.CALLBACK_PATH, params=params).status_code == 400  # no HTTPS cookie
    result = client.get(BASE + calendar.CALLBACK_PATH, params=params)
    assert result.status_code == 200
    assert "Google 캘린더에 저장했어요." in result.text
    saved = client.get(status_path, headers=owner).json()
    assert saved["status"] == "saved"
    assert saved["eventUrl"] == EVENT_LINK
    assert client.get(BASE + calendar.CALLBACK_PATH, params=params).status_code == 400
    assert calls == ["POST", "POST"]


def test_denial_and_expiry_do_not_write_events(client, oauth, monkeypatch):
    owner = signup(client)
    completed, query, _ = begin(client, owner)
    assert client.get(BASE + calendar.CALLBACK_PATH, params={
        "state": query["state"][0], "error": "access_denied",
    }).status_code == 200
    assert client.get(completed, headers=owner).json()["status"] == "cancelled"

    expired, query, _ = begin(client, owner)
    after_expiry = calendar.time() + calendar.AUTH_WINDOW_SECONDS + 1
    monkeypatch.setattr(calendar, "time", lambda: after_expiry)
    assert client.get(BASE + calendar.CALLBACK_PATH, params={
        "state": query["state"][0], "code": "expired-code",
    }).status_code == 410
    assert client.get(expired, headers=owner).json()["status"] == "expired"


def test_repeat_save_returns_existing_google_event(oauth):
    event = calendar.EventInput(**EVENT).google_event("owner")
    event_id = event["id"]
    assert event_id == calendar.EventInput(**EVENT).google_event("owner")["id"]
    calls = []

    def google(request):
        calls.append(request.method)
        if str(request.url) == google_calendar.TOKEN_URL:
            return httpx.Response(200, json={"access_token": "test-access"})
        if request.method == "POST":
            return httpx.Response(409)
        assert str(request.url) == f"{google_calendar.EVENTS_URL}/{event_id}"
        return httpx.Response(200, json={"id": event_id, "htmlLink": EVENT_LINK})

    with httpx.Client(transport=httpx.MockTransport(google)) as mock:
        assert google_calendar.save_event(mock, oauth, "code", "verifier", event) == EVENT_LINK
    assert calls == ["POST", "POST", "GET"]


def test_account_settings_and_time_validation(client, oauth, monkeypatch):
    assert client.post("/api/calendar/google", json=EVENT).status_code == 401
    headers = signup(client)
    assert client.post("/api/calendar/google", headers=headers, json={
        **EVENT, "end": EVENT["start"],
    }).status_code == 422
    monkeypatch.setattr(oauth, "google_calendar_client_secret", None)
    assert client.post("/api/calendar/google", headers=headers, json=EVENT).status_code == 503


def test_http_callback_uses_loopback_only(client, oauth, monkeypatch):
    owner = signup(client)
    loopback = "http://127.0.0.1:8769"
    monkeypatch.setattr(oauth, "google_calendar_redirect_uri", loopback + calendar.CALLBACK_PATH)
    status_path, query, consent = begin(client, owner)
    cookie = consent.headers["set-cookie"]
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie and "Secure" not in cookie
    assert client.get(loopback + calendar.CALLBACK_PATH, params={
        "state": query["state"][0], "error": "access_denied",
    }).status_code == 200
    assert client.get(status_path, headers=owner).json()["status"] == "cancelled"

    monkeypatch.setattr(oauth, "google_calendar_redirect_uri", "http://example.com" + calendar.CALLBACK_PATH)
    assert client.post("/api/calendar/google", headers=owner, json=EVENT).status_code == 503
