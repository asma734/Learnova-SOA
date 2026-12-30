# Rapport de réparation et de lancement Learnova

## Instance ouverte

Le dossier utilisé est `Plateforme-Formation-etape2`. L’accueil est ouvert dans Microsoft Edge à [http://127.0.0.1:8081/](http://127.0.0.1:8081/). La navigation vers le catalogue puis [Certificates](http://127.0.0.1:8081/certificates) a été observée dans Edge.

Le lanceur de cette instance est resté actif. Les services déjà présents sur 8085 et 8086 ont été conservés. Le premier ne répondait pas aux routes attendues et le second exposait déjà un WSDL. Les nouveaux services de progression et de certificats utilisent donc d’autres ports pour rester reliés entre eux.

| Service | Adresse de cette session | Résultat |
| --- | --- | --- |
| React / Vite | http://127.0.0.1:8081/ | 200 |
| Profils REST | http://127.0.0.1:8091/api/users | 200 |
| Cours REST | http://127.0.0.1:8092/api/courses | 200 |
| Inscriptions REST | http://127.0.0.1:8093/api/enrollments | 200 |
| Quiz REST | http://127.0.0.1:8094/api/quizzes | 200 |
| Progression REST | http://127.0.0.1:52109/api/progress | 200 |
| Façade certificats REST | http://127.0.0.1:52109/api/certificates | 200 |
| SOAP Java / WSDL | http://127.0.0.1:52111/certificates?wsdl | 200 |

Les ports de remplacement peuvent changer au prochain lancement. Le lanceur affiche leurs adresses.

## Architecture et stockage

Le frontend React appelle les ressources REST Java via le relais Vite. La façade des certificats appelle le service SOAP Java. Les services de progression et de quiz communiquent avec les autres services REST pour valider le parcours.

Le lancement actuel utilise Java, JPA/Hibernate et H2. Les fichiers persistants sont dans `.local-data/jpa` et comprennent `users.mv.db`, `courses.mv.db`, `enrollments.mv.db`, `quizzes.mv.db`, `progress.mv.db` et `certificates.mv.db`. Ils ont été créés pour cette instance. Les anciennes sources Node/Mongo sont conservées, mais elles ne sont pas utilisées par ce lanceur. Aucune persistance MongoDB n’a été vérifiée dans ce parcours.

Le profil QA et ses résultats ont été créés dans ces bases locales et sont conservés. Aucune donnée préexistante n’a été supprimée. Les essais destructifs du test d’intégration ont porté sur des bases H2 temporaires séparées.

## Problèmes et corrections

- Des processus occupaient les ports 8085 et 8086. Le lanceur accepte désormais `--available-ports` pour utiliser un port libre lorsqu’un port habituel répond déjà. Il affiche les adresses choisies.
- Le premier test d’intégration a échoué à la vérification du certificat après un redémarrage forcé du service de test. Le lanceur demande maintenant des écritures H2 synchrones avec `WRITE_DELAY=0`. Le test complet a ensuite réussi.
- La route `/login` présentait une connexion indisponible. Elle ouvre maintenant la sélection d’un profil étudiant existant, à partir de sa référence et du service REST. Une connexion personnelle par mot de passe n’est pas implémentée.
- La page de récupération indique désormais explicitement son indisponibilité pour ces profils.
- La page Certificates a été ouverte depuis un lien visible dans Edge. Sa liste et son formulaire de vérification ont répondu dans le parcours testé.

## Fichiers modifiés

- `scripts/run-jpa-platform.cjs` — ports disponibles, durabilité H2 et affichage des adresses.
- `frontend/src/routes/login.tsx` et `frontend/src/routes/register.tsx` — sélection du profil existant.
- `frontend/src/routes/forgot-password.tsx` — indication de disponibilité de la récupération.
- `scripts/qa-parcours-local.py` — parcours navigateur sur l’instance active.
- `docs/rapport-reparation-lancement.md` — présent rapport.

Les sources modifiées préexistantes ont été sauvegardées sous `.backups/avant-reparation-lancement`. Un cache Maven local a été copié dans `tmp/maven-repository` pour compiler et exécuter les tests dans cet environnement. Les classpaths compilés le référencent.

## Résultats exécutés

- Maven platform-rest — compilation réussie, 3 tests réussis.
- Maven certificate-soap-service — compilation réussie, aucun test unitaire présent.
- Intégration `node scripts/test-certification-integration.cjs --test` — premier essai en échec après redémarrage, nouvel essai réussi après correction. CRUD REST, progression, quiz, WSDL, faute SOAP, émission et vérification du certificat ainsi que persistance après redémarrage ont été contrôlés sur H2 temporaire.
- `npx.cmd tsc --noEmit` — réussi.
- `npm.cmd test -- --maxWorkers=2` — 8 tests Vitest réussis.
- `npm.cmd run build` — réussi.
- `python scripts/qa-parcours-local.py` — profil créé et sélectionné, inscription, 5 leçons, quiz à 100, progression relue, certificat délivré et vérifié puis retrouvé après rechargement. Aucune erreur console, JavaScript ou HTTP enregistrée pendant ce parcours Chrome.
- Sélection via `/login` dans Chrome — réussie, HTTP 200, zéro erreur console ou exception enregistrée.

## Relancer

Depuis `Plateforme-Formation-etape2`, avec Java 17, Maven et Node disponibles et les modules compilés, utiliser :

```powershell
node scripts/run-jpa-platform.cjs --seed --available-ports
```

Ouvrir l’adresse affichée après `READY`. Le catalogue de démonstration est initialisé si ses entrées sont absentes. Éviter un second lancement tant que cette instance tourne. Ctrl+C dans le terminal du lanceur arrête les processus qu’il a créés.

## Limites

La sélection par référence restaure un profil de démonstration. Une authentification personnelle et la récupération de mot de passe ne sont pas disponibles dans cette version. Les services préexistants sur 8085 et 8086 n’ont pas été modifiés. Le parcours complet a été automatisé dans Chrome et la navigation principale observée dans Edge. Les outils de développement Edge n’ont pas fait l’objet d’un contrôle séparé.
