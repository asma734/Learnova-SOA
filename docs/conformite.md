# Rapport de conformité

## Référence et périmètre

Le document officiel `projet_service_web.pdf`, pages 1 à 4, demande une application distribuée, des couches model/service/resource (RestRouter), JPA/Hibernate avec `persistence.xml`, REST JSON avec GET/POST/PUT/DELETE et codes 200/201/400/404/500, un service SOAP hérité, une collection Postman et une documentation de lancement. Le sujet « Plateforme de formation en ligne » cite cours, quiz, progression et certificats. La répartition précise des services relève de l’équipe.

| Composant initial | État initial | Exigence | Correction |
|---|---|---|---|
| Progression Node | Express/Mongoose/MongoDB | JPA/Hibernate | Nouveau domaine REST Java actif |
| Progression Java historique | Jersey/JPA/MySQL | Couches et persistance | Conservé hors lancement actif |
| Certificats SOAP | JAX-WS/MongoDB | SOAP hérité et JPA | Dépôt JPA, opérations et champs XML conservés |
| Catalogue et leçons | Tableaux TypeScript | Persistance métier | Service cours JPA, catalogue initial importable |
| Inscriptions | État React | Persistance métier | Service inscriptions JPA |
| Quiz | Questions et calcul côté React | Persistance métier | Service quiz, calcul et tentative côté serveur |
| Profils | État React | Persistance métier | API CRUD JPA et formulaire de création de profil |
| Connexion et inscription au compte | `AuthResource`, `AuthFilter`, `authService` | Authentification réelle et isolation étudiante | Inscription, connexion, session et déconnexion implémentées; le scénario d'authentification doit être inclus dans la vérification finale dédiée |
| Documentation | Ancienne architecture | README, diagrammes, Postman | Documentation et collection actualisées |

## Choix et sauvegarde

Une sauvegarde des sources a été créée dans `.backups/sources-avant-conformite-20261230-102315.zip`. Elle exclut les dépendances, sorties générées, journaux et fichiers `.env` réels. Les fichiers `.env` originaux sont restés en place.

La lecture des métadonnées MySQL historiques a échoué avec une connexion indisponible sur `127.0.0.1:3306`. Le lancement utilise donc des fichiers H2 distincts, compatibles JPA/Hibernate. Aucun contenu historique n’est importé ou supprimé. Le catalogue de démonstration est initialisé explicitement avec `-Seed`.

## Fichiers

- Créés dans `backend/platform-rest` — `pom.xml`, `persistence.xml`, `Models.java`, `PlatformService.java`, `RestRouter.java`, `Main.java`, `CertificateResource.java`.
- Modifiés dans `backend/certificate-soap-service` — `pom.xml`, `persistence.xml`, `Certificate.java`, `CertificateRepository.java`.
- Modifiés dans `frontend` — `vite.config.ts`, `src/services/api.ts`, `src/context/demo.tsx`, les routes de détail de cours, leçon, quiz, inscription de profil et connexion.
- Créés ou modifiés — `database/demo-catalog.json`, `scripts/run-jpa-platform.cjs`, `scripts/test-certification-integration.cjs`, `scripts/start-platform.ps1`, `.gitignore`, `README.md`, `docs/architecture-soa.md`, `docs/contrat-progression.md`, `docs/conformite.md`, `docs/learnova.postman_collection.json`.

## Services et contrats

Les cinq domaines REST utilisent Jersey/JAX-RS, Hibernate et H2. Chaque processus sélectionne son unité de persistance. Le SOAP utilise JAX-WS et son propre dépôt Hibernate. Les URL et responsabilités figurent dans [architecture-soa.md](architecture-soa.md).

Les ressources REST sont `/api/users`, `/api/courses`, `/api/enrollments`, `/api/quizzes` et `/api/progress`. Chaque ressource propose GET liste, POST création, GET/PUT/DELETE par identifiant. Les quiz ajoutent `POST /api/quizzes/{courseId}/attempts`. Les progressions ajoutent `GET/DELETE /api/progress/{studentId}/{courseId}`, `PUT .../lessons/{number}` et `PUT .../quiz`.

