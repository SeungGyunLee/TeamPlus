"""Save one event to the user's primary Google calendar after browser consent."""

import hashlib
import json
import secrets
from html import escape
from time import time
from typing import Annotated, Literal
from urllib.parse import urlsplit

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from pydantic import AwareDatetime, StringConstraints, model_validator
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.db import get_db
from app.deps import get_current_user
from app.models import GoogleCalendarSave, User
from app.schemas import ApiModel
from app.services import google_calendar
from app.timeutil import KST


router = APIRouter(prefix="/calendar/google", tags=["Google 캘린더"])
CALLBACK_PATH = "/api/calendar/google/callback"
AUTH_WINDOW_SECONDS = 600
RETENTION_SECONDS = 86400
SaveStatus = Literal["pending", "processing", "saved", "cancelled", "failed", "expired"]


class EventInput(ApiModel):
    kind: Literal["meeting", "reservation"]
    location: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
    start: AwareDatetime
    end: AwareDatetime

    @model_validator(mode="after")
    def check_times(self):
        start, end = self.start.astimezone(KST), self.end.astimezone(KST)
        if start >= end or start.date() != end.date():
            raise ValueError("같은 날짜 안에서 시작·종료 시간을 확인해 주세요.")
        return self

    def google_event(self, user_id: str) -> dict:
        start = self.start.astimezone(KST).isoformat()
        end = self.end.astimezone(KST).isoformat()
        key = json.dumps(
            [user_id, self.kind, self.location.casefold(), start, end], ensure_ascii=False
        )
        reservation = self.kind == "reservation"
        return {
            "id": hashlib.sha256(key.encode()).hexdigest(),
            "summary": "집현전 예약 · KW Meet" if reservation else "KW Meet 모임",
            "location": self.location,
            "start": {"dateTime": start, "timeZone": KST.key},
            "end": {"dateTime": end, "timeZone": KST.key},
            "description": (
                "중앙도서관 앱에서 확정한 예약을 사용자가 직접 기록한 일정입니다."
                if reservation else
                "KW Meet에서 선택한 모임 일정입니다. 집현전 예약은 중앙도서관 앱에서 진행해 주세요."
            ),
        }


class SaveStart(ApiModel):
    id: str
    authorization_url: str


class SaveResult(ApiModel):
    status: SaveStatus
    event_url: str | None = None
    message: str | None = None


def configured_redirect(settings: Settings) -> str:
    redirect = settings.google_calendar_redirect_uri or ""
    message = "Google 캘린더 연동 설정이 아직 준비되지 않았어요."
    try:
        url = urlsplit(redirect)
    except ValueError as exc:
        raise HTTPException(503, message) from exc
    allowed_origin = url.scheme == "https" or (
        url.scheme == "http" and url.hostname in {"127.0.0.1", "localhost"}
    )
    if (
        not settings.google_calendar_client_id or not settings.google_calendar_client_secret
        or not allowed_origin or not url.hostname or url.username or url.password
        or url.path != CALLBACK_PATH or url.query or url.fragment
    ):
        raise HTTPException(503, message)
    return redirect


def completed_page(message: str, status: int = 200) -> HTMLResponse:
    return HTMLResponse(
        '<!doctype html><html lang="ko"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<title>KW Meet · Google 캘린더</title>'
        f'<main><h1>{escape(message)}</h1><p>KW Meet으로 돌아가 결과를 확인해 주세요.</p></main></html>',
        status_code=status,
        headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"},
    )


def cookie_name(save_id: str) -> str:
    return f"kwmeet_calendar_{save_id}"


@router.post("", status_code=201, response_model=SaveStart)
def begin_save(
    body: EventInput, user: User = Depends(get_current_user),
    db: Session = Depends(get_db), settings: Settings = Depends(get_settings),
):
    redirect = configured_redirect(settings)
    now = int(time())
    db.execute(
        delete(GoogleCalendarSave).where(GoogleCalendarSave.expires_at < now - RETENTION_SECONDS)
    )
    operation = GoogleCalendarSave(
        id=secrets.token_urlsafe(24), user_id=user.id, expires_at=now + AUTH_WINDOW_SECONDS,
        event=body.google_event(user.id),
    )
    db.add(operation)
    db.commit()
    return SaveStart(
        id=operation.id,
        authorization_url=f"{redirect.removesuffix('/callback')}/authorize/{operation.id}",
    )


