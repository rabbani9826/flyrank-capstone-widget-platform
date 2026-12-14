
# Embeddable Widget & Lead-Capture Platform

A multi-tenant embeddable widget and lead-capture platform built as the Week 8 Capstone for the FlyRank Backend AI Engineering Internship.

## Overview

This platform allows businesses to create embeddable widgets such as contact forms, signup forms, and CTA popovers.

Users can generate a JavaScript embed snippet and install their widgets on external websites. Visitor submissions are validated, protected against spam, enriched with geolocation, stored in PostgreSQL, and displayed through an owner dashboard.

## Features

- User authentication and authorization
- Widget CRUD management
- Multi-tenant data isolation
- JavaScript embed snippet generation
- Public widget configuration API
- Cross-origin form submissions using CORS
- Request validation and rate limiting
- Honeypot spam protection
- Geolocation with provider fallback
- Background notification jobs with retries
- Owner dashboard and analytics
- Idempotent submission processing

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Database access | node-postgres |
| Authentication | JWT |
| Validation | Zod |
| Frontend | React |
| Widget | JavaScript, HTML, CSS |
| Containerization | Docker |
| Testing | Jest, Supertest |
| Frontend deployment | Vercel |
| Backend deployment | Render |
| Database hosting | Neon |

## Architecture

```text
Customer Website
       |
       v
JavaScript Embed Widget
       |
       v
Express Backend API
       |
       +---- Authentication
       |
       +---- Validation
       |
       +---- Rate Limiting
       |
       +---- Spam Protection
       |
       +---- Geolocation
       |
       v
PostgreSQL Database
       |
       +---- Submissions
       +---- Background Jobs
       |
       v
React Owner Dashboard
```

## Project Structure

```text
flyrank-capstone-widget-platform/
|
+-- backend/
|   +-- src/
|   +-- migrations/
|
+-- widget/
|
+-- dashboard/
|
+-- tests/
|
+-- DESIGN.md
+-- BUILDLOG.md
+-- EVIDENCE.md
+-- capstone.yaml
+-- .env.example
+-- README.md
+-- .gitignore
```

## Local Setup

Prerequisites:

- Node.js
- npm
- Docker Desktop
- Git

### Installation

Setup and installation instructions will be updated as the project is implemented.

### Environment Variables

Create a local `.env` file using `.env.example` as a template.

Never commit `.env` or expose credentials.

## Testing

The project will include automated tests for:

- Authentication
- Widget management
- Tenant isolation
- CORS and preflight
- Submission validation
- Rate limiting
- Spam protection
- Geolocation fallback
- Background job retries

## Deployment

Planned deployment:

- Frontend: Vercel
- Backend: Render
- Database: Neon PostgreSQL

Live deployment URLs will be added after deployment.

## Documentation

- DESIGN.md – System architecture and technical design.
- BUILDLOG.md – Development and AI usage log.
- EVIDENCE.md – Testing evidence.
- capstone.yaml – Evaluation configuration.

## Project Status

Currently in the initial design and setup phase.

## License

This project is licensed under the MIT License.