Les opérations SOAP sont `generateCertificate`, `getCertificate`, `listCertificates` et `verifyCertificate`. Les paramètres et les champs JAXB existants sont conservés. Le WSDL a été chargé et l’opération de génération a été exercée via la façade REST.

| Opération SOAP | Paramètres | Réponse |
|---|---|---|
| `generateCertificate` | `studentId`, `courseId` | Certificat ou faute métier |
| `getCertificate` | `certificateId` | Certificat ou faute métier |
| `listCertificates` | `studentId` | Liste de certificats |
| `verifyCertificate` | `certificateCode` | Booléen |

## Bases réellement créées pendant le test

Une lecture des métadonnées des fichiers H2 temporaires a confirmé les tables suivantes.

| Fichier | Tables |
|---|---|
| `users.mv.db` | `USER_PROFILES` |
| `courses.mv.db` | `COURSES`, `LESSONS` |
| `enrollments.mv.db` | `ENROLLMENTS` |
| `quizzes.mv.db` | `QUIZZES`, `QUIZ_ATTEMPTS` |
| `progress.mv.db` | `COURSE_PROGRESS`, `COMPLETED_LESSONS` |
| `certificates.mv.db` | `CERTIFICATES` |

## Tests exécutés

| Commande | Résultat |
|---|---|
| Maven `test` dans `backend/platform-rest` et `backend/certificate-soap-service` | BUILD SUCCESS, aucun test unitaire Java déclaré |
| `node scripts/run-jpa-platform.cjs --test` | Réussi sur bases H2 et ports temporaires. Initialisation du catalogue, CRUD REST, erreurs 400/404, quiz, progression, refus de certificat incomplet, émission et vérification SOAP, WSDL |
| `node node_modules/typescript/bin/tsc --noEmit` dans `frontend` | Réussi |
| `npm.cmd test` dans `frontend` | 2 fichiers, 4 tests réussis |
| `npm.cmd run build` dans `frontend` | Réussi |
| Lecture des métadonnées H2 via JShell | Tables du tableau confirmées |
| Lecture H2 après arrêt | 12 cours, 1 tentative de test et 1 certificat présents sur disque |
| Parcours navigateur sur `--demo` | Cinq leçons enregistrées, quiz soumis, certificat affiché. Un conflit de création simultanée de progression a été corrigé côté client. |

Le premier essai d’intégration a rencontré une erreur dans une assertion du script de test. Elle a été corrigée avant le passage réussi. Les bases temporaires sont conservées dans le répertoire affiché par le test.

## Limites

- Le backend et le frontend contiennent un parcours d'authentification réel (`/api/auth/register`, `/login`, `/me`, `/logout`). Le présent audit ne constitue pas un nouveau test de bout en bout de l'authentification; vérifier ce parcours avant la présentation.
- Les données MongoDB/MySQL existantes n’ont pas été migrées. La disponibilité physique des bases historiques n’a pas été confirmée.
- La conservation des signatures SOAP et les échanges ont été vérifiés. Une comparaison octet par octet avec un WSDL historique exporté n’a pas été réalisée.
- Les transactions entre services ne sont pas atomiques. Une tentative de quiz peut être enregistrée avant un échec de synchronisation de progression.
- La répartition nominative du travail n’a pas été fournie. Pour le rapport de l’équipe, attribuer les services REST, SOAP, frontend et validation aux membres réels.

## Démarrage

Depuis la racine de `Plateforme-Formation-etape2`, Java 17, Maven et Node étant disponibles.

```powershell
.\scripts\start-platform.ps1 -Seed
```

Ouvrir `http://127.0.0.1:8081`. Les bases dédiées sont créées dans `.local-data/jpa`. Pour une démonstration temporaire après compilation des modules, `node scripts/run-jpa-platform.cjs --demo` affiche une URL libre et utilise des fichiers H2 temporaires.

## Verdict

**NON CONFORME POUR LA REMISE ACADÉMIQUE tant que la répartition réelle du travail n'est pas renseignée.** Les exigences techniques de persistance, REST, SOAP et WSDL sont couvertes; le cahier des charges demande aussi la répartition du travail dans le rapport. Cette information d'équipe est absente et ne doit pas être inventée. Le contrat SOAP a depuis été vérifié en exécution : exactement quatre opérations, avec l'adaptateur REST interne pour la recherche détaillée par code.
