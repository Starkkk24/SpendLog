from datetime import datetime, timezone
from sqlalchemy import func
from extensions import db


# ---------------------------------------------------------------------------
# Category
# ---------------------------------------------------------------------------

class Category(db.Model):
    __tablename__ = "categories"

    id         = db.Column(db.Integer, primary_key=True)
    name       = db.Column(db.String(100), nullable=False)
    icon       = db.Column(db.String(50))
    # NULL = predefined / system-wide; set = user-created custom category
    user_id    = db.Column(db.String(36), nullable=True)

    def to_dict(self):
        return {
            "id":      self.id,
            "name":    self.name,
            "icon":    self.icon,
            "user_id": self.user_id,
        }

    @staticmethod
    def seed_defaults():
        """Insert predefined categories if the table is empty of system rows."""
        defaults = [
            {"name": "Food & Dining",   "icon": "🍔"},
            {"name": "Transport",       "icon": "🚗"},
            {"name": "Shopping",        "icon": "🛍️"},
            {"name": "Entertainment",   "icon": "🎬"},
            {"name": "Health",          "icon": "💊"},
            {"name": "Utilities",       "icon": "💡"},
            {"name": "Rent",            "icon": "🏠"},
            {"name": "Salary",          "icon": "💼"},
            {"name": "Freelance",       "icon": "💻"},
            {"name": "Other",           "icon": "📦"},
        ]
        for item in defaults:
            exists = Category.query.filter_by(name=item["name"], user_id=None).first()
            if not exists:
                db.session.add(Category(name=item["name"], icon=item["icon"], user_id=None))
        db.session.commit()


# ---------------------------------------------------------------------------
# Counterparty
# ---------------------------------------------------------------------------

class Counterparty(db.Model):
    __tablename__ = "counterparties"

    id         = db.Column(db.Integer, primary_key=True)
    name       = db.Column(db.String(150), nullable=False)
    user_id    = db.Column(db.String(36), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationship for easy access
    splits = db.relationship("Split", backref="counterparty", lazy="dynamic")

    # --- Balance helpers (unsettled splits only) ---

    def total_lent(self):
        """Sum of unsettled amounts where YOU lent money to this counterparty."""
        result = (
            db.session.query(func.coalesce(func.sum(Split.amount), 0))
            .filter(
                Split.counterparty_id == self.id,
                Split.split_type == "lend",
                Split.settled == False,
            )
            .scalar()
        )
        return float(result)

    def total_borrowed(self):
        """Sum of unsettled amounts where YOU borrowed money from this counterparty."""
        result = (
            db.session.query(func.coalesce(func.sum(Split.amount), 0))
            .filter(
                Split.counterparty_id == self.id,
                Split.split_type == "borrow",
                Split.settled == False,
            )
            .scalar()
        )
        return float(result)

    def net_balance(self):
        """Positive = they owe you; negative = you owe them."""
        return self.total_lent() - self.total_borrowed()

    def to_dict(self, include_splits=False):
        data = {
            "id":             self.id,
            "name":           self.name,
            "user_id":        self.user_id,
            "created_at":     self.created_at.isoformat() if self.created_at else None,
            "net_balance":    self.net_balance(),
            "total_lent":     self.total_lent(),
            "total_borrowed": self.total_borrowed(),
        }
        if include_splits:
            data["splits"] = [s.to_dict() for s in self.splits.order_by(Split.created_at.desc())]
        return data


# ---------------------------------------------------------------------------
# Transaction
# ---------------------------------------------------------------------------

class Transaction(db.Model):
    __tablename__ = "transactions"

    id               = db.Column(db.Integer, primary_key=True)
    amount           = db.Column(db.Numeric(12, 2), nullable=False)
    transaction_type = db.Column(db.String(10), nullable=False)   # 'income' | 'expense'
    category_id      = db.Column(db.Integer, db.ForeignKey("categories.id"), nullable=True)
    note             = db.Column(db.Text)
    date             = db.Column(db.Date, nullable=False)
    time             = db.Column(db.Time)
    user_id          = db.Column(db.String(36), nullable=False)
    created_at       = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    category = db.relationship("Category", backref="transactions")
    splits   = db.relationship("Split", backref="transaction", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id":               self.id,
            "amount":           float(self.amount),
            "transaction_type": self.transaction_type,
            "category_id":      self.category_id,
            "category":         self.category.to_dict() if self.category else None,
            "note":             self.note,
            "date":             self.date.isoformat() if self.date else None,
            "time":             self.time.isoformat() if self.time else None,
            "user_id":          self.user_id,
            "created_at":       self.created_at.isoformat() if self.created_at else None,
            "splits":           [s.to_dict() for s in self.splits],
        }


# ---------------------------------------------------------------------------
# Split
# ---------------------------------------------------------------------------

class Split(db.Model):
    __tablename__ = "splits"

    id               = db.Column(db.Integer, primary_key=True)
    transaction_id   = db.Column(db.Integer, db.ForeignKey("transactions.id"), nullable=False)
    counterparty_id  = db.Column(db.Integer, db.ForeignKey("counterparties.id"), nullable=False)
    amount           = db.Column(db.Numeric(12, 2), nullable=False)
    split_type       = db.Column(db.String(10), nullable=False)  # 'lend' | 'borrow'
    settled          = db.Column(db.Boolean, default=False, nullable=False)
    settled_at       = db.Column(db.DateTime, nullable=True)
    created_at       = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id":              self.id,
            "transaction_id":  self.transaction_id,
            "counterparty_id": self.counterparty_id,
            "counterparty":    self.counterparty.name if self.counterparty else None,
            "amount":          float(self.amount),
            "split_type":      self.split_type,
            "settled":         self.settled,
            "settled_at":      self.settled_at.isoformat() if self.settled_at else None,
            "created_at":      self.created_at.isoformat() if self.created_at else None,
        }


