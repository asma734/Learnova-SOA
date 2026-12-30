# Deep SOA Architecture Audit & Final Validation Report — Learnova

**Project:** Learnova — Online Learning Platform  
**Reference Authority:** `projet_service_web.pdf` (ESSTHS, 3rd Year LI, 2026–2027)  
**Active Directory:** `Plateforme-Formation-etape2/`  

---

## A. General Verdict

**READY WITH MINOR CORRECTIONS**

The active SOA platform is technically sound, distributed, persisted across 6 isolated H2 databases via JPA/Hibernate, protected by real PBKDF2 + HMAC-SHA256 authentication, and passes all backend Maven, frontend TypeScript/Vitest/Vite build, REST, SOAP/WSDL, and end-to-end business workflow checks. Two non-code items remain for the student team before final submission:
1. Fill in the team member names and task breakdown in `docs/rapport-final-evolution.md` (currently placeholder `[Nom et prénom]`).
2. Import and run `docs/learnova.postman_collection.json` in the Postman GUI if required for live demonstration (Newman CLI is not installed on this workstation; all 38 requests were executed and verified via Node.js HTTP).

---

## B. Professor's Requirements Compliance Table

| Requirement (`projet_service_web.pdf`) | Expected Implementation | Actual Implementation | Evidence | Status |
|---|---|---|---|---|
| **Topic: Online Learning Platform** | Courses, quizzes, progress, certificates | Implemented across 6 backend services + React UI | `database/demo-catalog.json`, `platform-rest`, `certificate-soap-service` | **VERIFIED** |
| **Distributed SOA Architecture** | REST microservices + legacy SOAP service with stable WSDL | 5 REST services (`8091`–`8094`, `8085`) + 1 SOAP service (`8086`) | `scripts/run-jpa-platform.cjs`, `docs/architecture-soa.md` | **VERIFIED** |
| **Layered Structure (`model / service / resource (RestRouter)`)** | Clean separation of entities, business logic, and JAX-RS/JAX-WS endpoints | `tn.formation.platform.model`, `.service`, `.resource` (`RestRouter.java`, `AuthResource.java`, `CertificateResource.java`) + `tn.formation.cert.*` | `backend/platform-rest/src/main/java/...`, `backend/certificate-soap-service/src/main/java/...` | **VERIFIED** |
| **Persistence: JPA/Hibernate with `persistence.xml`** | Hibernate ORM + `META-INF/persistence.xml` | Hibernate `6.6.4.Final`, `persistence.xml` defining `users`, `courses`, `enrollments`, `quizzes`, `progress`, and `certPU` | `backend/platform-rest/src/main/resources/META-INF/persistence.xml`, `backend/certificate-soap-service/src/main/resources/META-INF/persistence.xml` | **VERIFIED** |
| **REST API: GET, POST, PUT, DELETE + JSON** | At least 4 HTTP methods returning JSON | `RestRouter.java` implements `@GET`, `@POST`, `@PUT`, `@DELETE` with Jackson JSON | `RestRouter.java`, Postman collection requests 1–38 | **VERIFIED** |
| **HTTP Status Codes (200, 201, 400, 404, 500)** | Accurate status codes & error handling | `200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `500` via `Main.Errors` `ExceptionMapper` | `Main.java`, live workflow checks A–H | **VERIFIED** |
| **Legacy SOAP Service + WSDL** | JAX-WS endpoint with stable WSDL & SOAP faults | `CertificateEndpoint` (`http://127.0.0.1:8086/certificates?wsdl`) with `CertificateFault` | `CertificateEndpoint.java`, live SOAP XML + Fault `500` test | **VERIFIED** |
| **Database per Service** | Separate database owned by each service | 6 distinct H2 `.mv.db` files under `.local-data/jpa/` | `.local-data/jpa/*.mv.db` | **VERIFIED** |
| **Exported Postman Collection** | `.json` collection with test assertions | 38-request collection with JWT login, auth inheritance, and `pm.test` assertions | `docs/learnova.postman_collection.json` (38/38 passed via Node HTTP; Newman CLI unavailable) | **PARTIALLY VERIFIED** |
| **README & Architecture Report** | Installation, URLs, examples, diagrams, sequence diagram with failures, team allocation | `README.md`, `docs/architecture-soa.md`, `docs/rapport-final-evolution.md` updated; team member names left as placeholders | `README.md`, `docs/architecture-soa.md`, `docs/rapport-final-evolution.md` | **PARTIALLY VERIFIED** |

