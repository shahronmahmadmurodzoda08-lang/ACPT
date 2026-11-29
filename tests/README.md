# Санҷишҳо

Санҷишҳои воҳидӣ:
```bash
pip install -r backend/requirements.txt pytest
pytest -q
```

Санҷишҳои PostgreSQL ва migration бояд дар базаи махсуси санҷишӣ иҷро шаванд:
```bash
cd backend
alembic upgrade head
```

Намунаи эҷоди аввалин администратор (пас аз migration):
```bash
cd backend
python -m scripts.create_admin
```

То иҷрои санҷишҳои интегратсионӣ дар PostgreSQL, система барои истифодаи воқеӣ тасдиқшуда ҳисобида намешавад.
