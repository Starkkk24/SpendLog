from datetime import date, time
from flask import Blueprint, request, jsonify
from extensions import db
from models import Transaction, Split, Counterparty
from middleware import require_auth

transactions_bp = Blueprint("transactions", __name__)


@transactions_bp.route("/", methods=["GET"])
@require_auth
def list_transactions(user_id):
    """
    GET /api/transactions/
    Optional query params: ?month=4&year=2026
    Returns transactions list + income/expense totals.
    """
    month = request.args.get("month", type=int)
    year  = request.args.get("year",  type=int)

    query = Transaction.query.filter_by(user_id=user_id)

    if month and year:
        query = query.filter(
            db.extract("month", Transaction.date) == month,
            db.extract("year",  Transaction.date) == year,
        )
    elif month or year:
        return jsonify({"error": "Provide both month and year, or neither"}), 400

    transactions = query.order_by(Transaction.date.desc(), Transaction.created_at.desc()).all()

    total_income  = sum(float(t.amount) for t in transactions if t.transaction_type == "income")
    total_expense = sum(float(t.amount) for t in transactions if t.transaction_type == "expense")

    return jsonify({
        "transactions":  [t.to_dict() for t in transactions],
        "total_income":  total_income,
        "total_expense": total_expense,
        "net":           total_income - total_expense,
    }), 200


@transactions_bp.route("/", methods=["POST"])
@require_auth
def create_transaction(user_id):
    """
    POST /api/transactions/
    Body:
      amount, transaction_type, category_id (opt), note (opt), date, time (opt)
      split (opt): { counterparty_id | counterparty_name, amount, split_type }
    """
    data = request.get_json(silent=True) or {}

    # --- Validate required fields ---
    required = ("amount", "transaction_type", "date")
    missing = [f for f in required if f not in data]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    if data["transaction_type"] not in ("income", "expense"):
        return jsonify({"error": "transaction_type must be 'income' or 'expense'"}), 400

    # --- Parse date/time ---
    try:
        txn_date = date.fromisoformat(data["date"])
    except ValueError:
        return jsonify({"error": "Invalid date format, expected YYYY-MM-DD"}), 400

    txn_time = None
    if data.get("time"):
        try:
            txn_time = time.fromisoformat(data["time"])
        except ValueError:
            return jsonify({"error": "Invalid time format, expected HH:MM or HH:MM:SS"}), 400

    # --- Create transaction ---
    transaction = Transaction(
        amount           = data["amount"],
        transaction_type = data["transaction_type"],
        category_id      = data.get("category_id"),
        note             = data.get("note"),
        date             = txn_date,
        time             = txn_time,
        user_id          = user_id,
    )
    db.session.add(transaction)
    db.session.flush()  # get transaction.id before committing

    # --- Optional split ---
    split_data = data.get("split")
    if split_data:
        error = _attach_split(transaction, split_data, user_id)
        if error:
            db.session.rollback()
            return jsonify({"error": error}), 400

    db.session.commit()
    return jsonify(transaction.to_dict()), 201


@transactions_bp.route("/<int:txn_id>", methods=["DELETE"])
@require_auth
def delete_transaction(user_id, txn_id):
    """DELETE /api/transactions/<id> — deletes transaction and cascades to splits."""
    transaction = Transaction.query.filter_by(id=txn_id, user_id=user_id).first()
    if not transaction:
        return jsonify({"error": "Transaction not found"}), 404

    db.session.delete(transaction)
    db.session.commit()
    return jsonify({"message": "Transaction deleted"}), 200


# ---------------------------------------------------------------------------
# Internal helper
# ---------------------------------------------------------------------------

def _attach_split(transaction: Transaction, split_data: dict, user_id: str):
    """
    Validate split payload and attach a Split to the transaction.
    Returns an error string on failure, None on success.
    """
    if "split_type" not in split_data:
        return "split.split_type is required ('lend' or 'borrow')"
    if split_data["split_type"] not in ("lend", "borrow"):
        return "split.split_type must be 'lend' or 'borrow'"
    if "amount" not in split_data:
        return "split.amount is required"

    # Resolve counterparty
    counterparty = None
    if "counterparty_id" in split_data:
        counterparty = Counterparty.query.filter_by(
            id=split_data["counterparty_id"], user_id=user_id
        ).first()
        if not counterparty:
            return "Counterparty not found"
    elif "counterparty_name" in split_data:
        name = split_data["counterparty_name"].strip()
        if not name:
            return "counterparty_name cannot be empty"
        counterparty = Counterparty.query.filter_by(name=name, user_id=user_id).first()
        if not counterparty:
            # Create on the fly
            counterparty = Counterparty(name=name, user_id=user_id)
            db.session.add(counterparty)
            db.session.flush()
    else:
        return "split requires counterparty_id or counterparty_name"

    split = Split(
        transaction_id  = transaction.id,
        counterparty_id = counterparty.id,
        amount          = split_data["amount"],
        split_type      = split_data["split_type"],
    )
    db.session.add(split)
    return None
