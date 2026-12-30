# Audit final de conformité — Plateforme de formation

Référence normative exclusive — `projet_service_web.pdf`, quatre pages. Le rapport précédent et les sources modifiées sont conservés dans `.backups/sources-avant-corrections-finales-20261230`.

## Verdict

**PARTIELLEMENT CONFORME**

Le parcours technique testé fonctionne sur des bases H2 isolées. Le défaut de packaging SOAP est corrigé. La répartition nominative du travail demandée par le PDF reste à compléter avec les contributions réelles de l’équipe. L’identité du contrat SOAP historique ne peut pas être établie sans WSDL historique. Aucun changement de l’interface SOAP n’a été effectué.

## Corrections réalisées

| Domaine | Modification |
|---|---|
| SOAP | Suppression de l’exclusion Maven de `META-INF/persistence.xml`. Le JAR propre contient `certPU` et le pilote H2. Le XML compilé a la même empreinte SHA-256 que la source. |
| Progression | Le total fourni doit correspondre au nombre de leçons du cours. Les numéros doivent appartenir à ce cours. Les doublons étudiant/cours sont refusés. Les scores doivent être des entiers de 0 à 100 et correspondre à une tentative enregistrée. |
| Quiz | Validation des questions et de leurs options à la création et à la modification. Une tentative exige une progression existante. Le score enregistré est transmis au service de progression. |
| Cohérence | Une modification d’inscription contrôle les références et les doublons. L’ordre ou le nombre des leçons ne peut être modifié lorsqu’une progression existe pour le cours. |
| Postman | Les 30 requêtes sont conservées, avec assertions de statut et de champs JSON. Deux cas négatifs 400 et 404 sont ajoutés. La tentative précède la mise à jour du score. La réponse d’émission fournit le code de vérification. |
| Intégration | Le lanceur isolé transmet l’URL du service quiz. Le test couvre les entrées invalides, le redémarrage des services progression et SOAP, la relecture du certificat et le relais frontend. |

Les routes REST existantes sont conservées. Une lecture additive `GET /api/quizzes/{course}/attempts/{student}` permet de vérifier les scores enregistrés entre services. Le seuil de réussite reste 70.

## Fichiers sources concernés

- `backend/certificate-soap-service/pom.xml`
- `backend/platform-rest/pom.xml`
- `backend/platform-rest/src/main/java/tn/formation/platform/service/PlatformService.java`
- `backend/platform-rest/src/main/java/tn/formation/platform/service/ProgressRules.java` — nouveau
- `backend/platform-rest/src/main/java/tn/formation/platform/resource/RestRouter.java`
- `backend/platform-rest/src/test/java/tn/formation/platform/service/ProgressRulesTest.java` — nouveau
- `docs/learnova.postman_collection.json`
- `scripts/run-jpa-platform.cjs`
- `docs/audit-final-conformite-prof.md`

La sauvegarde de RestRouter a été reconstituée après modification en retirant la méthode ajoutée. Les autres fichiers préexistants concernés ont été copiés avant modification.

Aucun fichier `.env` ni aucune base existante n’a été modifié. Les essais ont utilisé des fichiers H2 temporaires distincts. Les processus arrêtés pendant les essais étaient ceux créés par le lanceur de test.

## Contrat SOAP observé

Le WSDL a été récupéré sur le service démarré avec les classes compilées. L’espace de noms est `http://cert.formation.tn/` et le service déclaré est `CertificateService`. Le schéma XML référencé a également répondu.

| Opération | Paramètres | Réponse |
|---|---|---|
| `generateCertificate` | `studentId`, `courseId` | Certificat ou faute métier |
| `getCertificate` | `certificateId` | Certificat ou faute métier |
| `listCertificates` | `studentId` | Liste de certificats ou faute métier |
| `verifyCertificate` | `certificateCode` | Booléen |

Le certificat comporte `id` (long), `studentId`, `courseId`, `code` et `issuedAt` (chaînes). Le schéma expose les éléments de réponse et `CertificateFault`. Une lecture d’identifiant absent a produit une faute SOAP HTTP 500 pendant le test. Aucun WSDL historique n’a été retrouvé lors de l’audit précédent. Aucune comparaison historique d’identité n’est donc revendiquée.

## Validations réellement exécutées

