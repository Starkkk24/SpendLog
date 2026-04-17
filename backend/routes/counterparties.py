from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from extensions import db
from models import Counterparty, Split
from middleware import require_auth

counterparties_bp = Blueprint("counterparties", __name__)


@counterparties_bp.route("/", methods=["GET"])
@require_auth
def list_counterparties(user_id):
    """
    GET /api/counterparties/
    Returns all counterparties with net balances + global totals.
    """
    counterparties = Counterparty.query.filter_by(user_id=user_id).all()

    total_lent     = sum(c.total_lent()     for c in counterparties)
    total_borrowed = sum(c.total_borrowed() for c in counterparties)

    return jsonify({
        "counterparties":  [c.to_dict() for c in counterparties],
        "total_lent":      total_lent,
        "total_borrowed":  total_borrowed,
        "net_lending":     total_lent - total_borrowed,
    }), 200


@counterparties_bp.route("/", methods=["POST"])
@require_auth
def create_counterparty(user_id):
    """POST /api/counterparties/ — body: { name }"""
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()

    if not name:
        return jsonify({"error": "name is required"}), 400

    # Prevent duplicates per user
    existing = Counterparty.query.filter_by(name=name, user_id=user_id).first()
    if existing:
        return jsonify({"error": "Counterparty with this name already exists"}), 409

    cp = Counterparty(name=name, user_id=user_id)
    db.session.add(cp)
    db.session.commit()
    return jsonify(cp.to_dict()), 201


@counterparties_bp.route("/<int:cp_id>", methods=["GET"])
@require_auth
def get_counterparty(user_id, cp_id):
    """GET /api/counterparties/<id> — full ledger with all splits."""
    cp = Counterparty.query.filter_by(id=cp_id, user_id=user_id).first()
    if not cp:
        return jsonify({"error": "Counterparty not found"}), 404

    return jsonify(cp.to_dict(include_splits=True)), 200


@counterparties_bp.route("/<int:cp_id>", methods=["DELETE"])
@require_auth
def delete_counterparty(user_id, cp_id):
    """DELETE /api/counterparties/<id> — only allowed if all splits are settled."""
    cp = Counterparty.query.filter_by(id=cp_id, user_id=user_id).first()
    if not cp:
        return jsonify({"error": "Counterparty not found"}), 404

    unsettled_count = cp.splits.filter_by(settled=False).count()
    if unsettled_count > 0:
        return jsonify({
            "error": f"Cannot delete: {unsettled_count} unsettled split(s) remain"
        }), 409

    db.session.delete(cp)
    db.session.commit()
    return jsonify({"message": "Counterparty deleted"}), 200


@counterparties_bp.route("/splits/<int:split_id>/settle", methods=["PATCH"])
@require_auth
def settle_split(user_id, split_id):
    """PATCH /api/counterparties/splits/<id>/settle — mark a split as settled."""
    # Verify the split belongs to this user via the transaction
    split = (
        Split.query
        .join(Split.transaction)
        .filter(Split.id == split_id)
        .filter_by(user_id=user_id)
        .first()
    )
    if not split:
        return jsonify({"error": "Split not found"}), 404

    if split.settled:
        return jsonify({"error": "Split is already settled"}), 409

    split.settled    = True
    split.settled_at = datetime.now(timezone.utc)
    db.session.commit()
    return jsonify(split.to_dict()), 200
