import os
from urllib.parse import urlparse
from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
from extensions import db, jwt

load_dotenv()


def create_app():
    app = Flask(__name__)

    # --- Config ---
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ["SUPABASE_DB_URL"]
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.environ["JWT_SECRET"]

    # --- Init extensions ---
    db.init_app(app)
    jwt.init_app(app)
    CORS(app)

    # --- Register blueprints ---
    from routes.auth import auth_bp
    from routes.transactions import transactions_bp
    from routes.counterparties import counterparties_bp
    from routes.categories import categories_bp

    app.register_blueprint(auth_bp,           url_prefix="/api/auth")
    app.register_blueprint(transactions_bp,   url_prefix="/api/transactions")
    app.register_blueprint(counterparties_bp, url_prefix="/api/counterparties")
    app.register_blueprint(categories_bp,     url_prefix="/api/categories")

    # Log DB host on startup for connection verification
    parsed = urlparse(app.config["SQLALCHEMY_DATABASE_URI"])
    print(f" * Database host: {parsed.hostname}:{parsed.port} (user: {parsed.username})")

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", debug=True)
