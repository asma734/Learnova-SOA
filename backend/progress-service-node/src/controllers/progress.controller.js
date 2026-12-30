const progressService = require('../services/progress.service');
const rules = require('../utils/rules');

function toView(progress) {
  const completedLessons = [...progress.completedLessons].sort((a, b) => a - b);
  const done = completedLessons.length;
  return {
    studentId: progress.studentId,
    courseId: progress.courseId,
    percentage: rules.percent(done, progress.totalLessons),
    quizScore: progress.quizScore,
    completed: rules.completed(done, progress.totalLessons),
    quizPassed: rules.passed(progress.quizScore),
    completedLessons,
  };
}

async function create(req, res, next) {
  try {
    if (!req.body) return next(new (require('../utils/http-error'))(400, 'Corps JSON obligatoire'));
    const progress = await progressService.create(req.body.studentId, req.body.courseId, req.body.totalLessons);
    return res.status(201).json(toView(progress));
  } catch (error) {
    return next(error);
  }
}

async function get(req, res, next) {
  try { return res.json(toView(await progressService.get(req.params.studentId, req.params.courseId))); }
  catch (error) { return next(error); }
}

async function completeLesson(req, res, next) {
  try {
    const progress = await progressService.completeLesson(req.params.studentId, req.params.courseId, Number(req.params.lessonNumber));
    return res.json(toView(progress));
  } catch (error) { return next(error); }
}

async function quiz(req, res, next) {
  try {
    const progress = await progressService.saveQuizScore(req.params.studentId, req.params.courseId, req.body?.score);
    return res.json(toView(progress));
  } catch (error) { return next(error); }
}

async function remove(req, res, next) {
  try {
    await progressService.remove(req.params.studentId, req.params.courseId);
    return res.json({ deleted: true });
  } catch (error) { return next(error); }
}

module.exports = { create, get, completeLesson, quiz, remove, toView };
