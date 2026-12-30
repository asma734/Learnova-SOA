# QA visuelle finale de Learnova

## Périmètre et méthode

Chrome a été exécuté en mode headless avec Playwright sur une instance locale isolée. Les services Java et le frontend ont été lancés par le script du projet avec des bases H2 temporaires. Le parcours a créé un étudiant de test dans cet environnement. Aucune base existante ni aucun fichier .env n'a été modifié.

Les quatre tailles correspondent à des dimensions de fenêtre Chrome. Aucun appareil physique n'a été utilisé. Les pages ont été chargées et leurs statuts HTTP, erreurs JavaScript, messages console de niveau erreur et débordements horizontaux ont été enregistrés. Les captures montrent le premier écran de chaque page concernée.

## Pages et dimensions

Les dix routes suivantes ont été chargées à 1440 × 900, 1366 × 768, 768 × 1024 et 390 × 844.

| Page | Route |
| --- | --- |
| Accueil | / |
| Dashboard | /dashboard |
| Catalogue | /courses |
| Détail | /courses/1 |
| Création et sélection du profil | /register |
| Espace d’apprentissage | /my-learning |
| Leçon et liste des leçons | /learn/1/1 |
| Quiz | /quiz/1 |
| Progression | /progress |
| Certificats | /certificates |

Les 40 chargements ont renvoyé HTTP 200 avant et après correction. Les mesures ne constituent pas un clic exhaustif sur chaque lien de chaque page.

## Constats et corrections

- Les chemins d’illustrations du catalogue et de l’accueil ne correspondaient plus à des ressources disponibles. Des illustrations SVG locales ont été ajoutées et un composant de couverture fournit une image de repli lorsque nécessaire.
- Les polices distantes provoquaient des erreurs de chargement dans cet environnement. Le chargement distant a été retiré au profit des polices locales de repli.
- Le menu mobile donne accès à la sélection de profil. La liste des leçons peut être ouverte depuis la vue mobile.
- Les cartes du catalogue passent à deux colonnes sur les fenêtres intermédiaires. La largeur des sections de l’accueil mobile a été corrigée.
- La recherche d’une progression absente produisait des réponses 404 dans le parcours courant. Le frontend consulte la liste existante avant de créer une progression, et conserve le traitement des créations concurrentes.

Les sources existantes concernées ont été sauvegardées dans `.backups/avant-qa-visuelle-20261230` avant modification. Les changements concernent les composants et styles frontend ainsi que le lanceur de test isolé. Aucun contrat REST ou SOAP n’a été remplacé par une simulation frontend.

## Résultats navigateur

| Mesure | Avant | Après |
| --- | ---: | ---: |
| Chargements de pages | 40 | 40 |
| Réponses HTTP ≥ 400 enregistrées | 173 | 0 |
| Messages console de niveau erreur | 214 | 0 |
| Exceptions JavaScript non interceptées | 0 | 0 |
| Pages avec débordement horizontal mesuré | 1 | 0 |

Les compteurs regroupent les événements observés pendant les chargements et les interactions du script. Ils peuvent compter plusieurs événements pour une même ressource. Les réponses en erreur et la console ont été observées pendant l’utilisation locale. Aucun audit séparé de configuration CORS n’a été réalisé.

## Parcours étudiant

Le parcours automatisé après correction a créé un profil, sélectionné un profil existant, consulté le catalogue, inscrit l’étudiant, ouvert la formation, terminé les cinq leçons et soumis le quiz. Le score enregistré était de 100. La progression a été relue depuis le backend. Le certificat a été demandé, son code vérifié dans l’interface, puis sa présence contrôlée depuis le backend après rechargement.

Le menu mobile a également été ouvert et utilisé pour accéder à la sélection du profil.

## Vérifications frontend exécutées

Depuis le dossier `frontend` :

- `npx.cmd tsc --noEmit` — réussi.
- `npm.cmd test -- --maxWorkers=2` — 3 fichiers, 8 tests réussis.
- `npm.cmd run build` — réussi, avec un avis Vite concernant le plugin de résolution des chemins.

Depuis la racine du projet :

- `python scripts/qa-visuel.py --label apres` — 40 chargements et parcours étudiant dans Chrome.
- Le script lance `node scripts/run-jpa-platform.cjs --qa` sur des ports disponibles avec stockage temporaire.

## Captures et mesures

- [Catalogue avant, bureau](qa-screenshots/avant/1440-catalogue.png) et [après](qa-screenshots/apres/1440-catalogue.png).
- [Catalogue avant, mobile](qa-screenshots/avant/390-catalogue.png) et [après](qa-screenshots/apres/390-catalogue.png).
- [Accueil mobile après](qa-screenshots/apres/390-accueil.png).
- [Leçon mobile après](qa-screenshots/apres/390-lecon.png).
- [Mesures avant](qa-screenshots/avant/results.json) et [après](qa-screenshots/apres/results.json).

## Limites et points à vérifier en présentation

Les captures et mesures proviennent de Chrome en mode headless, avec mouvement réduit. Les autres navigateurs, appareils physiques et chaque lien secondaire n’ont pas été testés individuellement. Les résultats de persistance concernent uniquement l’instance isolée. La disponibilité des services et des données de l’instance habituelle reste à vérifier au lancement de la présentation.
