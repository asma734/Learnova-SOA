# Rapport de finalisation — Learnova SOA

## 1. Sujet et référence

**Sujet choisi :** Plateforme de formation en ligne (**Learnova**), issu de la liste officielle du document `projet_service_web.pdf` (page 3).
L'application couvre la gestion des profils et de l'authentification des étudiants, le catalogue de cours et leçons, les inscriptions, les quiz avec notation serveur, le suivi de progression et la délivrance/vérification de certificats.

## 2. Liste des services, technologies et bases de données

| Service | Rôle | Type | Technologies | Base de données (H2) |
|---|---|---|---|---|
| **Users & Auth** (`8091`) | Inscription, connexion, jetons JWT, profils étudiants | **REST** | Java 17, Jersey JAX-RS, JPA/Hibernate, PBKDF2, HMAC-SHA256 | `users.mv.db` (`USER_PROFILES`, `SESSION_TOKENS`) |
| **Courses** (`8092`) | Catalogue des cours et contenu des leçons | **REST** | Java 17, Jersey JAX-RS, JPA/Hibernate | `courses.mv.db` (`COURSES`, `LESSONS`) |
| **Enrollments** (`8093`) | Inscriptions des étudiants aux cours | **REST** | Java 17, Jersey JAX-RS, JPA/Hibernate | `enrollments.mv.db` (`ENROLLMENTS`) |
| **Quizzes** (`8094`) | Questions, soumission et notation des tentatives | **REST** | Java 17, Jersey JAX-RS, JPA/Hibernate | `quizzes.mv.db` (`QUIZZES`, `QUIZ_ATTEMPTS`) |
| **Progress & Façade** (`8085`) | Suivi des leçons, scores et façade REST vers SOAP | **REST** | Java 17, Jersey JAX-RS, JPA/Hibernate, `HttpClient` | `progress.mv.db` (`COURSE_PROGRESS`, `COMPLETED_LESSONS`) |
| **Certificate Service** (`8086`) | Service hérité d'émission, consultation, révocation et vérification | **SOAP** | Java 17, JAX-WS, JPA/Hibernate | `certificates.mv.db` (`CERTIFICATES`) |
| **Frontend** (`8081`) | Interface visiteur, espace étudiant protégé, PDF A4, vérif. publique | Web UI | React 19, TypeScript, Vite, TanStack Router, jsPDF | — |

> *Note :* Les dossiers `backend/progress-service` (MySQL) et `backend/progress-service-node` (Node.js/Express/MongoDB) sont d'anciennes implémentations historiques conservées hors du lancement actif.

## 3. Architecture et organisation en couches

Chaque service REST suit strictement le découpage demandé :
- **`model`** (`Models.java`, `Certificate.java`) : entités JPA/Hibernate annotées `@Entity` et mappées dans `META-INF/persistence.xml`.
- **`service`** (`PlatformService.java`, `AuthSecurity.java`, `ProgressRules.java`, `CertificateService.java`) : logique métier, validation, hachage PBKDF2, signature JWT et règles de progression.
- **`resource`** (`RestRouter.java`, `AuthResource.java`, `AuthFilter.java`, `CertificateResource.java`, `CertificateEndpoint.java`) : exposition JAX-RS / JAX-WS sans logique métier.

Les diagrammes d'architecture et de séquence complets (incluant les cas d'échec `401`, `403`, `404`, `409`, `422` et `CertificateFault`) sont disponibles dans [architecture-soa.md](architecture-soa.md).

## 4. Fonctionnalités principales et sécurité

- **Séparation visiteur / étudiant** : un visiteur non connecté n'accède qu'à la page d'accueil, aux pages d'inscription/connexion et au portail public `/verify-certificate`. Les routes `/dashboard`, `/courses`, `/learn/*`, `/quizzes`, `/progress`, `/certificates` et `/settings` sont protégées côté frontend (`RequireAuth`) et côté backend (`AuthFilter`).
- **Authentification réelle** : inscription avec validation et hachage PBKDF2WithHmacSHA256, connexion avec émission d'un jeton HMAC-SHA256 persisté dans `SESSION_TOKENS`, déconnexion avec révocation serveur, et isolation stricte entre étudiants (`403 Forbidden`).
- **Gestion professionnelle des certificats** : affichage des noms réels (étudiant + cours), aperçu visuel A4 paysage (`View Certificate`), téléchargement PDF vectoriel (`jsPDF`), copie du code, vérification serveur avec 3 états (`VALID`, `NOT_FOUND`, `REVOKED`), et page publique `/verify-certificate` sans fuite de données privées.

## 5. Tests et vérifications

- **Compilation et tests Java Maven** : `mvn.cmd test` dans `backend/platform-rest` et `mvn.cmd compile` dans `backend/certificate-soap-service`.
- **Frontend** : `npx tsc --noEmit`, `npm test` (Vitest), `npm run build`.
- **Collection Postman** : [`learnova.postman_collection.json`](learnova.postman_collection.json) (38 requêtes couvrant auth, CRUD REST, SOAP WSDL, erreurs HTTP et nettoyage).

## 6. Répartition du travail entre les membres de l'équipe

*(À compléter avec les noms et contributions réelles avant la remise finale)*

- **Membre 1 :** `[Nom et prénom]` — `[Contributions : ex. Services REST / JPA / Auth]`
- **Membre 2 :** `[Nom et prénom]` — `[Contributions : ex. Service SOAP / WSDL / Certificats]`
- **Membre 3 :** `[Nom et prénom]` — `[Contributions : ex. Frontend React / UX / Tests Postman]`
