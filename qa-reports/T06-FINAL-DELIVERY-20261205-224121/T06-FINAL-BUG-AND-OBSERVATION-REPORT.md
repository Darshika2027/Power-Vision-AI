# T-06 Bug and Observation Report

**Project:** Power Vision AI  
**Date:** 2026-12-05 22:39:41

## 1. Confirmed Test Failures

No failures were reported in the latest execution.

- Angular unit tests: 0 failures.
- Spring Boot tests: 0 failures.
- Frontend production build: successful.

## 2. Technical Observations

### OBS-01: Role-Based Authorization Not Configured

**Status:** Pending verification / implementation  
**Observation:** Current SecurityConfig permits authentication for GET /api/auth/me and denies other unmatched requests. JWT authentication currently creates an authenticated principal with an empty authority list.

**Impact:** Admin/Staff role-specific permissions cannot currently be verified.

**Action:** Confirm required roles with the project requirements and implement role/authority rules if required.

### OBS-02: Product API Not Available

**Status:** Blocked  
**Observation:** Product source files were not found during the final verification.

**Action:** Execute Product API tests after module integration.

### OBS-03: Supplier API Not Available

**Status:** Blocked  
**Observation:** Supplier source files were not found during the final verification.

**Action:** Execute Supplier API tests after module integration.

### OBS-04: Automated Tests Use H2

**Status:** Informational  
**Observation:** Spring Boot automated tests use H2 in-memory database rather than PostgreSQL.

**Action:** Add dedicated PostgreSQL integration tests if required by the project test strategy.

### OBS-05: Development/Test Runtime Warnings

**Status:** Informational  
**Observation:** Test logs contain Hibernate dialect, open-in-view and Mockito dynamic-agent warnings. Tests nevertheless completed successfully.

**Action:** Review these warnings during technical cleanup. They did not cause the latest test failures because there were no failures.

## 3. Final Defect Assessment

No confirmed application test failures were identified in the latest execution.

Pending implementation and coverage gaps are documented separately and must not be treated as verified defects without further investigation.
