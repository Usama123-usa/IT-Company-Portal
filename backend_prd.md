# TaxFlowAI Backend PRD (Product Requirements Document)

## 1. Product Overview
The backend of TaxFlowAI acts as the data management backbone for the ERP ecosystem. It exposes a strictly typed RESTful API that handles complex relational connections, user authentication, file management, and background scheduling.

## 2. Tech Stack & Infrastructure
- **Runtime Environment:** Node.js
- **Web Framework:** Express.js
- **Database Engine:** MySQL
- **ORM:** Sequelize
- **Authentication:** JSON Web Tokens (JWT) mapped securely via bcryptjs
- **File Parsing & Uploads:** Multer
- **Email Services:** Nodemailer
- **Task Scheduling:** node-cron
- **Containerization Ecosystem:** Docker & `docker-compose`

## 3. Database Schema & Entities
The database adheres strictly to relational database layouts using Sequelize Migrations and Syncs to maintain consistency:

- **Users & Credentials:** `User` (RBAC rules, credentials), `Settings`.
- **Human Resources:** `Employee`, `Attendance`, `Holiday`.
- **Finance Engine:** `FinanceTransaction`, `FinanceCategory`, `FinanceSubcategory`, `Invoice`.
- **CRM / Project Management:** `Client` (maintaining scalar representations of `clientName` and `clientCompany`), `Project`.
- **Inventory/Infrastructure:** `Asset`, `AssetCategory`, `AssetSubcategory`.
- **Storage:** `Files` (mapped physical uploads to DB records).

## 4. API Endpoints & Routes
Modules exposed in the `routes` directory must feature CRUD capabilities governed by middleware-level user validations:

- `/auth Routes:` Manages token issuance and credential checking.
- `/employee, /attendance, /holiday Routes:` Handles HR data requests, including bulk fetching.
- `/finance Routes:` Includes complex queries executing date aggregation (e.g., dynamically executing accurate 30/60/90 day constraints via Sequelize operators).
- `/project, /client Routes:` Handles standard JSON submission logic ensuring associated data relationships stay consistent.
- `/asset Routes:` Tracking of physical/digital assets.
- `/file Routes:` Secure retrieval streams for previously stored Multer artifacts.
- `/report Routes:` Aggregate statistical views required for the frontend Dashboard's graphing engine.

## 5. Security & Middlewares
- **CORS Policies:** Configured distinctly so that the React frontend can issue protected requests.
- **Route Authorization:** Middlewares validating JWTs verifying explicit payload components before exposing sensitive tables like Payroll/Finance.
- **Input Sanitization:** Sequelize relies on parameterized queries to defend effectively against SQL injection vectors.

## 6. Background Jobs
- Utilizes `node-cron` internally for recurrent operational tasks (which might include pushing recurring invoices, defaulting attendance rules at midnight, or clearing expired sessions).

## 7. Deployment Rules
- The backend relies upon Dockerized environmental variables (`.env`).
- Initialization inside Docker must wait on the successful spinning up of the mapped MySQL database container to avoid `ENOTFOUND` crashes. This is mitigated through explicit depends-on/healthcheck parameters in `docker-compose`.
