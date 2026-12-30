"""Supabase Auth 토큰(JWT) 검증.

AUTH_MODE=dev 에서는 토큰 없이 'dev-user' 로 통과한다. `Bearer dev:<id>` 로 다른 사용자를 지정할 수 있다.
"""

from dataclasses import dataclass
from functools import lru_cache

import jwt
from fastapi import Header

from .config import get_settings
from .errors import ApiError

DEV_USER_ID = "dev-user"
DEV_TOKEN_PREFIX = "dev:"


@dataclass
class AuthUser:
    id: str
    email: str = ""


@lru_cache
def _jwks_client() -> jwt.PyJWKClient:
    base_url = get_settings().supabase_url.rstrip("/")
    return jwt.PyJWKClient(f"{base_url}/auth/v1/.well-known/jwks.json", cache_keys=True)


def _decode_token(token: str) -> dict:
    """JWT Secret 이 설정돼 있으면 HS256, 아니면 프로젝트의 JWKS 공개키로 검증한다."""
    secret = get_settings().supabase_jwt_secret
    try:
        if secret:
            return jwt.decode(token, secret, algorithms=["HS256"], audience="authenticated")
        key = _jwks_client().get_signing_key_from_jwt(token).key
        return jwt.decode(token, key, algorithms=["ES256", "RS256"], audience="authenticated")
    except jwt.ExpiredSignatureError as e:
        raise ApiError(401, "UNAUTHORIZED", "로그인이 만료됐어요. 다시 로그인해 주세요.") from e
    except jwt.PyJWTError as e:
        raise ApiError(401, "UNAUTHORIZED", "로그인 정보를 확인할 수 없어요.") from e


def _bearer_token(authorization: str | None) -> str:
    scheme, _, token = (authorization or "").partition(" ")
    return token.strip() if scheme.lower() == "bearer" else ""


def current_user(authorization: str | None = Header(default=None)) -> AuthUser:
    token = _bearer_token(authorization)
    if get_settings().auth_mode == "dev":
        if token.startswith(DEV_TOKEN_PREFIX):
            return AuthUser(id=token.removeprefix(DEV_TOKEN_PREFIX) or DEV_USER_ID)
        return AuthUser(id=DEV_USER_ID, email="dev@example.com")
    if not token:
        raise ApiError(401, "UNAUTHORIZED", "로그인이 필요해요.")
    claims = _decode_token(token)
    return AuthUser(id=str(claims.get("sub")), email=str(claims.get("email") or ""))
