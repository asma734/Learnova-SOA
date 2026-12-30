const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongo;
let app;
const CourseProgress = require('../src/models/courseProgress.model');

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri();
  process.env.CORS_ORIGIN = 'http://localhost:8081';
  app = require('../src/app');
  await mongoose.connect(process.env.MONGO_URI);
});

afterEach(async () => {
  await CourseProgress.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('progress REST API', () => {
  test('creates and retrieves a progression with the stable JSON contract', async () => {
    const created = await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 5 });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ studentId: '1', courseId: '1', percentage: 0, quizScore: null, completed: false, quizPassed: false, completedLessons: [] });

    const retrieved = await request(app).get('/api/progress/1/1');
    expect(retrieved.status).toBe(200);
    expect(retrieved.body).toEqual(created.body);
  });

  test('rejects duplicate progressions with HTTP 400', async () => {
    await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 5 });
    const duplicate = await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 5 });
    expect(duplicate.status).toBe(400);
    expect(duplicate.body).toEqual({ error: 'Progression déjà existante' });
  });

  test('uses $addToSet semantics and updates the percentage', async () => {
    await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 4 });
    await request(app).put('/api/progress/1/1/lessons/1');
    const repeated = await request(app).put('/api/progress/1/1/lessons/1');
    expect(repeated.status).toBe(200);
    expect(repeated.body.completedLessons).toEqual([1]);
    expect(repeated.body.percentage).toBe(25);
  });

  test('rejects lesson numbers outside the course range', async () => {
    await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 2 });
    const result = await request(app).put('/api/progress/1/1/lessons/3');
    expect(result.status).toBe(400);
    expect(result.body).toEqual({ error: 'Numéro de leçon invalide' });
  });

  test('rejects invalid creation and quiz payloads', async () => {
    const invalidProgress = await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 0 });
    expect(invalidProgress.status).toBe(400);
    expect(invalidProgress.body).toEqual({ error: 'studentId, courseId et totalLessons (>0) sont obligatoires' });

    await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 2 });
    const invalidQuiz = await request(app).put('/api/progress/1/1/quiz').send({ score: 101 });
    expect(invalidQuiz.status).toBe(400);
    expect(invalidQuiz.body).toEqual({ error: 'score entre 0 et 100' });
  });

  test('returns 404 when updating or deleting a missing progression', async () => {
    const lesson = await request(app).put('/api/progress/missing/course/lessons/1');
    expect(lesson.status).toBe(404);
    expect(lesson.body).toEqual({ error: 'Progression introuvable' });

    const deleted = await request(app).delete('/api/progress/missing/course');
    expect(deleted.status).toBe(404);
    expect(deleted.body).toEqual({ error: 'Progression introuvable' });
  });

  test('keeps the best quiz score and applies the 70 percent threshold', async () => {
    await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 1 });
    const first = await request(app).put('/api/progress/1/1/quiz').send({ score: 80 });
    expect(first.body).toMatchObject({ quizScore: 80, quizPassed: true });
    const lower = await request(app).put('/api/progress/1/1/quiz').send({ score: 60 });
    expect(lower.body).toMatchObject({ quizScore: 80, quizPassed: true });
  });

  test('returns the expected 404 error and deletes a progression', async () => {
    const missing = await request(app).get('/api/progress/unknown/course');
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ error: 'Progression introuvable' });

    await request(app).post('/api/progress').send({ studentId: '1', courseId: '1', totalLessons: 1 });
    const deleted = await request(app).delete('/api/progress/1/1');
    expect(deleted.status).toBe(200);
    expect(deleted.body).toEqual({ deleted: true });
  });

  test('allows the configured frontend origin', async () => {
    const response = await request(app).options('/api/progress').set('Origin', 'http://localhost:8081');
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:8081');
  });
});
