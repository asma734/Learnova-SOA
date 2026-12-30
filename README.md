# Learnova-SOA
Plateforme de formation en ligne basée sur une architecture SOA (REST et SOAP)

---

**Learnova** est une application universitaire distribuée conforme à une architecture orientée services (**SOA**) :
- **5 microservices REST** en **Java 17 / Jersey (JAX-RS)** avec persistance **JPA / Hibernate** et bases **H2** séparées par service.
- **1 service SOAP hérité** en **Java 17 / JAX-WS** avec contrat **WSDL**, persistance **JPA / Hibernate** et sa propre base **H2**.
- **1 frontend Web** en **React 19 / TypeScript / Vite / TanStack Router**, avec mode clair/sombre, espace étudiant protégé par authentification JWT + PBKDF2, génération de certificats PDF A4 paysage, et portail public de vérification (`/verify-certificate`).

---

## Prérequis

- **Java 17** (JDK)
- **Apache Maven 3.9+** (`mvn.cmd`)
- **Node.js 20+** et **npm**
- **PowerShell** (Windows)

---

## Installation

Depuis `Plateforme-Formation-etape2/` :

```powershell
# 1. Installer les dépendances frontend
Push-Location frontend
npm.cmd ci
Pop-Location

# 2. Compiler les modules Java et générer les classpaths Maven
foreach ($module in @('platform-rest','certificate-soap-service')) {
  Push-Location "backend/$module"
  mvn.cmd -B -ntp compile org.apache.maven.plugins:maven-dependency-plugin:3.8.1:build-classpath "-Dmdep.outputFile=target/classpath.txt"
  Pop-Location
}
```

---

## Lancement de la plateforme

```powershell
.\scripts\start-platform.ps1 -Seed
```

- L'option `-Seed` initialise le catalogue de 12 cours, les quiz et les données de démonstration dans `.local-data/jpa/` sans écraser les données existantes.
- Ouvrir le site sur : **http://127.0.0.1:8081/**
- Pour une démonstration isolée sur ports libres et bases H2 temporaires : `node scripts/run-jpa-platform.cjs --demo`

---

## Services, Ports et Bases de données

| Service | Type | Port | Endpoints principaux | Base de données H2 (`.local-data/jpa/`) | Tables JPA/Hibernate |
|---|---|---:|---|---|---|
| **Frontend React** | UI Web | `8081` | `/`, `/login`, `/register`, `/dashboard`, `/courses`, `/certificates`, `/verify-certificate` | — | — |
| **Users & Auth** | REST | `8091` | `/api/auth/*`, `/api/users` | `users.mv.db` | `USER_PROFILES`, `SESSION_TOKENS` |
| **Courses** | REST | `8092` | `/api/courses` | `courses.mv.db` | `COURSES`, `LESSONS` |
| **Enrollments** | REST | `8093` | `/api/enrollments` | `enrollments.mv.db` | `ENROLLMENTS` |
| **Quizzes** | REST | `8094` | `/api/quizzes`, `/api/quizzes/{courseId}/attempts` | `quizzes.mv.db` | `QUIZZES`, `QUIZ_ATTEMPTS` |
| **Progress & Façade Certificats** | REST | `8085` | `/api/progress`, `/api/certificates`, `/api/certificates/verify/{code}` | `progress.mv.db` | `COURSE_PROGRESS`, `COMPLETED_LESSONS` |
| **Certificate Service** | **SOAP** | `8086` | `http://127.0.0.1:8086/certificates` (**WSDL** : `?wsdl`) | `certificates.mv.db` | `CERTIFICATES` |
| **Certificate internal adapter** | REST interne, loopback | `8087` | `/internal/certificates/{code}` (secret `X-Learnova-Internal`) | Base du service certificats | — |

