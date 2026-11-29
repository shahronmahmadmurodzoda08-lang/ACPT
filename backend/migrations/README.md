# Database migrations

ACPT uses PostgreSQL from the beginning. SQLite is not used.

Create a migration after changing SQLAlchemy models:
```bash
alembic revision --autogenerate -m "describe change"
alembic upgrade head
```

The initial migration is in `versions/0001_initial.py`.
