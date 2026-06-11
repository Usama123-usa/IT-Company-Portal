# TaxFlowAI Frontend PRD (Product Requirements Document)

## 1. Product Overview
The frontend of the TaxFlowAI application serves as the user-facing portal of an Enterprise Resource Planning (ERP) platform. It provides administrative and employee interfaces for overseeing HR, Finance, Client Management, Projects, and Reporting functionalities in a seamless, single-page-like experience.

## 2. Tech Stack & Architecture
- **Framework:** Next.js (App Router)
- **UI Library:** React
- **Styling:** Tailwind CSS (with responsive design and dark mode support if applicable)
- **Icons:** Lucide React
- **Data Visualization:** Recharts
- **PDF Generation & Exporting:** jsPDF, html2canvas, PapaParse (for CSV processing)
- **Data Fetching:** Axios
- **State Management:** React Context API (handling auth, user roles, etc.)
- **Testing:** TestSprite (E2E testing and component stability)

## 3. Core Modules & Required Pages
The user interface is segmented into the following key application areas (`/app/` router directories):

**3.1. Authentication & Dashboard**
- **Authentication:** Secure login pages supporting role-based routing (admin vs. regular user).
- **Dashboard (`/app/dashboard`):** A synthesized view of company-wide metrics and KPIs, presenting real-time aggregations from HR, Finance, and Projects on mounted charts.

**3.2. HR Module (`/app/hr`, `/app/employees`)**
- **Employee Management:** Data tables and forms for creating, editing, and monitoring employee records.
- **Attendance:** Tools for clock-in/out logging and tracking daily logs.
- **Leave/Holiday Management:** Calendar or list views for tracking organizational holidays and employee leaves.

**3.3. Financial Operations (`/app/finance`)**
- **Transaction Tracking:** Displaying income and expenses correctly formatted.
- **Date Filtering:** Robust frontend logic integrating with backend parameters to filter views (e.g., last 30, 60, 90 days).
- **Invoicing:** Forms allowing for the drafting, managing, and sending of client invoices.

**3.4. Clients & Projects (`/app/clients`, `/app/projects`)**
- **Client Roster:** A flattened display view indicating client information and their respective companies.
- **Project Tracking:** Displaying project pipelines, associating each project logically with elements from the Client module.

**3.5. Reporting & System (`/app/reports`, `/app/settings`, `/app/roles`)**
- **Reports:** UI providing extensive tables with CSV and PDF export options.
- **Settings & Roles:** Forms managing environment and systemic rules for the organization, controlling what different users can see and edit.

## 4. UI/UX Principles
- **Robust Error Handling:** Forms must implement explicit loading states (spinners/disabling submits) to prevent "hung" requests. 
- **Graceful Failure:** Toast notifications must be shown upon API errors (e.g., 502 Bad Gateway checks).
- **Aesthetic Quality:** Interfaces must be built relying on a consistent, bespoke color palette and typographic hierarchy aligned with Tailwind best practices. Responsive design is mandatory.

## 5. Quality Assurance
- Frontend must be validated securely via TestSprite to emulate critical user journeys such as form submissions, data table loading, and state persistence after routing.
