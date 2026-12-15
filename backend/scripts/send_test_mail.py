"""메일 설정 확인용: 지금 설정(.env 또는 환경변수)으로 테스트 메일 1통을 보낸다.

    python scripts/send_test_mail.py 받을주소@example.com

성공하면 받은편지함(없으면 스팸함)에 '[KW Meet] 메일 발송 테스트'가 온다.
실패하면 SMTP 오류 종류와 고칠 점을 출력한다. 비밀번호는 출력하지 않는다.
"""

import smtplib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import get_settings  # noqa: E402
from app.services.mail import Mail, build_mailer  # noqa: E402

HINTS = {
    smtplib.SMTPAuthenticationError: (
        "로그인 실패. Gmail이면 일반 비밀번호가 아니라 '앱 비밀번호'(16자리)를 "
        "SMTP_PASSWORD에 넣어야 해요. 2단계 인증을 켜야 앱 비밀번호를 만들 수 있어요."
    ),
    smtplib.SMTPSenderRefused: "보내는 주소(MAIL_FROM)가 로그인한 계정과 다르면 거절될 수 있어요.",
    TimeoutError: "SMTP 서버에 연결하지 못했어요. SMTP_HOST·SMTP_PORT·SMTP_SECURITY를 확인하세요.",
    ConnectionRefusedError: (
        "SMTP 서버가 연결을 거절했어요. 포트(587=starttls, 465=ssl)를 확인하세요."
    ),
}


def main() -> int:
    if len(sys.argv) != 2 or "@" not in sys.argv[1]:
        print("사용법: python scripts/send_test_mail.py 받을주소@example.com")
        return 2
    s = get_settings()
    print(
        f"MAIL_BACKEND={s.mail_backend}  SMTP_HOST={s.smtp_host}  SMTP_PORT={s.smtp_port}  "
        f"SMTP_SECURITY={s.smtp_security}  SMTP_USERNAME={s.smtp_username}  "
        f"MAIL_FROM={s.mail_from or s.smtp_username}  "
        f"SMTP_PASSWORD={'(있음)' if s.smtp_password else '(비어 있음)'}"
    )
    if s.mail_backend == "console":
        print("MAIL_BACKEND=console이라 실제로 보내지 않고 출력만 해요. smtp로 바꿔야 발송됩니다.")
    try:
        mailer = build_mailer(
            s.mail_backend,
            host=s.smtp_host,
            port=s.smtp_port,
            username=s.smtp_username,
            password=s.smtp_password,
            sender=s.mail_from,
            security=s.smtp_security,
        )
        mailer.send(
            Mail(
                to=sys.argv[1],
                subject="[KW Meet] 메일 발송 테스트",
                body="이 메일이 보이면 비밀번호 찾기·초대 메일도 같은 설정으로 발송됩니다.",
            )
        )
    except Exception as e:  # 어떤 오류든 원인을 보여준다
        hint = next((h for t, h in HINTS.items() if isinstance(e, t)), "")
        print(f"실패: {e.__class__.__name__}: {e}")
        if hint:
            print("확인할 점:", hint)
        return 1
    print("보냈어요. 받은편지함과 스팸함을 확인하세요." if s.mail_backend == "smtp" else "출력 끝.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
