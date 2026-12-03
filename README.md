# Hostel Management System

Hostel Management System is a web application for managing hostel maintenance
requests. Students report problems for their college, maintenance staff handle
assigned jobs, supervisors manage one college's operations, and a single system
head registers colleges and their location hierarchies.

The project has two separate applications:

- **Frontend:** React 19 with Vite
- **Backend:** Spring Boot REST API with Java 22
- **Database:** PostgreSQL

## What the system does

### Students

- Create an account and log in.
- Submit a maintenance or service request.
- Select the request category, urgency, location, and description.
- View submitted requests and their status.
- Confirm or reject a completed request.

### Workers

- Log in with a worker account.
- View the jobs assigned to them.
- Start a job, complete it, or report why it could not be solved.
- Upload supporting images when required.
- View the day's schedule.

### Supervisors

- View an overview of jobs and available workers.
- View and assign jobs to workers.
- Create maintenance staff accounts.
- Start, complete, or mark jobs as not solved.
- Manage room-entry logs, including key return information.
- View today's schedule.

### System head

- Import college data and generate each college's wings, optional subwings,
  floors, and rooms from CSV.
- Set the authorized supervisor email for each college. A blank supervisor
  email leaves an existing roster entry unchanged.
- Review validation results before saving.
- Supervisor signup is limited to the email/college pairing in the CSV, and
  supervisors must confirm their email before signing in.
- The application has one system-head account, provisioned from deployment
  configuration rather than public signup.

## Architecture

```text
Browser
  |
  | React UI and Axios HTTP requests
  v
Frontend (Vite)
  |
  | REST API with Bearer JWT token
  v
Backend (Spring Boot)
  |
  | Spring Data JPA
v
PostgreSQL database
```

### Frontend structure

The frontend is in [`frontend/`](frontend/).

- `src/App.jsx` defines the application routes and role-based areas.
- `src/pages/` contains the main screens for authentication, students,
  workers, administrators, and profiles.
- `src/components/` contains shared layout and UI components.
- `src/api/` contains Axios calls to the backend.
- `src/store/` contains Zustand stores for authentication, theme, and language.
- `src/data/` contains local display data used by the UI.
- `public/` contains public assets such as icons.

The frontend stores the logged-in user and JWT access token in browser
`localStorage`. Axios automatically adds the token to protected API requests.

Main frontend routes:

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Login and sign-up |
| `/admin` | Supervisor | College-scoped operations overview |
| `/admin/jobs` | Supervisor | Manage and assign college jobs |
| `/admin/staff` | Supervisor | Manage college maintenance staff |
| `/system-head` | System head | Import and configure colleges |
| `/worker` | Worker | View and process assigned jobs |
| `/student` | Student | Create and track requests |
| `/profile` | Logged-in users | View the user profile |

### Backend structure

The backend is in [`backend/`](backend/). It follows a feature-based
Spring Boot structure:

- `auth/` handles sign-up, login, users, roles, JWT creation, and JWT
  authentication.
- `job/` handles job requests, job states, categories, urgency, and completion.
- `worker/` handles workers, staff creation, worker availability, and schedules.
- `slot/` handles time-slot creation and booking.
- `entry/` handles room-entry and key-return logs.
- `location/` provides hostel location data.
- `college/` manages registered colleges and one-time legacy data association.
- `api/` contains shared API error handling.

Each main feature is split into:

- `controller/` - HTTP endpoints
- `service/` - business rules
- `repository/` - database access
- `domain/` - JPA entities and enums
- `dto/` - request and response objects

## Main API groups

The backend runs under the `/api` path.

| API group | Examples |
| --- | --- |
| Authentication | `POST /api/auth/signup`, `POST /api/auth/login`, `PUT /api/auth/verify-email` |
| Colleges | `GET /api/colleges`, `POST /api/system-head/colleges/import/preview`, `POST /api/system-head/colleges/import` |
| Jobs | `POST /api/jobs/create`, `GET /api/jobs/student/{customerId}`, `GET /api/jobs/worker` |
| Admin jobs | `GET /api/jobs/admin`, job assignment and admin status actions |
| Workers | `POST /api/admin/workers`, `GET /api/admin/workers/available` |
| Staff | `POST /api/admin/staff` |
| Time slots | `GET /api/slots/available`, `POST /api/slots/{slotId}/book` |
| Locations | `GET /api/locations` |
| Room entry | `/api/admin/jobs/{jobId}/entry-log` |

Signup requires a college that has been registered by the system head. Students
and supervisors select their college during signup. The JWT carries the
account's college ID, and protected job, worker, schedule, slot, entry-log, and
location operations are scoped to that college. The internal `ADMIN` role is
presented in the UI as **Supervisor**. Supervisor signup additionally requires
the selected college and email to match the system-head CSV roster. A
confirmation link is sent through Brevo's HTTPS transactional email API and
expires after 24 hours.

## College CSV format

The system head imports one row per college with these required columns, in
order: `College Name,Number of Wings,Number of Floors,Number of Rooms`. An
optional fifth column, `Number of Subwings`, applies per wing; omit it or use
zero when a college has no subwing level. Wings are alphabetic (`A`, `B`, …),
subwings are numeric labels under each wing (`A1`, `A2`, …), and floors and
rooms are numbered under their parent. Floors and rooms counts apply to each
parent location.

Imports validate every row before saving, add newly generated locations, and
update existing counts without deleting locations that may have complaint
history. Counts cannot be reduced on re-import. Existing account, worker, and
complaint records are assigned to the legacy **DAIICT** college; the system
head must import DAIICT to make it available for new signup and login.

