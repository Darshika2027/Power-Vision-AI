# PowerVision AI - User Authentication Flow

## 1. Overview
The authentication module verifies the identity of users before granting access to the PowerVision AI system.

## 2. Technologies
- Frontend: Angular
- Backend: Java Spring Boot
- Database: PostgreSQL
- Authentication: JWT (JSON Web Token)
- Password Security: BCrypt password hashing

## 3. Login Flow
1. User opens the PowerVision AI application.
2. The system displays the login interface.
3. User enters email and password.
4. Angular sends the credentials to the Spring Boot Authentication API over HTTPS.
5. Backend validates the submitted credentials.
6. Backend retrieves the user account from PostgreSQL.
7. BCrypt verifies the submitted password against the stored password hash.
8. If credentials are valid, the backend generates a JWT.
9. The frontend receives the authentication response.
10. The user is redirected to the authorized application area.

## 4. Invalid Authentication
- Invalid email or password returns an authentication error.
- Disabled accounts must not be allowed to log in.
- Sensitive authentication details must not be exposed in error responses.

## 5. Security Requirements
- Passwords must never be stored as plain text.
- Passwords must be hashed using BCrypt.
- Authentication endpoints must validate input.
- JWT tokens must have an expiration time.
- Protected API endpoints must validate JWT tokens.
- Credentials and tokens must not be written to application logs.
- Production communication must use HTTPS.

## 6. Logout Flow
1. User selects Logout.
2. Frontend clears the authentication session and stored token.
3. User is redirected to the login page.
4. Protected pages and API requests require valid authentication.

## 7. Future Authorization Integration
Role-Based Access Control (RBAC) will determine which authenticated users can access specific system features.
