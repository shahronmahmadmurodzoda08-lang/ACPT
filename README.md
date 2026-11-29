# ACPT — Anti-Corruption Platform of Tajikistan

**Суроғаи пешбинишуда:** https://acpt.tj

ACPT платформа барои муайянсозӣ, таҳлил ва мониторинги нишонаҳои эҳтимолии хавфҳои коррупсионӣ мебошад.

> **Огоҳӣ:** ACPT коррупсияро исбот намекунад ва шахс ё ширкатро гунаҳкор эълон намекунад. Натиҷаҳо танҳо нишонаҳои эҳтимолӣ буда, бояд аз ҷониби мутахассиси ваколатдор санҷида шаванд.

## Вазъи лоиҳа
- Версия: 0.3.0
- Марҳила: таҳияи таҳкурсии backend ва инфрасохтор
- Маълумот: намунавӣ ё маълумоти кушодаи иҷозатдодашуда
- Пайвастшавӣ ба муассисаҳо ё базаҳои давлатии махфӣ: нест
- Домен: ҳанӯз бояд ба қайд гирифта ва DNS танзим карда шавад

## Модулҳои асосӣ
1. Таҳлили тендерҳо
2. Таҳлили ширкатҳо
3. Таҳлили молиявӣ
4. Таҳлили ҳуҷҷатҳо
5. Идоракунии парвандаҳо ва далелҳо
6. Харитаи хавфҳо ва таҳлил

## Меъмории ниҳоӣ
- Frontend: React + Vite (login, authenticated dashboard, live indicators and case creation wired to API)
- Android: Capacitor (марҳилаи баъдӣ)
- Backend: Python + FastAPI
- Database: PostgreSQL 16 аз оғоз
- ORM: SQLAlchemy 2
- Schema migrations: Alembic
- Authentication: JWT + Argon2 password hashing
- Deployment: Docker Compose + Caddy
- Domain target: acpt.tj

SQLite истифода намешавад. Муҳити санҷиш ва истеҳсол бояд PostgreSQL бошад.

## Сохтори репозитория
```text
ACPT/
├── frontend/
├── backend/
│   ├── app/
│   ├── migrations/
│   └── scripts/
├── database/
├── ai_engine/
├── docs/
├── tests/
├── docker-compose.yml
└── Caddyfile
```

## Оғози backend дар муҳити маҳаллӣ
Талабот: Python 3.12 ва PostgreSQL 16.

1. Ба `backend/.env.example` нигоҳ карда, файли `.env` созед ва `DATABASE_URL`-ро ба PostgreSQL-и худ равона кунед.
2. Вобастагиҳоро насб кунед:
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```
3. Migration-ҳоро иҷро кунед:
```bash
alembic upgrade head
```
4. Аввалин администраторро созед:
```bash
python -m scripts.create_admin
```
5. API-ро оғоз кунед:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## API-и мавҷуда
- `GET /api/health` — санҷиши пайвасти база
- `GET /api/v1/modules` — рӯйхати модулҳо
- `POST /api/v1/auth/register` — дархости сабти ном (ҳисоб ғайрифаъол мемонад)
- `POST /api/v1/auth/token` — гирифтани JWT
- `GET /api/v1/auth/me` — маълумоти корбари воридшуда
- `POST /api/v1/indicators` ва `GET /api/v1/indicators`
- `POST /api/v1/cases` ва `GET /api/v1/cases`
- `POST /api/v1/cases/{id}/evidence`
- `GET /api/v1/cases/{id}/evidence`
- `PATCH /api/v1/cases/{id}` — тағйири марҳила ва масъул
- `GET /api/v1/admin/users` — рӯйхати корбарон, танҳо администратор
- `PATCH /api/v1/admin/users/{id}?role=...` — тағйири нақш
- `POST /api/v1/admin/users/{id}/activate` — фаъолсозии ҳисоб
- `GET /api/v1/audit` — танҳо администратор

### Интерфейси пайвастшуда
- Воридшавӣ тавассути JWT token.
- Маълумоти корбар аз `/auth/me` гирифта мешавад.
- Панели идоракунӣ аз API нишондиҳандаҳо ва парвандаҳоро мехонад.
- Формаи эҷоди парванда ба PostgreSQL сабт мекунад.
- Илова ва дидани далелҳо аз дохили парванда.
- Тағйири марҳилаи парванда ва таъини масъул.
- Панели администратор барои фаъолсозии ҳисоб ва тағйири нақш.
- Ҷустуҷӯ рӯйхати нишонаҳои гирифташударо филтр мекунад.
- Сохтани production frontend дар GitHub Actions санҷида мешавад.

## Нақшҳо
- `admin` — идоракунии система ва корбарон
- `analyst` — сабт ва таҳлили нишонаҳо, эҷоди парванда
- `investigator` — баррасии парванда ва иловаи далел
- `viewer` — дидани маълумоти иҷозатдодашуда

Сабти ном ҳисоби фаъол намесозад. Администратор бояд онро фаъол кунад. Аввалин администратор бо скрипти маҳаллӣ сохта мешавад.

## Санҷишҳо
```bash
pip install -r backend/requirements.txt pytest
pytest -q
```
GitHub Actions низ санҷишҳои воҳидиро ҳангоми push ва pull request иҷро мекунад.

## Амният ва маҳдудиятҳо
- Паролҳо бо Argon2 hash мешаванд; матни аслии парол нигоҳ дошта намешавад.
- JWT secret-и истеҳсолӣ бояд беназир ва на камтар аз 48 аломат бошад.
- Сабтҳои audit дар PostgreSQL бо trigger аз UPDATE/DELETE муҳофизат мешаванд; барои тамомияти баландтар ҳуқуқҳои DB ва backup низ бояд ҷудо идора шаванд.
- Пеш аз истифодаи расмӣ иҷозат, санҷиши амният, идоракунии нусхаҳои эҳтиётӣ ва созишномаи дастрасӣ ба маълумот зарур аст.
- Калидҳо, паролҳо ва маълумоти махфиро ба GitHub commit накунед.
- Домен ва VPS ҳанӯз ба таври воқеӣ танзим нашудаанд.

## Вазъи санҷиши иҷроӣ
Файлҳо ба репозитория ворид шудаанд. То иҷро шудани GitHub Actions ва санҷиши интегратсионӣ бо PostgreSQL, backend-и навро санҷидашудаи истеҳсолӣ ҳисоб накунед.
