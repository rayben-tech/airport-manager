# Airport Manager

A demo app for **Mohammed V International Airport (CMN, Casablanca)**: a mobile web app for passengers (next flight, flight search, my flights, baggage, interactive terminal map with walking directions, shops and services, profile) and a desktop dashboard for administrators. All screens are in French.

## Tech stack

| Part | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, lucide-react |
| Backend | Python, FastAPI, SQLAlchemy 2, PyMySQL, Pydantic 2, JWT authentication (bcrypt passwords) |
| Database | MySQL 5.7 or 8.x |

## Prerequisites

- **MySQL** 5.7 or 8.x (MySQL Workbench or the `mysql` command line)
- **Python 3.11+**
- **Node.js** 20+ (with npm)

## Getting started

1. **Clone the repository**

   ```bash
   git clone <repository-url> airport-manager
   cd airport-manager
   ```

2. **Create the database**: run SQL files 01 to 06 of `database/` **in order**, then run 07 to add the illustrative restaurants to the map. In MySQL Workbench, open each file and click the lightning bolt. From a terminal:

   ```bash
   mysql -u root -p < database/01_schema.sql
   mysql -u root -p < database/02_reference_data.sql
   mysql -u root -p < database/03_map_and_places.sql
   mysql -u root -p < database/04_flights.sql
   mysql -u root -p < database/05_users_and_bookings.sql
   mysql -u root -p < database/06_extras.sql
   mysql -u root -p < database/07_demo_restaurants.sql
   mysql -u root -p < database/08_broadcast_alerts.sql
   mysql -u root -p < database/09_flight_change_log.sql
   mysql -u root -p < database/10_rename_demo_passenger_email.sql
   ```

   `01_schema.sql` drops and recreates the `airport_manager` database. The restaurants in 07 are illustrative sample data, not verified airport tenants, and that script is safe to re-run. Files 02 to 06 initialize the demo data. `database/queries.sql` contains 12 example queries.

   To upgrade an existing demo database for alert history and flight change auditing, run 08 and 09 only. Do not rerun 01 on a database whose data you need to keep.

3. **Configure the backend**: copy `backend/.env.example` to `backend/.env`, then fill in:

   - `DATABASE_URL`: the app's restricted MySQL account, for example `mysql://airport_app:your-password@localhost:3306/airport_manager` (use root only for local database initialization)
   - `JWT_SECRET`: any long random string
   - keep `APP_NOW=2026-11-18T08:00:00`: the demo data is centered on 18 November 2026, so this fixes the backend's "now" (next flight, upcoming flights, dashboard)

4. **Install the backend** (from `backend/`):

   ```bash
   cd backend
   python -m venv .venv
   # Windows:      .venv\Scripts\activate
   # macOS/Linux:  source .venv/bin/activate
   pip install -r requirements.txt
   ```

5. **Start the backend** (still in `backend/`, with the virtualenv active):

   ```bash
   uvicorn app.main:app --reload
   ```

6. **Check the API**: open <http://localhost:8000/docs>. `GET /api/health` must answer `{"status": "ok"}`.

7. **Start the frontend** (in a second terminal):

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   The frontend calls `http://localhost:8000/api` by default. To configure a support phone, copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_SUPPORT_PHONE` to the number in international format (for example, `+212...`). You can also set `VITE_API_URL=https://your-backend/api` there when using another backend.

8. **Open the app**: <http://localhost:5173>

## Demo accounts

For local demonstration only. These credentials are public by design, and the production API refuses to start if the seeded demo accounts are present. Never use the demo seed files or credentials with real passenger data.

| Role | Email | Password |
|---|---|---|
| Passenger | `voyageur@email.com` | `demo1234` |
| Administrator (dashboard at `/admin`) | `admin@airport.ma` | `admin1234` |

## Production security and privacy

This repository is a demonstration, not a production-ready passenger or payment service. Do not use the destructive/demo SQL scripts with production data: `database/01_schema.sql` drops and recreates the database, and scripts 05–06 add public demo accounts and records. Review [SECURITY_AND_PRIVACY.md](SECURITY_AND_PRIVACY.md) before any deployment; production requires HTTPS, strong host-managed secrets, exact HTTPS CORS origins, a clean database, trusted-edge rate limits, a privacy notice, and the applicable CNDP/legal review before collecting personal data.

## Operational visibility

The admin dashboard can update a flight's status and gate, show the latest 50 changes with the admin account and before/after values, and review or close broadcast alerts. Flight changes are written to `flight_change_log` and notify passengers with confirmed bookings on that flight. The backend emits one-line JSON request logs to standard output with a generated request ID, method, path, status, and duration; it does not log query strings, cookies, or request bodies. API responses include `X-Request-ID` for correlating requests with logs. Configure the hosting platform to collect these logs and probe `GET /api/health`, which checks the API and database connection.

## Project structure

```text
airport-manager/
├── database/              MySQL scripts, run in order
│   ├── 01_schema.sql          tables and views
│   ├── 02_reference_data.sql  terminals, airlines, aircraft, airports
│   ├── 03_map_and_places.sql  map graph, places, gates, shops, belts
│   ├── 04_flights.sql
│   ├── 05_users_and_bookings.sql
│   ├── 06_extras.sql          favorites, saved places, notifications, offers
│   ├── 07_demo_restaurants.sql extra illustrative restaurants for the indoor map
│   ├── 08_broadcast_alerts.sql alert history upgrade
│   ├── 09_flight_change_log.sql flight operations audit history
│   └── queries.sql            12 example queries
├── backend/               FastAPI API (prefix /api)
│   ├── app/
│   │   ├── main.py            app, CORS, /api/health
│   │   ├── models.py          SQLAlchemy mapping of the schema
│   │   ├── schemas.py         JSON shapes (camelCase)
│   │   ├── navigation.py      walking routes (Dijkstra)
│   │   └── routers/           auth, flights, me, locations, offers, navigation, admin
│   ├── requirements.txt
│   ├── .env.example
│   └── railway.json
└── frontend/              React app
    ├── public/                background and offer photos
    └── src/
        ├── pages/             one file per screen
        ├── components/        shared UI (navbar, frosted cards, map plan, states)
        ├── lib/               API client, auth, formatting
        └── types.ts           API types
```
