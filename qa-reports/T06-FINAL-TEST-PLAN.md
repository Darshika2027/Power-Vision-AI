# T-06 Final Test Plan

**Project:** Power Vision AI  
**Task:** T-06 – Sprint Integration and Quality Assurance  
**Date:** 2026-12-05 22:39:41

## 1. Objective

Verify integration and quality of currently implemented frontend and backend modules.

## 2. Scope

- Angular frontend build and unit tests.
- Spring Boot application tests.
- User registration.
- User login.
- JWT authentication.
- Protected endpoint access.
- PostgreSQL service availability.
- Existing API security rules.

## 3. Test Environment

| Component | Environment |
|---|---|
| Frontend | Angular 22 |
| Runtime | Node.js 26.13.0 |
| npm | 11.20.0 |
| Backend | Spring Boot 4.2.0 |
| Java | 25.0.1 |
| Build | Maven Wrapper |
| Test database | H2 in-memory |
| Development database | PostgreSQL |
| Frontend URL | http://localhost:4200/login |
| Backend port | 8080 |
| PostgreSQL port | 5432 |

## 4. Entry Criteria

- Frontend and backend source available.
- Required development tools installed.
- Test source files available.
- Backend test configuration available.

## 5. Exit Criteria

- Executed tests pass.
- No test failures or errors.
- Build completes successfully.
- Test evidence is documented.
- Unimplemented modules are clearly recorded as pending.

## 6. Out of Scope / Deferred

Product and Supplier API testing is deferred until implementation and integration.

Role-based authorization testing is deferred until role/permission rules are implemented.

Full team regression is deferred until all assigned modules are integrated.
