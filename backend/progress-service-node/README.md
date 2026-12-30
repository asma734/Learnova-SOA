# Learnova Progress Service (Node.js)

REST replacement for the Java progress service. The legacy Java service remains in
`../progress-service` until migration validation is complete.

## Configuration

Copy `.env.example` to `.env` and configure:

```text
PORT=8085
MONGO_URI=mongodb://127.0.0.1:27017/learnova_progress
MONGO_SERVER_SELECTION_TIMEOUT_MS=5000
CORS_ORIGIN=http://localhost:8081
```

## Run

```powershell
npm install
npm start
```

REST base URL:

```text
http://localhost:8085/api/progress
```

## Test

```powershell
npm test
```

The API keeps the existing endpoints and JSON response fields. The official quiz
passing threshold in this replacement service is 70%.