@router.get("/authorize/{save_id}", include_in_schema=False)
def authorize(
    save_id: str, db: Session = Depends(get_db), settings: Settings = Depends(get_settings),
):
    redirect = configured_redirect(settings)
    state = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(48)
    claimed = db.execute(
        update(GoogleCalendarSave).where(
            GoogleCalendarSave.id == save_id, GoogleCalendarSave.status == "pending",
            GoogleCalendarSave.expires_at > int(time()),
        ).values(state_hash=hashlib.sha256(state.encode()).hexdigest(), code_verifier=verifier)
        .returning(GoogleCalendarSave.id)
    ).scalar_one_or_none()
    db.commit()
    if claimed is None:
        return completed_page("저장 요청이 이미 처리되었거나 만료됐어요.", 410)
    response = RedirectResponse(
        google_calendar.authorization_url(settings, state, verifier), status_code=303,
        headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"},
    )
    response.set_cookie(
        cookie_name(save_id), state, max_age=AUTH_WINDOW_SECONDS, path=CALLBACK_PATH,
        secure=redirect.startswith("https://"), httponly=True, samesite="lax",
    )
    return response


@router.get("/callback", include_in_schema=False)
def callback(
    request: Request, state: Annotated[str, Query(min_length=1, max_length=128)],
    code: Annotated[str | None, Query(max_length=2048)] = None,
    error: Annotated[str | None, Query(max_length=128)] = None,
    db: Session = Depends(get_db), settings: Settings = Depends(get_settings),
):
    redirect = configured_redirect(settings)
    state_hash = hashlib.sha256(state.encode()).hexdigest()
    save_id = db.scalar(
        select(GoogleCalendarSave.id).where(GoogleCalendarSave.state_hash == state_hash)
    )
    cookie = request.cookies.get(cookie_name(save_id), "") if save_id else ""
    cookie_hash = hashlib.sha256(cookie.encode()).hexdigest()
    if save_id is None or not secrets.compare_digest(cookie_hash, state_hash):
        return completed_page("유효한 Google 캘린더 저장 요청을 찾지 못했어요.", 400)

    now = int(time())
    claimed = db.execute(
        update(GoogleCalendarSave).where(
            GoogleCalendarSave.id == save_id, GoogleCalendarSave.state_hash == state_hash,
            GoogleCalendarSave.status == "pending", GoogleCalendarSave.expires_at > now,
        ).values(status="processing", state_hash=None, expires_at=now + 60)
        .returning(GoogleCalendarSave.event, GoogleCalendarSave.code_verifier)
    ).one_or_none()
    db.commit()
    if claimed is None:
        return completed_page("저장 요청이 이미 처리되었거나 만료됐어요.", 410)

    event, verifier = claimed
    event_url = None
    if error == "access_denied":
        status, message = "cancelled", "Google 캘린더 저장을 취소했어요."
    elif error or not code or not verifier or not event:
        status, message = "failed", "Google 계정 연결을 완료하지 못했어요. 다시 시도해 주세요."
    else:
        try:
            with httpx.Client(timeout=10) as client:
                event_url = google_calendar.save_event(client, settings, code, verifier, event)
            status, message = "saved", "Google 캘린더에 저장했어요."
        except google_calendar.CalendarSaveError as exc:
            status, message = "failed", str(exc)
    db.execute(update(GoogleCalendarSave).where(GoogleCalendarSave.id == save_id).values(
        status=status, event_url=event_url, message=message, event=None, code_verifier=None,
    ))
    db.commit()
    response = completed_page(message)
    response.delete_cookie(
        cookie_name(save_id), path=CALLBACK_PATH, secure=redirect.startswith("https://"), httponly=True,
    )
    return response


@router.get("/{save_id}", response_model=SaveResult)
def save_status(
    save_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    operation = db.get(GoogleCalendarSave, save_id)
    if operation is None or operation.user_id != user.id:
        raise HTTPException(404, "일정 저장 요청을 찾지 못했어요.")
    if operation.status in {"pending", "processing"} and operation.expires_at <= int(time()):
        return SaveResult(status="expired", message="저장 요청 시간이 지났어요. 다시 시도해 주세요.")
    return SaveResult(
        status=operation.status, event_url=operation.event_url, message=operation.message,
    )
