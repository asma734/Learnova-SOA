# Contrat REST de progression

Base `http://127.0.0.1:8085/api/progress`.

| Méthode | Chemin | Corps |
|---|---|---|
| GET | `/` | Aucun |
| GET | `/{studentId}/{courseId}` | Aucun |
| POST | `/` | `{"studentId":"1","courseId":"1","totalLessons":5}` |
| PUT | `/{studentId}/{courseId}/lessons/{number}` | Aucun |
| PUT | `/{studentId}/{courseId}/quiz` | `{"score":80}` |
| DELETE | `/{studentId}/{courseId}` | Aucun |

La réponse contient `studentId`, `courseId`, `percentage`, `quizScore`, `completed`, `quizPassed` et `completedLessons`. Le seuil est 70. La création exige un étudiant, un cours et une inscription existants. Les erreurs sont des objets JSON contenant `error`.
