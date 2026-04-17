from flask import Blueprint, jsonify

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/signup", methods=["POST"])
def signup():
    """Auth is handled by Supabase on the frontend."""
    return jsonify({
        "message": "Use Supabase Auth on frontend. This endpoint is a placeholder."
    }), 200


@auth_bp.route("/login", methods=["POST"])
def login():
    """Auth is handled by Supabase on the frontend."""
    return jsonify({
        "message": "Use Supabase Auth on frontend. This endpoint is a placeholder."
    }), 200
