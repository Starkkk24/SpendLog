import os
import urllib.error
from functools import wraps
from flask import request, jsonify
import jwt as pyjwt
from jwt import PyJWKClient, PyJWKClientError

# Supabase JWKS endpoint — public keys for ES256 token verification
JWKS_URL = "https://vjnypuaatapvljhwfhli.supabase.co/auth/v1/.well-known/jwks.json"

_jwks_client = PyJWKClient(JWKS_URL)
JWT_SECRET = os.environ.get("JWT_SECRET")


def _decode_token(token: str) -> dict:
    header = pyjwt.get_unverified_header(token)
    algorithm = header.get("alg")

    if algorithm == "HS256":
        if not JWT_SECRET:
            raise pyjwt.InvalidTokenError("JWT_SECRET is not configured for HS256 tokens")
        return pyjwt.decode(
            token,
            JWT_SECRET,
            algorithms=["HS256"],
            options={"verify_aud": False},
        )

    if not algorithm:
        raise pyjwt.InvalidTokenError("Token missing alg header")

    signing_key = _jwks_client.get_signing_key_from_jwt(token)
    return pyjwt.decode(
        token,
        signing_key.key,
        algorithms=[algorithm],
        options={"verify_aud": False},
    )


def require_auth(f):
    """
    Decorator that validates a Supabase-issued JWT (ES256) from the Authorization header.
    Fetches the signing key from Supabase's JWKS endpoint and verifies the token.
    Injects `user_id` (the UUID from the `sub` claim) as the first argument
    to the wrapped route function.

    Usage:
        @bp.route("/")
        @require_auth
        def my_route(user_id):
            ...
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")

        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Missing or malformed Authorization header"}), 401

        token = auth_header.split(" ", 1)[1]

        try:
            payload = _decode_token(token)
        except pyjwt.ExpiredSignatureError:
            return jsonify({"error": "Token has expired"}), 401
        except (PyJWKClientError, urllib.error.URLError) as e:
            return jsonify({"error": f"Could not verify token signature: {str(e)}"}), 401
        except pyjwt.InvalidTokenError as e:
            return jsonify({"error": f"Invalid token: {str(e)}"}), 401

        user_id = payload.get("sub")
        if not user_id:
            return jsonify({"error": "Token missing sub claim"}), 401

        return f(user_id, *args, **kwargs)

    return decorated