> **Couches backend (`platform-rest`)** : `tn.formation.platform.model` (`Models`), `tn.formation.platform.service` (`PlatformService`, `AuthSecurity`, `ProgressRules`), `tn.formation.platform.resource` (`RestRouter`, `AuthResource`, `AuthFilter`, `CertificateResource`, `Main`).

---

## Exemples de requêtes et réponses

### 1. Inscription et connexion (REST)

```powershell
# Inscription
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8091/api/auth/register `
  -ContentType "application/json" `
  -Body '{"name":"Alice Martin","email":"alice@learnova.test","password":"<mot-de-passe-test>"}'

# Connexion (retourne le JWT)
$login = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8091/api/auth/login `
  -ContentType "application/json" `
  -Body '{"email":"alice@learnova.test","password":"<mot-de-passe-test>"}'
$headers = @{ Authorization = "Bearer $($login.token)" }
```

### 2. Lecture des cours protégée (REST)

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8092/api/courses -Headers $headers
```

### 3. Vérification publique d'un certificat (REST interne + SOAP, sans connexion)

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8085/api/certificates/verify/<CODE_CERTIFICAT>
```

Réponse JSON :
```json
{
  "valid": true,
  "status": "VALID",
  "certificate": {
    "id": "<id-certificat>",
    "code": "<code-certificat>",
    "issuedAt": "<date-émission>",
    "status": "VALID",
    "studentName": "<nom du titulaire>",
    "courseTitle": "<titre du cours>"
  }
}
```

### 4. Contrat WSDL du service SOAP

```powershell
Invoke-RestMethod http://127.0.0.1:8086/certificates?wsdl
```

Le WSDL historique expose exactement `generateCertificate`, `getCertificate`, `verifyCertificate` et `listCertificates`. Le détail par code utilisé par la façade REST passe par l'adaptateur interne sur `8087`; il n'ajoute pas d'opération au contrat SOAP. Le champ interne `status` n'est pas publié dans le type XML historique.

## Configuration des secrets

Le lanceur partage un secret interne entre les services. S'il n'existe pas de variable `LEARNOVA_AUTH_SECRET`, il crée un secret local dans `.local-data/jpa/.auth-secret`, ignoré par Git. Pour configurer explicitement le secret avant le lancement :

```powershell
$env:LEARNOVA_AUTH_SECRET = '<secret local non versionné>'
.\scripts\start-platform.ps1 -Seed
```

Ne copiez jamais ce secret dans le dépôt ou dans un rapport.

## H2 Console

Après compilation du backend et lancement de la plateforme, ouvrez un autre terminal PowerShell :

```powershell
.\scripts\start-h2-console.ps1
```

La console locale est disponible sur **http://127.0.0.1:8082**. Le script affiche les six URL JDBC avec `IFEXISTS=TRUE`; sélectionnez `org.h2.Driver`. Le guide détaillé est [docs/guide-visualisation-h2.md](docs/guide-visualisation-h2.md). Fermez la console avec `Ctrl+C`.

---

## Tests et Collection Postman

- **Collection Postman** : importer [`docs/learnova.postman_collection.json`](docs/learnova.postman_collection.json) (38 requêtes couvrant l'inscription, la connexion JWT, l'isolation étudiante 403, le CRUD REST, le flux quiz/progression, l'émission et la vérification SOAP, les erreurs 400/401/404/409, le WSDL et la déconnexion).
- **Tests frontend** :
  ```powershell
  Push-Location frontend
  npx tsc --noEmit
  npm test
  npm run build
  Pop-Location
  ```
- **Tests backend Maven** :
  ```powershell
  Push-Location backend/platform-rest
  mvn.cmd test
  Pop-Location
  ```
- **Test d'intégration des services** (bases H2 temporaires isolées) :
  ```powershell
  node scripts/run-jpa-platform.cjs --test --available-ports
  ```

Documentation complémentaire : [Architecture SOA](docs/architecture-soa.md) · [Rapport final](docs/rapport-final-evolution.md).
