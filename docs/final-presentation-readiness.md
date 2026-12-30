# Learnova — Final Presentation Readiness Report

**Project:** Learnova — Online Learning Platform (SOA)  
**Reference:** `projet_service_web.pdf`  
**Active Directory:** `Plateforme-Formation-etape2/`

---

## 1. Final Readiness Verdict

**READY FOR PRESENTATION (CODE & SERVICES)** — *with 1 team-admin action remaining:* fill in your team members' names and contributions in [rapport-final-evolution.md](rapport-final-evolution.md).

All 7 processes (`8081` frontend + `8091`–`8094`, `8085` Java REST + `8086` Java SOAP) are verified, all backend/frontend automated tests pass, and the full end-to-end learning and certification workflow is verified against live H2 databases.

---

## 2. Task 1 Investigation: Why the Initial End-to-End Command Failed

- **What happened**: The initial inline `node -e "..."` command exited with code `1` (`SyntaxError: Invalid or unexpected token` at line 106: `headers: { 'Content-Type': 'text/xml; charset=utf-8', 'SOAPAction': '" \'`).
- **Root cause**: Windows PowerShell 5.1 stripped/altered `\"\"` inside the double-quoted `-e "..."` argument before Node.js executed any code. It was a shell-escaping error, not a backend defect.
- **Verification of `verify-all.mjs`**: Inspected and re-executed cleanly as a standalone `.mjs` file. It uses `node:assert/strict` on HTTP status codes and JSON/XML payloads (exits non-zero on any mismatch) and covers stages A–H without mocking.

---

## 3. Verified Frontend Routes & Authorization Table

| Route | Access Level | Frontend Guard | Backend Enforcement | Status |
|---|---|---|---|---|
| `/` | Public | `PublicLayout` | N/A (welcome page makes no protected API calls) | **VERIFIED** |
| `/login` | Public | Redirects to `/dashboard` if authenticated | `POST /api/auth/login` (`401` on bad credentials) | **VERIFIED** |
| `/register` | Public | Redirects to `/dashboard` if authenticated | `POST /api/auth/register` (`400` invalid, `409` duplicate) | **VERIFIED** |
| `/verify-certificate` | Public | `PublicLayout` | `GET /api/certificates/verify/{code}` (public, no PII) | **VERIFIED** |
| `/about`, `/contact`, `/forgot-password` | Public | `PublicLayout` | N/A | **VERIFIED** |
| `/dashboard`, `/my-learning`, `/progress`, `/quizzes`, `/certificates`, `/settings` | Authenticated Student | `DashboardLayout` (`<RequireAuth>`) → `/login` | `AuthFilter` (`401`) + `RestRouter` (`403` cross-student) | **VERIFIED** |
| `/courses`, `/courses/$courseId`, `/learn/$courseId/$lessonId` | Authenticated Student | `<RequireAuth>` → `/login` | `AuthFilter` (`401`) + `RestRouter` (`403` cross-student) | **VERIFIED** |
| `/quiz/$courseId` | Enrolled Student | `<RequireAuth>` + `d.enrolled.includes(courseId)` | `AuthFilter` (`401`) + `PlatformService.attempt` requires progress/enrollment | **VERIFIED** |
| `/admin` | Admin Role Only | `<RequireAuth>` + `demo.role !== 'admin'` Access Denied | `AuthFilter` (`401`) | **VERIFIED** |

---

## 4. Authentication & Authorization Results

- **Password storage**: `PBKDF2WithHmacSHA256` (120,000 iterations + 16-byte random salt), `@JsonIgnore` on `passwordHash`.
- **Session persistence**: `SESSION_TOKENS` table in `users.mv.db` + HMAC-SHA256 signed token.
- **Session refresh**: `DemoProvider` calls `GET /api/auth/me` on load to restore valid sessions.
- **Tampered/Revoked JWT**: Tested directly → `401 Unauthorized`.
- **Logout**: `POST /api/auth/logout` sets `revoked = true` in H2; subsequent requests with that token return `401 Unauthorized`.
- **Cross-student isolation**: Requests for another student's `/api/users/1`, `/api/progress/1/1`, `/api/certificates?studentId=1`, `/api/certificates/2` return `403 Forbidden`.

---

## 5. REST & SOAP Verification

