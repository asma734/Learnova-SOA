const express = require('express');
const request = require('supertest');
jest.mock('../src/services/certificate-soap.client', () => ({
  list: jest.fn(), generate: jest.fn(), verify: jest.fn()
}));
const soap = require('../src/services/certificate-soap.client');
const router = require('../src/routes/certificate.routes');
const errors = require('../src/middleware/error-handler');
const app = express();
app.use(express.json());
app.use('/api/certificates', router);
app.use(errors);
const sample = { id: '7', studentId: '1', courseId: '2', code: 'example', issuedAt: '2026-01-01T00:00:00Z' };

beforeEach(() => { jest.clearAllMocks(); });
test('lists and retrieves the configured demo student certificates', async () => {
  soap.list.mockResolvedValue([sample]);
  expect((await request(app).get('/api/certificates')).body).toEqual([sample]);
  expect(soap.list).toHaveBeenCalledWith(process.env.DEMO_STUDENT_ID || '1');
  expect((await request(app).get('/api/certificates/7')).body).toEqual(sample);
  expect((await request(app).get('/api/certificates/8')).status).toBe(404);
});
test('generates through SOAP and validates input', async () => {
  soap.generate.mockResolvedValue(sample);
  expect((await request(app).post('/api/certificates').send({ courseId: '2' })).status).toBe(201);
  expect(soap.generate).toHaveBeenCalledWith(process.env.DEMO_STUDENT_ID || '1', '2');
  expect((await request(app).post('/api/certificates').send({})).status).toBe(400);
});
test('verifies codes and propagates service errors', async () => {
  soap.verify.mockResolvedValue(true);
  expect((await request(app).get('/api/certificates/verify/example')).body).toEqual({ valid: true });
  soap.list.mockRejectedValue(Object.assign(new Error('Unavailable'), { status: 503 }));
  expect((await request(app).get('/api/certificates')).status).toBe(503);
});
