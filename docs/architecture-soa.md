# Architecture SOA Learnova

Les 5 services REST partagent le module Java `platform-rest`, lancé une fois par domaine métier (`users`, `courses`, `enrollments`, `quizzes`, `progress`). Chaque processus sélectionne son unité JPA dans `META-INF/persistence.xml` et sa propre base H2 sous `.local-data/jpa/`. Le service SOAP (`certificate-soap-service`) possède son propre module Java, son WSDL et sa base H2. Le frontend React/TypeScript communique avec les API REST via le proxy Vite (`8081`).

## Architecture globale

```mermaid
flowchart LR
  UI["React / TypeScript (8081)"] -->|/api/auth & /api/users| U["Users & Auth REST (8091)"]
  UI -->|/api/courses| C["Courses REST (8092)"]
  UI -->|/api/enrollments| E["Enrollments REST (8093)"]
  UI -->|/api/quizzes| Q["Quizzes REST (8094)"]
  UI -->|/api/progress & /api/certificates| P["Progress & Façade Certificats REST (8085)"]
  P -->|SOAP XML| S["Certificats SOAP / WSDL (8086)"]
  P -->|REST interne loopback + secret (8087)| S
  S -->|GET progression interne| P
  U --> DU[("users.mv.db (H2)")]
  C --> DC[("courses.mv.db (H2)")]
  E --> DE[("enrollments.mv.db (H2)")]
  Q --> DQ[("quizzes.mv.db (H2)")]
  P --> DP[("progress.mv.db (H2)")]
  S --> DS[("certificates.mv.db (H2)")]
```

## Responsabilités et technologies

| Service | Type | Technologies | Tables H2 |
|---|---|---|---|
| **Users & Auth** (`8091`) | REST | Java 17, Jersey JAX-RS, JPA/Hibernate, PBKDF2, HMAC-SHA256 | `USER_PROFILES`, `SESSION_TOKENS` |
| **Courses** (`8092`) | REST | Java 17, Jersey JAX-RS, JPA/Hibernate | `COURSES`, `LESSONS` |
| **Enrollments** (`8093`) | REST | Java 17, Jersey JAX-RS, JPA/Hibernate | `ENROLLMENTS` |
| **Quizzes** (`8094`) | REST | Java 17, Jersey JAX-RS, JPA/Hibernate | `QUIZZES`, `QUIZ_ATTEMPTS` |
| **Progress & Façade** (`8085`) | REST | Java 17, Jersey JAX-RS, JPA/Hibernate, `HttpClient` | `COURSE_PROGRESS`, `COMPLETED_LESSONS` |
| **Certificats** (`8086`) | **SOAP** | Java 17, JAX-WS (`Endpoint.publish`), JPA/Hibernate | `CERTIFICATES` |

## Sécurité et module d'authentification

- **Inscription (`POST /api/auth/register`)** : valide le nom, le format d'email et la robustesse du mot de passe (min. 8 caractères avec lettres et chiffres), vérifie l'unicité de l'email (`409` en doublon) et hache le mot de passe avec **PBKDF2WithHmacSHA256** (120 000 itérations + sel aléatoire 16 octets).
- **Connexion (`POST /api/auth/login`)** : vérifie le mot de passe en temps constant, crée une session `SessionToken` en base H2 (`users.mv.db`) et émet un jeton signé **HMAC-SHA256**.
- **Filtre d'autorisation (`AuthFilter`)** : intercepte toutes les requêtes REST. Seules les routes `/api/auth/*`, `/api/certificates/verify/*` et les appels inter-services authentifiés par `X-Learnova-Internal` sont autorisés sans jeton étudiant. Toute requête étudiante vérifie le jeton Bearer et la session active ; `RestRouter` et `CertificateResource` bloquent l'accès aux données d'un autre étudiant (`403 Forbidden`).
- **Déconnexion (`POST /api/auth/logout`)** : révoque `SessionToken` en base H2 (`revoked = true`), rendant le jeton immédiatement invalide (`401`).

## Communications entre services et parcours étudiant

```mermaid
sequenceDiagram
  participant UI as Frontend React
  participant U as Users/Auth (8091)
  participant E as Enrollments (8093)
  participant C as Courses (8092)
  participant P as Progress (8085)
  participant Q as Quizzes (8094)
  participant S as SOAP Certificats (8086)

  UI->>U: POST /api/auth/login
  U-->>UI: 200 OK (JWT + profil)
  UI->>E: POST /api/enrollments (Bearer JWT)
  E->>U: Vérifier profil (X-Learnova-Internal)
  E->>C: Vérifier cours (X-Learnova-Internal)
  E-->>UI: 201 Created
  UI->>P: PUT /api/progress/{student}/{course}/lessons/{n}
  P-->>UI: 200 OK
  UI->>Q: POST /api/quizzes/{course}/attempts
  Q->>P: PUT score quiz (X-Learnova-Internal)
  Q-->>UI: 201 Created
  UI->>P: POST /api/certificates
  P->>S: SOAP generateCertificate(studentId, courseId)
  S->>P: GET /api/progress/{student}/{course}
  alt Progression absente ou score < 70%
    S-->>P: CertificateFault (NOT_FOUND / NOT_COMPLETED)
    P-->>UI: 404 ou 422
  else Certificat déjà délivré
    S-->>P: CertificateFault (ALREADY_EXISTS)
    P-->>UI: 409 Conflict
  else Conditions réunies
    S->>S: Persister dans certificates.mv.db (status=VALID)
    S-->>P: Certificat XML
    P-->>UI: 201 Created (JSON enrichi)
  end
  UI->>P: GET /api/certificates/verify/{code} (public)
  P->>S: GET REST interne /internal/certificates/{code}
  P->>S: SOAP verifyCertificate(certificateCode)
  S-->>P: Booléen SOAP + détail REST interne
  P-->>UI: JSON public (VALID, REVOKED ou NOT_FOUND)
```

## Contrats REST et SOAP

- **REST** : chaque ressource expose `GET` (liste et détail), `POST`, `PUT`, `DELETE` en JSON avec codes HTTP `200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `500`.
- **SOAP (`http://127.0.0.1:8086/certificates?wsdl`)** : espace de noms `http://cert.formation.tn/`, exactement quatre opérations historiques : `generateCertificate`, `getCertificate`, `verifyCertificate` et `listCertificates`, avec les fautes métier historiques `CertificateFault` sur les opérations concernées. La recherche détaillée par code est fournie par l'adaptateur REST interne de boucle locale sur `8087`; la révocation reste une logique de service interne sans route publique.
