# Guide de visualisation des bases de données H2 — Learnova SOA

Ce guide explique comment ouvrir **H2 Console** pour consulter en direct les données enregistrées dans les **6 bases de données H2** de la plateforme Learnova, même lorsque les microservices sont en cours d'exécution.

---

## 1. Emplacement des bases H2

Toutes les bases de données H2 actives sont stockées sur disque dans :

```text
Plateforme-Formation-etape2\.local-data\jpa\
```

| Microservice | Port | Fichier H2 | Unité JPA (`persistence.xml`) | Tables |
|---|---:|---|---|---|
| **Users & Auth** | `8091` | `users.mv.db` | `users` | `USER_PROFILES`, `SESSION_TOKENS` |
| **Courses** | `8092` | `courses.mv.db` | `courses` | `COURSES`, `LESSONS` |
| **Enrollments** | `8093` | `enrollments.mv.db` | `enrollments` | `ENROLLMENTS` |
| **Quizzes** | `8094` | `quizzes.mv.db` | `quizzes` | `QUIZZES`, `QUIZ_ATTEMPTS` |
| **Progress & Façade** | `8085` | `progress.mv.db` | `progress` | `COURSE_PROGRESS`, `COMPLETED_LESSONS` |
| **Certificats SOAP** | `8086` | `certificates.mv.db` | `certPU` | `CERTIFICATES` |

> *Note :* Les dossiers `backend/progress-service` (MySQL) et `backend/progress-service-node` (MongoDB) sont d'anciens modules historiques inactifs.

---

## 2. Démarrer les services nécessaires

Depuis `Plateforme-Formation-etape2/` :

```powershell
.\scripts\start-platform.ps1 -Seed
```

Le lanceur démarre les 6 microservices avec l'option `AUTO_SERVER=TRUE`, ce qui permet à H2 Console de se connecter aux bases **en même temps** que les services Java sans conflit de verrouillage.

---

## 3. Démarrer H2 Console

Dans un **nouveau** terminal PowerShell (depuis `Plateforme-Formation-etape2/`) :

```powershell
.\scripts\start-h2-console.ps1
```

La console écoute uniquement en local (`127.0.0.1` / `only local connections`) sur le port **`8082`** (aucun conflit avec les ports `8081`, `8085`, `8086`, `8091`–`8094`).

---

## 4. URL à ouvrir dans le navigateur

```text
http://127.0.0.1:8082
```

---

## 5. Driver à utiliser

- **Driver Class** : `org.h2.Driver`

---

## 6. URLs JDBC à saisir pour chaque base

Dans H2 Console, sélectionnez **Generic H2 (Embedded)** et saisissez l'URL correspondant à la base souhaitée :

| Base | URL JDBC exacte |
|---|---|
| **Users / Auth** | `jdbc:h2:file:<PROJECT_ROOT>/.local-data/jpa/users;IFEXISTS=TRUE;AUTO_SERVER=TRUE` |
| **Courses** | `jdbc:h2:file:<PROJECT_ROOT>/.local-data/jpa/courses;IFEXISTS=TRUE;AUTO_SERVER=TRUE` |
| **Enrollments** | `jdbc:h2:file:<PROJECT_ROOT>/.local-data/jpa/enrollments;IFEXISTS=TRUE;AUTO_SERVER=TRUE` |
| **Quizzes** | `jdbc:h2:file:<PROJECT_ROOT>/.local-data/jpa/quizzes;IFEXISTS=TRUE;AUTO_SERVER=TRUE` |
| **Progress** | `jdbc:h2:file:<PROJECT_ROOT>/.local-data/jpa/progress;IFEXISTS=TRUE;AUTO_SERVER=TRUE` |
| **Certificates (SOAP)** | `jdbc:h2:file:<PROJECT_ROOT>/.local-data/jpa/certificates;IFEXISTS=TRUE;AUTO_SERVER=TRUE` |

> L'option `IFEXISTS=TRUE` empêche toute création accidentelle d'une nouvelle base vide en cas d'erreur de frappe.

---

## 7. Utilisateur et mot de passe

- **User Name** : *(laisser vide)*
- **Password** : *(laisser vide)*

Les fichiers `persistence.xml` ne définissent pas d'identifiants JDBC ; Hibernate a donc initialisé les bases H2 locales avec un utilisateur vide.

---

## 8. Afficher les tables

Une fois connecté à une base dans H2 Console :
- Les tables apparaissent directement dans le panneau de gauche.
- Vous pouvez aussi exécuter : `SHOW TABLES;`

---

## 9. Requêtes SQL utiles (noms réels des tables et colonnes)

### Base `users`
```sql
-- Lister les étudiants (mots de passe hachés en PBKDF2, jamais en clair)
SELECT ID, NAME, EMAIL, ROLE, LEFT(PASSWORDHASH, 25) AS HASH_PREFIX FROM USER_PROFILES;

-- Voir les sessions actives ou révoquées
SELECT ID, STUDENTID, EXPIRESAT, REVOKED FROM SESSION_TOKENS;
```

### Base `courses`
```sql
SELECT ID, TITLE, CATEGORY, LEVEL, HOURS, RATING FROM COURSES;
SELECT COURSE_ID, POSITION_INDEX, ID AS LESSON_ID, TITLE, MINUTES FROM LESSONS ORDER BY COURSE_ID, POSITION_INDEX;
```

### Base `enrollments`
```sql
SELECT ID, STUDENTID, COURSEID FROM ENROLLMENTS;
```

### Base `quizzes`
```sql
SELECT ID AS COURSE_ID FROM QUIZZES;
SELECT ID, STUDENTID, COURSEID, SCORE FROM QUIZ_ATTEMPTS;
```

### Base `progress`
```sql
SELECT ID, STUDENTID, COURSEID, TOTALLESSONS, QUIZSCORE FROM COURSE_PROGRESS;
SELECT PROGRESS_ID, COMPLETEDLESSONS FROM COMPLETED_LESSONS;
```

### Base `certificates`
```sql
SELECT ID, STUDENTID, COURSEID, CODE, ISSUEDAT, STATUS FROM CERTIFICATES;
```

---

## 10. Arrêter proprement la console et les services

1. Dans **H2 Console**, cliquez sur le bouton **Disconnect** (icône rouge en haut à gauche).
2. Dans les deux terminaux PowerShell (`start-h2-console.ps1` et `start-platform.ps1`), appuyez sur **`Ctrl + C`**.
