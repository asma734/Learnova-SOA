const express = require('express');
const soap = require('../services/certificate-soap.client');
const HttpError = require('../utils/http-error');

// The platform currently has one configured demo student.
const demoStudent = () => process.env.DEMO_STUDENT_ID || '1';
const router = express.Router();
const handle = fn => async (req, res, next) => {
  try { await fn(req, res); } catch (error) { next(error); }
};

router.get('/', handle(async (_req, res) => {
  res.json(await soap.list(demoStudent()));
}));
router.post('/', handle(async (req, res) => {
  const courseId = req.body?.courseId;
  if (typeof courseId !== 'string' || !courseId.trim()) throw new HttpError(400, 'courseId est obligatoire');
  res.status(201).json(await soap.generate(demoStudent(), courseId.trim()));
}));
router.get('/verify/:code', handle(async (req, res) => {
  res.json({ valid: await soap.verify(req.params.code) });
}));
router.get('/:id', handle(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) throw new HttpError(400, 'Identifiant invalide');
  const certificates = await soap.list(demoStudent());
  const certificate = certificates.find(item => String(item.id) === req.params.id);
  if (!certificate) throw new HttpError(404, 'Certificat introuvable');
  res.json(certificate);
}));

module.exports = router;
