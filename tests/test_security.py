import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

from app.security import hash_password, verify_password, create_access_token, decode_access_token


def test_password_is_hashed_and_verifiable():
    raw = "Example-Strong-Password-123!"
    encoded = hash_password(raw)
    assert encoded != raw
    assert verify_password(raw, encoded)
    assert not verify_password("wrong-password", encoded)


def test_access_token_round_trip():
    token = create_access_token("42", "analyst")
    payload = decode_access_token(token)
    assert payload["sub"] == "42"
    assert payload["role"] == "analyst"
