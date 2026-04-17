import urllib.request
import json
from functools import wraps
from flask import request, jsonify
import jwt as pyjwt
from jwt import PyJWKClient

# Supabase JWKS endpoint — public keys for ES256 token verification
JWKS_URL = "https://vjnypuaatapvljhwfhli.supabase.co/auth/v1/.well-known/jwks.json"

_jwks_client = PyJWKClient(JWKS_URL)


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
            # Fetch the signing key that matches the token's kid header
            signing_key = _jwks_client.get_signing_key_from_jwt(token)

            payload = pyjwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256"],
                options={"verify_aud": False},
            )
        except pyjwt.ExpiredSignatureError:
            return jsonify({"error": "Token has expired"}), 401
        except pyjwt.InvalidTokenError as e:
            return jsonify({"error": f"Invalid token: {str(e)}"}), 401

        user_id = payload.get("sub")
        if not user_id:
            return jsonify({"error": "Token missing sub claim"}), 401

        return f(user_id, *args, **kwargs)

    return decorated
