import base64
import hashlib
from urllib.parse import urlencode, urlsplit

import httpx

from app.config import Settings


SCOPE = "https://www.googleapis.com/auth/calendar.events.owned"
EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events"
TOKEN_URL = "https://oauth2.googleapis.com/token"


class CalendarSaveError(Exception):
    pass


def authorization_url(settings: Settings, state: str, verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode()).digest()
    challenge = base64.urlsafe_b64encode(digest).decode().rstrip("=")
    return "https://accounts.google.com/o/oauth2/v2/auth?" + urlencode({
        "client_id": settings.google_calendar_client_id,
        "redirect_uri": settings.google_calendar_redirect_uri,
        "response_type": "code",
        "scope": SCOPE,
        "state": state,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "access_type": "online",
        "prompt": "select_account",
    })


def save_event(
    client: httpx.Client, settings: Settings, code: str, verifier: str, event: dict,
) -> str | None:
    try:
        token_response = client.post(TOKEN_URL, data={
            "client_id": settings.google_calendar_client_id,
            "client_secret": settings.google_calendar_client_secret,
            "redirect_uri": settings.google_calendar_redirect_uri,
            "grant_type": "authorization_code",
            "code": code,
            "code_verifier": verifier,
        })
        token_response.raise_for_status()
        token = token_response.json()["access_token"]
        if not isinstance(token, str) or not token:
            raise ValueError("Missing access token")
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        raise CalendarSaveError("Google 계정 연결에 실패했어요. 다시 연결해 주세요.") from exc

    headers = {"Authorization": f"Bearer {token}"}
    try:
        response = client.post(EVENTS_URL, headers=headers, json=event)
        if response.status_code == 409:
            response = client.get(f"{EVENTS_URL}/{event['id']}", headers=headers)
        if response.status_code in (401, 403):
            raise CalendarSaveError("Google 캘린더에 일정을 추가할 권한을 허용해 주세요.")
        response.raise_for_status()
        saved = response.json()
        if saved["id"] != event["id"] or saved.get("status") == "cancelled":
            raise ValueError("No matching active event")
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        raise CalendarSaveError("Google 캘린더 저장을 확인하지 못했어요. 다시 시도해 주세요.") from exc

    link = saved.get("htmlLink")
    if isinstance(link, str):
        try:
            url = urlsplit(link)
        except ValueError:
            return None
        if url.scheme == "https" and url.netloc in {"calendar.google.com", "www.google.com"}:
            return link
    return None