---

## C. Microservices Architecture Audit

| Service | Port | Protocol | Business Responsibility | Package / Classes | Database Ownership |
|---|---:|---|---|---|---|
| **Users & Auth** | `8091` | REST (Jersey) | Registration, PBKDF2 password hashing, JWT/session management, student profiles | `Models.User`, `Models.SessionToken`, `AuthSecurity`, `AuthResource`, `AuthFilter`, `PlatformService` | `.local-data/jpa/users.mv.db` (`users` PU) |
| **Courses** | `8092` | REST (Jersey) | Course catalogue and ordered lessons | `Models.Course`, `Models.Lesson`, `RestRouter`, `PlatformService` | `.local-data/jpa/courses.mv.db` (`courses` PU) |
| **Enrollments** | `8093` | REST (Jersey) | Student-to-course enrollment records | `Models.Enrollment`, `RestRouter`, `PlatformService` | `.local-data/jpa/enrollments.mv.db` (`enrollments` PU) |
| **Quizzes** | `8094` | REST (Jersey) | Quiz questions, attempt grading, score persistence | `Models.Quiz`, `Models.Attempt`, `RestRouter`, `PlatformService` | `.local-data/jpa/quizzes.mv.db` (`quizzes` PU) |
| **Progress & Cert Facade** | `8085` | REST (Jersey) | Lesson completion tracking, quiz score sync, REST facade to SOAP | `Models.Progress`, `ProgressRules`, `RestRouter`, `CertificateResource` | `.local-data/jpa/progress.mv.db` (`progress` PU) |
| **Certificate Service** | `8086` | SOAP (JAX-WS) | Legacy certificate generation, retrieval, listing, verification, revocation | `Certificate`, `CertificateRepository`, `CertificateService`, `CertificateEndpoint`, `ProgressClient`, `Publisher` | `.local-data/jpa/certificates.mv.db` (`certPU`) |

### Decomposition, Decoupling & Database Isolation
- **Decomposition**: Each business domain runs as an independent OS process on its own port (`8091`–`8094`, `8085`, `8086`).
- **Decoupling**: No service reads another service's H2 file. Inter-service checks use HTTP (`Enrollments` → `Users`/`Courses`, `Quizzes` ↔ `Progress`, `CertificateResource` ↔ `CertificateEndpoint`, `ProgressClient` → `Progress`, `AuthFilter` → `Users /api/auth/session/{jti}`).
- **Independent Restart**: Individual services can be restarted independently. Note: if `Users` (`8091`) is stopped, `AuthFilter` on other services cannot validate active sessions (`401`), which is expected for centralized session verification.
- **Historical Inactive Modules**: `backend/progress-service` (Java/MySQL) and `backend/progress-service-node` (Node.js/Express/MongoDB) exist in `backend/` as historical artifacts and are **not** launched or referenced by the active platform.

---

## D. REST Audit

All REST endpoints were tested live through `http://127.0.0.1:8081` (Vite proxy) and directly against ports `8085`, `8091`–`8094`:
- **Public endpoints**: `POST /api/auth/register` (`201`, `400`, `409`), `POST /api/auth/login` (`200`, `401`), `GET /api/certificates/verify/{code}` (`200` `VALID`/`NOT_FOUND`, `400` invalid format).
- **Protected endpoints**: `GET /api/auth/me` (`200`, `401`), `POST /api/auth/logout` (`200`, revokes token → subsequent calls `401`), CRUD (`GET`, `POST`, `PUT`, `DELETE`) on `/api/users`, `/api/courses`, `/api/enrollments`, `/api/quizzes`, `/api/progress`, `POST /api/quizzes/{courseId}/attempts`, and `/api/certificates`.
- **Authorization**: Cross-student requests (`/api/users/1`, `/api/progress/1/1`, `/api/certificates?studentId=1`, `/api/certificates/2`) return `403 Forbidden`. Unauthenticated requests return `401 Unauthorized`.

