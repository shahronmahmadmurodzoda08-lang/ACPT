"""Create the first ACPT administrator interactively.

Run from backend/: python -m scripts.create_admin
"""
from getpass import getpass
from sqlalchemy import select
from app.database import SessionLocal
from app.models import User
from app.security import hash_password

def main():
    username = input("Admin username: ").strip()
    if len(username) < 4 or not all(c.isalnum() or c in "_.-" for c in username):
        raise SystemExit("Username must be at least 4 characters and use letters, digits, _, . or -.")
    password = getpass("Admin password (12+ characters): ")
    confirm = getpass("Repeat password: ")
    if len(password) < 12:
        raise SystemExit("Password must contain at least 12 characters.")
    if password != confirm:
        raise SystemExit("Passwords do not match.")
    with SessionLocal() as db:
        if db.scalar(select(User).where(User.username == username)):
            raise SystemExit("Username already exists.")
        user = User(username=username, password_hash=hash_password(password), role="admin", is_active=True)
        db.add(user)
        db.commit()
        print(f"Administrator '{username}' created. Keep the credentials private.")

if __name__ == "__main__":
    main()
