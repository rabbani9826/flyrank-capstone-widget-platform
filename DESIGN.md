
# Embeddable Widget & Lead-Capture Platform

## 1. Project Overview

A multi-tenant platform that allows customers to create embeddable
widgets such as contact forms, signup forms, and CTA popovers.

Customers receive a JavaScript embed snippet that can be added
to any external website. Visitor submissions are validated,
protected against spam, enriched with geolocation, stored in
PostgreSQL, and made available through an owner dashboard.

## 2. Technology Stack

- Backend: Node.js + Express
- Database: PostgreSQL
- Database access: pg (node-postgres)
- Authentication: JWT
- Validation: Zod
- Security: CORS, Helmet, express-rate-limit
- Frontend: React
- Widget: HTML, CSS, JavaScript
- Containerization: Docker
- Testing: Jest + Supertest
- Deployment: Vercel (frontend), Render (backend),
  Neon (PostgreSQL)

## 3. System Architecture

The application follows a layered architecture.

1. Presentation Layer
   - React owner dashboard
   - Embeddable JavaScript widget
   - External customer websites

2. HTTP Layer
   - Express routes
   - Authentication middleware
   - CORS middleware
   - Rate limiting and validation

3. Business Logic Layer
   - Widget service
   - Submission service
   - Spam protection service
   - Geolocation service
   - Notification service

4. Data Layer
   - PostgreSQL database
   - Database queries and migrations
   - Background jobs

## 4. Database Design

### Users
- id (UUID, Primary Key)
- name
- email (Unique)
- password_hash
- created_at

### Widgets
- id (UUID, Primary Key)
- tenant_id (Foreign Key → Users)
- title
- description
- widget_type
- fields (JSONB)
- button_text
- status
- created_at
- updated_at

### Submissions
- id (UUID, Primary Key)
- widget_id (Foreign Key → Widgets)
- tenant_id (Foreign Key → Users)
- visitor_data (JSONB)
- ip_address
- country
- city
- created_at

### Background Jobs
- id (UUID, Primary Key)
- job_type
- payload (JSONB)
- status
- attempts
- max_attempts
- next_run_at
- last_error
- created_at

### Idempotency Keys
- id (UUID, Primary Key)
- tenant_id
- idempotency_key
- response_data (JSONB)
- created_at

## 5. Authentication and Tenant Isolation

- Users register and log in using email and password.
- Passwords are stored as secure hashes.
- JWT tokens protect private API endpoints.
- Every widget belongs to an owner (tenant).
- Every submission is associated with its widget and tenant.
- Database queries must verify tenant ownership.
- One tenant must never access another tenant's data.

## 6. API Endpoints

### Authentication
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me

### Widget Management
POST   /api/widgets
GET    /api/widgets
GET    /api/widgets/:id
PUT    /api/widgets/:id
DELETE /api/widgets/:id

### Public Widget Delivery
GET /widget.js
GET /api/public/widgets/:id/config

### Public Submissions
POST /api/public/widgets/:id/submissions

### Dashboard
GET /api/dashboard/submissions
GET /api/dashboard/stats
GET /api/dashboard/widgets/:id/stats

## 7. Submission Processing Flow

1. Visitor opens a customer website.
2. Website loads the widget JavaScript.
3. Widget fetches its public configuration.
4. Visitor fills and submits the form.
5. API validates the request and checks CORS.
6. Rate limiter checks request frequency.
7. Honeypot detects suspicious submissions.
8. Idempotency prevents duplicate processing.
9. Geolocation provider A is attempted.
10. Provider B is attempted if provider A fails.
11. Submission is stored in PostgreSQL.
12. A background job handles email/webhook notification.
13. Dashboard displays the new lead.

## 8. Security and Reliability

- Validate every incoming payload using Zod.
- Reject invalid and oversized requests.
- Configure CORS and handle OPTIONS preflight.
- Apply rate limiting per IP and widget.
- Implement a honeypot spam field.
- Enforce tenant isolation in database queries.
- Store secrets in environment variables.
- Never expose passwords or API credentials.
- Use database transactions where required.
- Use idempotency keys to prevent duplicates.
- Background jobs must support retries and failure alerts.
- Email or webhook failure must not destroy a submission.

## 9. Geolocation Fallback

Provider A: ip-api.com
Provider B: ipapi.co

If provider A fails, provider B is attempted.
If both providers fail, the submission is stored without
geolocation data.

The core submission must never depend on geolocation availability.

## 10. Deployment Architecture

Frontend and dashboard: Vercel
Backend API: Render
Database: Neon PostgreSQL

The widget will load from the deployed backend API.
An independently served customer website will demonstrate
cross-origin widget installation and submission.

Docker Compose will provide local development services.

## 11. Background Processing

A PostgreSQL-backed job queue will process non-critical
notifications outside the submission request.

- Jobs are persisted in PostgreSQL.
- Failed jobs are retried.
- Maximum retry attempts are enforced.
- Permanently failed jobs generate an error alert in logs.
- Notification failures never invalidate stored submissions.

## 12. Non-Goals

- Building a commercial form-builder SaaS.
- Requiring paid hosting or a custom domain.
- Building a complex drag-and-drop editor.
- Implementing advanced AI-based spam detection.

## 13. Success Criteria

- Authenticated widget CRUD works.
- Tenant isolation is enforced.
- Embed snippet loads on another origin.
- Public submissions are validated and stored.
- CORS and preflight work correctly.
- Rate limiting and spam protection work.
- Geolocation fallback is demonstrated.
- Notification failures do not block submissions.
- Dashboard analytics are available.
- Background jobs support retries and failure alerts.
- Application is deployed and documented.

---

Project: FlyRank Backend AI Engineering – Week 8 Capstone
Repository: flyrank-capstone-widget-platform

## 14. Database Indexes and Constraints

- Users: Unique index on email.
- Widgets: Index on tenant_id.
- Submissions: Index on widget_id, tenant_id, and created_at.
- Background Jobs: Index on status and next_run_at.
- Idempotency Keys: Unique constraint on tenant_id and idempotency_key.
- All foreign keys must enforce referential integrity.
- Tenant ownership must be checked in every protected query.