---

## E. SOAP Audit

- **WSDL**: `http://127.0.0.1:8086/certificates?wsdl` returns `200 OK` and exposes exactly the four historical operations `generateCertificate`, `getCertificate`, `verifyCertificate` and `listCertificates` in namespace `http://cert.formation.tn/`. Detailed lookup by code is handled by the authenticated loopback REST adapter on port `8087`; revocation remains internal to the certificate service.
- **Integration**: `CertificateResource` (`8085`) calls `CertificateEndpoint` (`8086`) over SOAP XML. `ProgressClient` (`8086`) calls `Progress` (`8085`) with `X-Learnova-Internal` before issuing a certificate.
- **Business Rules Verified**: Incomplete course or failed quiz → `422` (`NOT_COMPLETED`); duplicate certificate → `409` (`ALREADY_EXISTS`); invalid ID via direct SOAP XML → HTTP `500` with `<S:Fault>`.

---

## F. Database Audit

All 6 H2 databases reside in `Plateforme-Formation-etape2/.local-data/jpa/`:
1. `users.mv.db` (`USER_PROFILES`, `SESSION_TOKENS`)
2. `courses.mv.db` (`COURSES`, `LESSONS`)
3. `enrollments.mv.db` (`ENROLLMENTS` — unique constraint on `studentId, courseId`)
4. `quizzes.mv.db` (`QUIZZES`, `QUIZ_ATTEMPTS`)
5. `progress.mv.db` (`COURSE_PROGRESS`, `COMPLETED_LESSONS` — unique constraint on `studentId, courseId`)
6. `certificates.mv.db` (`CERTIFICATES` — unique constraint on `studentId, courseId` and `code`)

Seed scripts (`--seed`) check for existing IDs before inserting and do not overwrite or delete existing student data.

---

## G. Frontend Audit

- **Public Routes**: `/` (Welcome page), `/login`, `/register`, `/verify-certificate`, `/about`, `/contact`, `/forgot-password`.
- **Protected Routes (`RequireAuth` / `DashboardLayout`)**: `/dashboard`, `/courses`, `/courses/$courseId`, `/learn/$courseId/$lessonId`, `/my-learning`, `/progress`, `/quizzes`, `/quiz/$courseId` (also checks enrollment), `/certificates`, `/settings`, `/admin` (restricted to `role === 'admin'`).
- **Features Verified**: Dynamic navigation (visitor vs. authenticated), dark/light theme persistence (`learnova-theme` on `<html>`), visual A4 landscape certificate modal (`View Certificate`), vector PDF export (`jsPDF`), copy verification code, and public certificate verification without PII exposure.

---

## H. Testing Results

| Suite / Command | Result | Exact Count |
|---|---|---|
| `mvn.cmd -B -ntp compile` (`certificate-soap-service`) | **PASSED** | Compiled cleanly (Java 17) |
| `mvn.cmd -B -ntp test` (`platform-rest`) | **PASSED** | `ProgressRulesTest`: **3/3 passed** |
| `npx tsc --noEmit` (`frontend`) | **PASSED** | 0 TypeScript errors |
| `npm test` (`frontend` Vitest) | **PASSED** | **3 files, 10/10 tests passed** |
| `npm run build` (`frontend` Vite + Nitro) | **PASSED** | Client & SSR production bundles built |
| Live Postman Collection (`docs/learnova.postman_collection.json` via Node HTTP) | **PASSED** | **38/38 requests passed** *(Newman CLI not installed)* |
| Live End-to-End Business Workflow (`verify-all.mjs`) | **PASSED** | **8/8 stages (A–H) passed** (401, register, login, 12 courses, enroll, 422 incomplete, 5 lessons, quiz fail + pass, REST→SOAP 201, 409 dup, direct SOAP XML + Fault 500, public verify, logout 401) |

---

## I. Security Audit