| Commande ou contrôle | Résultat |
|---|---|
| Maven, chacun des deux modules, `clean compile test-compile`, puis objectifs JAR et `dependency:build-classpath` | Succès pour les deux modules, Java 17. |
| Lecture du JAR SOAP `META-INF/persistence.xml` | `certPU`, H2 présent, MySQL absent. Empreintes source et cible identiques. |
| `mvn package`, phase de test Surefire | Échec de résolution des dépendances Surefire dans cet environnement. Le dépôt distant était inaccessible. |
| `java -cp <classes et dépendances> tn.formation.platform.service.ProgressRulesTest` | Succès des trois groupes d’assertions unitaires, exécutés directement. |
| `node scripts/test-certification-integration.cjs --test` | Succès final. CRUD REST, erreurs 400/404, total incorrect, doublon, leçon invalide, score sans tentative, quiz, émission et vérification de certificat. |
| Redémarrage progression et SOAP dans le test intégré | Succès de la relecture de la progression et du certificat sur les mêmes fichiers H2 temporaires. |
| WSDL et schéma XML dans le test intégré | HTTP 200, quatre opérations présentes, schéma récupéré et faute SOAP observée. |
| Démarrage Vite dans le test intégré | Page `/courses` et relais `/api/courses` répondent. |
| TypeScript `tsc --noEmit --incremental false` | Succès. |
| `npm test -- --maxWorkers=2` dans frontend | Vitest, 2 fichiers et 4 tests réussis. |
| `npm run build` dans frontend | Build Vite client et serveur réussi. |
| `node --check scripts/run-jpa-platform.cjs` | Succès. |

Le premier essai intégré a échoué sur l’URL du service quiz dans le lanceur. Un second a révélé un ordre de suppression incorrect dans le test. Ces points ont été corrigés avant le dernier essai réussi. Les builds Maven ont utilisé une copie temporaire du dépôt local. Cette copie a été retirée après validation.

## Limites et travail restant

- Compléter la répartition réelle du travail dans le rapport d’équipe. Les noms et contributions ne sont pas connus.
- Exécuter le cycle Maven Surefire sur une machine disposant des dépendances. Les assertions ont été exécutées directement ici.
- La collection Postman est exportable et enrichie, mais n’a pas été exécutée dans Postman ou Newman. Elle vise une instance isolée avec `DEMO_STUDENT_ID=example-user`. Ses dernières requêtes suppriment les ressources d’exemple.
- Le parcours HTTP et le relais frontend ont été testés automatiquement. Une démonstration complète par clics dans un navigateur reste à vérifier visuellement.
- Une tentative peut rester enregistrée si la synchronisation de progression échoue. Le service renvoie alors une erreur. La reprise automatique n’est pas implémentée.
- Le routage des API hors serveur Vite reste à configurer pour un éventuel déploiement de production. Aucun déploiement de production n’a été testé.

## Lancement pour la présentation

Sur ce poste, si nécessaire, sélectionner Java 17 et Maven dans la session PowerShell.

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot"
$env:Path = "$env:JAVA_HOME\bin;C:\Program Files\Apache\apache-maven-3.10.3\bin;$env:Path"
```

Depuis `Plateforme-Formation-etape2`, avec Java 17, Maven, Node.js et les dépendances frontend installées :

```powershell
.\scripts\start-platform.ps1
```

Le lancement normal utilise `.local-data/jpa`. Ne pas ajouter `-Seed` sur une base contenant des données réelles. Pour répéter le parcours avec des bases temporaires distinctes :

```powershell
node scripts/run-jpa-platform.cjs --demo
```

Les fichiers `target/classpath.txt` doivent exister avant le lancement de démonstration. Le script de démarrage les génère pour les deux modules. Ils peuvent aussi être générés dans chaque module avec `mvn compile org.apache.maven.plugins:maven-dependency-plugin:3.8.1:build-classpath -Dmdep.outputFile=target/classpath.txt`.

Le lanceur de démonstration affiche l’URL frontend quand les services sont prêts. Il utilise des ports libres et conserve les fichiers H2 temporaires. Ouvrir l’URL affichée. Le lancement normal utilise 8081 pour le frontend, 8085 pour la progression et 8086 pour SOAP, ainsi que 8091 à 8094 pour les autres services REST.

Présenter le catalogue, l’inscription, les leçons, le quiz, la progression puis la génération et la vérification du certificat. Arrêter uniquement le lanceur démarré pour la présentation avec Ctrl+C.