# ---------------------------------------------------------------------------
# Ledger  (utility — not a DB model)
# ---------------------------------------------------------------------------

class Ledger:
    """Aggregation helpers for dashboard/summary views."""

    @staticmethod
    def global_summary(user_id: str) -> dict:
        """Total income, expense, net, and lend/borrow balances for the user."""
        income = (
            db.session.query(func.coalesce(func.sum(Transaction.amount), 0))
            .filter(Transaction.user_id == user_id, Transaction.transaction_type == "income")
            .scalar()
        )
        expense = (
            db.session.query(func.coalesce(func.sum(Transaction.amount), 0))
            .filter(Transaction.user_id == user_id, Transaction.transaction_type == "expense")
            .scalar()
        )

        # Lent / borrowed across all counterparties (unsettled only)
        lent = (
            db.session.query(func.coalesce(func.sum(Split.amount), 0))
            .join(Transaction, Split.transaction_id == Transaction.id)
            .filter(Transaction.user_id == user_id, Split.split_type == "lend", Split.settled == False)
            .scalar()
        )
        borrowed = (
            db.session.query(func.coalesce(func.sum(Split.amount), 0))
            .join(Transaction, Split.transaction_id == Transaction.id)
            .filter(Transaction.user_id == user_id, Split.split_type == "borrow", Split.settled == False)
            .scalar()
        )

        income  = float(income)
        expense = float(expense)
        lent    = float(lent)
        borrowed = float(borrowed)

        return {
            "total_income":   income,
            "total_expense":  expense,
            "net":            income - expense,
            "total_lent":     lent,
            "total_borrowed": borrowed,
            "net_lending":    lent - borrowed,
        }

    @staticmethod
    def monthly_summary(user_id: str, month: int, year: int) -> dict:
        """Income, expense, net for a specific month/year."""
        income = (
            db.session.query(func.coalesce(func.sum(Transaction.amount), 0))
            .filter(
                Transaction.user_id == user_id,
                Transaction.transaction_type == "income",
                func.extract("month", Transaction.date) == month,
                func.extract("year",  Transaction.date) == year,
            )
            .scalar()
        )
        expense = (
            db.session.query(func.coalesce(func.sum(Transaction.amount), 0))
            .filter(
                Transaction.user_id == user_id,
                Transaction.transaction_type == "expense",
                func.extract("month", Transaction.date) == month,
                func.extract("year",  Transaction.date) == year,
            )
            .scalar()
        )

        income  = float(income)
        expense = float(expense)

        return {
            "month":          month,
            "year":           year,
            "total_income":   income,
            "total_expense":  expense,
            "net":            income - expense,
        }