- **Password Hashing**: `PBKDF2WithHmacSHA256` (120,000 iterations, 16-byte `SecureRandom` salt, `MessageDigest.isEqual` constant-time check). `passwordHash` is annotated `@JsonIgnore` and never returned in JSON.
- **Session Management**: HMAC-SHA256 signed JWT-style tokens with 24h expiration (`exp`) and server-side `SESSION_TOKENS` persistence in H2. Logout sets `revoked = true`, immediately invalidating the token.
- **Inter-Service Auth**: Internal SOA calls use `X-Learnova-Internal` backed by `.local-data/jpa/.auth-secret`.
- **Authorization**: `AuthFilter` blocks unauthenticated calls (`401`); `RestRouter` and `CertificateResource` enforce `studentId` ownership (`403`).

---

## J. Remaining Problems

1. **Team Allocation Placeholders**: `docs/rapport-final-evolution.md` still has `[Nom et prénom]` and `[Contributions]` placeholders for team members.
2. **Postman GUI Execution**: Newman is not installed locally; while all 38 requests passed via Node.js HTTP, importing and running the collection in the Postman desktop app is recommended before the defense.
3. **Seeded Legacy Demo User (`id="1"`, Emma Thompson)**: Preserved in H2 without a passwordHash so existing enrollments/certificates remain intact, meaning new users must register via `/register` rather than logging in as `emma@example.com`.

---

## K. Files Modified (Across All Phases)

- **Backend**: `Models.java`, `persistence.xml`, `AuthSecurity.java`, `PlatformService.java`, `AuthResource.java`, `AuthFilter.java`, `RestRouter.java`, `CertificateResource.java`, `Main.java`, `Certificate.java`, `CertificateRepository.java`, `CertificateService.java`, `CertificateEndpoint.java`, `ProgressClient.java`.
- **Frontend**: `vite.config.ts`, `api.ts`, `demo.tsx`, `common.tsx`, `styles.css`, `certificate-pdf.ts`, `certificate-viewer.tsx`, `index.tsx`, `login.tsx`, `register.tsx`, `certificates.tsx`, `verify-certificate.tsx`, `courses.index.tsx`, `courses.$courseId.tsx`, `learn.$courseId.$lessonId.tsx`, `certificates.test.tsx`, `package.json`.
- **Scripts & Docs**: `scripts/run-jpa-platform.cjs`, `README.md`, `docs/architecture-soa.md`, `docs/rapport-final-evolution.md`, `docs/learnova.postman_collection.json`, `docs/audit-final-soa.md`.

---

## L. Presentation Preparation (Key SOA Concepts)

- **What SOA means**: Service-Oriented Architecture structures an application as independent, reusable business services communicating over standard network protocols (HTTP/REST, SOAP/XML) via well-defined contracts.
- **What microservices are & how Learnova implements them**: Small, autonomous services aligned to business domains (`Users`, `Courses`, `Enrollments`, `Quizzes`, `Progress`, `Certificates`), each with its own process, port, and H2 database.
- **Why distributed**: Allows independent deployment, technology heterogeneity (REST + legacy SOAP), and fault/data isolation per domain.
- **Why REST**: Lightweight, stateless HTTP/JSON APIs (`GET`, `POST`, `PUT`, `DELETE`) ideal for modern web/React clients.
- **Why SOAP for certificates**: Simulates a legacy enterprise/university certification authority with a strict, unchanging XML contract (**WSDL**).
- **What JAX-WS does**: Java API for XML Web Services — publishes `CertificateEndpoint` and auto-generates its `?wsdl` contract.
- **What JPA and Hibernate do**: JPA is the standard Java ORM specification (`@Entity`, `persistence.xml`); Hibernate is the implementation that maps Java objects to SQL tables.
- **What H2 does**: Embedded relational SQL database storing each microservice's tables in its own `.mv.db` file.
- **How services communicate & store data**: React calls REST via Vite proxy; REST services validate tokens via `AuthFilter` and call each other over HTTP (`X-Learnova-Internal`); `CertificateResource` translates REST JSON to SOAP XML for `8086`, which verifies progress via `8085` before persisting to `certificates.mv.db`.
