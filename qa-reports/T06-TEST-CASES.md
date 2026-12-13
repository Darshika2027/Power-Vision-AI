# T-06 Test Cases

| Test ID | Test scenario | Expected result | Evidence |
|---|---|---|---|
| T06-TC-01 | Verify project structure | Required source files exist | Project structure result |
| T06-TC-02 | Execute Angular unit tests | All configured tests pass | Angular test log |
| T06-TC-03 | Execute Angular production build | Build succeeds | Angular build log |
| T06-TC-04 | Execute backend regression tests | No test failures or errors | Maven/Surefire report |
| T06-TC-05 | Verify PostgreSQL TCP connection | Port 5432 is reachable | TCP test |
| T06-TC-06 | Verify backend runtime | Backend listens on port 8080 | Runtime check |
| T06-TC-07 | Verify backend HTTP response | HTTP response is received | HTTP status |
| T06-TC-08 | Verify frontend login route | Login route returns HTTP 200 | HTTP status |
| T06-TC-09 | Review authentication tests | Auth test suite executes | Maven test report |
| T06-TC-10 | Review authorization evidence | Security rules and test evidence identified | Security source report |
| T06-TC-11 | Product API testing | Test Product endpoints when implemented | Deferred |
| T06-TC-12 | Supplier API testing | Test Supplier endpoints when implemented | Deferred |
| T06-TC-13 | Full regression | All integrated modules pass | Deferred |