- **REST (`8091`–`8094`, `8085`)**: `GET`, `POST`, `PUT`, `DELETE` verified across all 5 domains with `200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `500`.
- **SOAP (`8086`)**:
  - `GET http://127.0.0.1:8086/certificates?wsdl` → `200 OK` (contract preserved).
  - REST → SOAP `POST /api/certificates` → `201 Created` when lessons=100% & quiz≥70%; `422` when incomplete or quiz failed; `409` on duplicate.
  - Direct SOAP XML `verifyCertificate` → `200 OK` (`<return>true</return>`).
  - Direct SOAP XML `getCertificate` with nonexistent ID `999999` → `500` SOAP `<Fault>`.
  - Public verification `GET /api/certificates/verify/{code}` → `200 OK` without `studentId` or `email`.

---

## 6. Database Verification (6 Isolated H2 Databases)

Located in `Plateforme-Formation-etape2/.local-data/jpa/`:
- `users.mv.db` (`USER_PROFILES`, `SESSION_TOKENS`)
- `courses.mv.db` (`COURSES`, `LESSONS`)
- `enrollments.mv.db` (`ENROLLMENTS`)
- `quizzes.mv.db` (`QUIZZES`, `QUIZ_ATTEMPTS`)
- `progress.mv.db` (`COURSE_PROGRESS`, `COMPLETED_LESSONS`)
- `certificates.mv.db` (`CERTIFICATES`)

Existing student records (`id="1"` Emma Thompson and certificate `id="2"`) are preserved; `--seed` only inserts missing IDs.

---

## 7. Automated Test Results

| Check | Result | Details |
|---|---|---|
| `mvn.cmd -B -ntp compile` (`certificate-soap-service`) | **PASSED** | Java 17 clean compile |
| `mvn.cmd -B -ntp test` (`platform-rest`) | **PASSED** | `ProgressRulesTest`: **3/3 passed** |
| `npx tsc --noEmit` (`frontend`) | **PASSED** | 0 errors |
| `npm test` (`frontend` Vitest) | **PASSED** | **3 files, 10/10 tests passed** |
| `npm run build` (`frontend`) | **PASSED** | Client & SSR production bundles built |
| Postman Collection (`docs/learnova.postman_collection.json` via Node HTTP) | **PASSED** | **38/38 passed** *(Newman CLI not installed)* |
| End-to-End Workflow (`verify-all.mjs`) | **PASSED** | **8/8 stages (A–H) passed** |
| All 15 Frontend Routes HTTP `200` + Tampered JWT `401` | **PASSED** | 15/15 routes `200`, tampered JWT `401` |

*Note on Graphical Browser Testing:* Microsoft Edge was launched on `http://127.0.0.1:8081/`. Automated Chrome DevTools DOM clicking could not attach because Chrome remote debugging (`DevToolsActivePort`) is not enabled on this machine; interactive UI clicks should be demonstrated directly in the open Edge window.

---

## 8. Remaining Problems

1. **Team Member Allocation**: Update `[Nom et prénom]` and `[Contributions]` in `docs/rapport-final-evolution.md` before submitting to your professor.
2. **Postman GUI**: Import `docs/learnova.postman_collection.json` into Postman Desktop if your professor asks to see it run visually.

---

## 9. Exact Commands to Launch the Project

From `Plateforme-Formation-etape2/`:

```powershell
# Compile & start all 6 backend services + React frontend (preserving H2 data)
.\scripts\start-platform.ps1 -Seed
```

Open in browser: **http://127.0.0.1:8081/**  
WSDL URL: **http://127.0.0.1:8086/certificates?wsdl**

---

## 10. Suggested 10-Minute Demonstration Scenario for Your Professor

1. **Architecture & WSDL (1 min)**: Show `docs/architecture-soa.md` and open `http://127.0.0.1:8086/certificates?wsdl` in the browser to prove the legacy SOAP contract is live.
2. **Visitor Security (1 min)**: Open `http://127.0.0.1:8081/` in a fresh/incognito window. Show the public Welcome page, then try visiting `/courses` directly → show automatic redirect to `/login`.
3. **Registration & Login (2 min)**: Click **Create Account**, register a new student, then **Sign In** → show redirect to `/dashboard` and dynamic navigation.
4. **Learning & Quiz Workflow (3 min)**: Open **Explore Courses** → select a course → **Enroll** → complete lessons → open **Quizzes** and pass the quiz (≥ 70%) → show **My Progress** updated.
5. **SOAP Certificate & PDF (2 min)**: Open **Certificates** → click **Request certificate** (calls REST → SOAP → H2) → click **View Certificate** (A4 landscape preview) → click **Download Certificate PDF** → copy the verification code.
6. **Public Verification & Logout (1 min)**: Click **Logout** → verify `/courses` is blocked again → open `/verify-certificate` without logging in → paste the code → show **Certificate verified successfully.** without exposing private student data.