## Requirements

Install the following before running the project:

- Java 22
- Maven, or use the included Maven Wrapper
- Node.js and npm
- PostgreSQL

## Local setup

### 1. Configure PostgreSQL

Create a database or use a hosted PostgreSQL database. A local connection can
use:

```text
Host: localhost
Port: 5432
Database: hostel_management
Username: postgres
Password: <your-password>
```

If your database uses different values, set the backend environment variables
listed below. Hibernate is configured with `ddl-auto=update`, so the required
tables are updated when the backend starts.

### 2. Configure backend environment variables

The backend reads configuration from environment variables. `JWT_SECRET` is
required. Configure the single system-head account using `SYSTEM_HEAD_NAME`,
`SYSTEM_HEAD_EMAIL`, and `SYSTEM_HEAD_PASSWORD` (at least 12 characters). The
password is stored as a BCrypt hash; do not commit it.

```text
DB_URL=jdbc:postgresql://localhost:5432/hostel_management
DB_USERNAME=postgres
DB_PASSWORD=<your-password>
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRATION_SECONDS=604800
UNIVERSITY_EMAIL_DOMAIN=
SYSTEM_HEAD_NAME=System Head
SYSTEM_HEAD_EMAIL=system-head@example.edu
SYSTEM_HEAD_PASSWORD=<set-a-private-password>
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
FRONTEND_URL=http://localhost:5173
BREVO_API_KEY=<brevo-api-key>
BREVO_SENDER_EMAIL=<verified-brevo-sender-address>
BREVO_SENDER_NAME=ServiceConnect
BREVO_API_URL=https://api.brevo.com/v3/smtp/email
JOB_ASSIGNED_WEBHOOK_ENABLED=false
JOB_ASSIGNED_WEBHOOK_URL=
JOB_ASSIGNED_WEBHOOK_SECRET=
```

For production, set `FRONTEND_URL` to the deployed frontend origin so
confirmation emails link to the correct site. Configure `BREVO_API_KEY` and a
sender address verified in Brevo; never commit the API key. The backend sends
the confirmation as an HTTPS `POST` to Brevo, so it does not require SMTP ports.
`BREVO_API_URL` defaults to Brevo's transactional email endpoint and usually does not
need to be changed.

To send worker assignment emails through n8n, enable the webhook and set its
production webhook URL and shared secret. The backend POSTs a `JOB_ASSIGNED`
JSON event after the assignment commits. The payload includes `workerEmail`,
`studentName`, job description/category/urgency, `locationPath`, and separate
`wing`, `subwing`, `block`, `floor`, and `room` values for the n8n email node.
The secret is sent in the `X-Hostel-Webhook-Secret` header. Keep the webhook
secret in the backend environment, not in frontend configuration.

For an existing PostgreSQL database, apply
`backend/src/main/resources/db/migration/V6__add_system_head_role.sql`,
`V7__add_multi_college_tenancy.sql`, and
`V8__scope_location_codes_to_college.sql` before deploying this version. These
migrations add the system-head role and tenant/location tables, ensure
location codes are unique only within each college, and associate legacy data
with DAIICT. Do not commit real passwords, JWT secrets, or production
connection strings.

After applying the migrations, restart the backend with the three system-head
environment variables configured. On startup, the application creates the
system-head account with a BCrypt-hashed password; system heads do not sign up
through the public signup form. Use an email not already assigned to another
account.

### 3. Configure the frontend

Create `frontend/.env` with the API URL and, if image uploads are enabled,
the Cloudinary upload settings:

```text
VITE_API_URL=http://localhost:8080/api
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-upload-preset
```

### 4. Start the backend

From the project root on Windows:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The API will be available at `http://localhost:8080/api`.

### 5. Start the frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

## Useful commands

### Frontend

```powershell
cd frontend
npm run dev       # Start the development server
npm run build     # Create a production build
npm run preview   # Preview the production build
npm run lint      # Run Oxlint
```

### Backend

```powershell
cd backend
.\mvnw.cmd test                  # Run backend tests
.\mvnw.cmd spring-boot:run       # Start the backend
.\mvnw.cmd clean package         # Build the backend JAR
```

## Authentication flow

1. A user signs up or logs in through the frontend.
2. The backend validates the request and returns user information with a JWT.
3. The frontend stores the user and token in `localStorage`.
4. Axios sends the token as:

   ```text
   Authorization: Bearer <token>
   ```

5. Spring Security validates the token and checks the user's role.
6. If a protected request returns `401`, the frontend logs the user out and
   returns to the login page.

## Testing

Backend tests use Spring Boot's test support and H2 for test database access.
Run them with:

```powershell
cd backend
.\mvnw.cmd test
```

For frontend validation, run:

```powershell
cd frontend
npm run lint
npm run build
```

## Project folders

```text
.
├── backend/
│   ├── src/main/java/       # Spring Boot source code
│   ├── src/main/resources/ # Backend configuration
│   ├── src/test/           # Backend tests
│   └── pom.xml             # Maven dependencies and build
├── frontend/
│   ├── src/                 # React source code
│   ├── public/              # Public frontend assets
│   ├── package.json         # npm scripts and dependencies
│   └── vite.config.js       # Vite configuration
└── README.md
```

## Notes for contributors

- Keep frontend API calls in `frontend/src/api/`.
- Keep business rules in backend services rather than controllers.
- Use DTOs for API input and output instead of exposing entities directly.
- Protect new backend endpoints with the existing Spring Security setup.
- Update this README when setup steps, roles, or major architectural areas
  change.
