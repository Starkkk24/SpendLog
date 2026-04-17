from flask import Blueprint, request, jsonify
from extensions import db
from models import Category
from middleware import require_auth

categories_bp = Blueprint("categories", __name__)


@categories_bp.route("/", methods=["GET"])
@require_auth
def list_categories(user_id):
    """
    GET /api/categories/
    Returns predefined (user_id=NULL) + the user's custom categories.
    """
    categories = Category.query.filter(
        (Category.user_id == None) | (Category.user_id == user_id)
    ).order_by(Category.user_id.nulls_first(), Category.name).all()

    return jsonify({"categories": [c.to_dict() for c in categories]}), 200


@categories_bp.route("/", methods=["POST"])
@require_auth
def create_category(user_id):
    """POST /api/categories/ — body: { name, icon (opt) }"""
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()

    if not name:
        return jsonify({"error": "name is required"}), 400

    # Prevent duplicate custom categories per user
    existing = Category.query.filter_by(name=name, user_id=user_id).first()
    if existing:
        return jsonify({"error": "Category with this name already exists"}), 409

    category = Category(
        name    = name,
        icon    = (data.get("icon") or "").strip() or None,
        user_id = user_id,
    )
    db.session.add(category)
    db.session.commit()
    return jsonify(category.to_dict()), 201
