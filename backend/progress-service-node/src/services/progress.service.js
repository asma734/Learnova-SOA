const CourseProgress = require('../models/courseProgress.model');
const HttpError = require('../utils/http-error');

function validateText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateTotalLessons(totalLessons) {
  return Number.isInteger(totalLessons) && totalLessons >= 1;
}

function validateCreate(studentId, courseId, totalLessons) {
  if (!validateText(studentId) || !validateText(courseId) || !validateTotalLessons(totalLessons)) {
    throw new HttpError(400, 'studentId, courseId et totalLessons (>0) sont obligatoires');
  }
}

async function create(studentId, courseId, totalLessons) {
  validateCreate(studentId, courseId, totalLessons);
  try {
    return await CourseProgress.create({ studentId: studentId.trim(), courseId: courseId.trim(), totalLessons });
  } catch (error) {
    if (error?.code === 11000) throw new HttpError(400, 'Progression déjà existante');
    if (error?.name === 'ValidationError') throw new HttpError(400, 'Données de progression invalides');
    throw error;
  }
}

async function get(studentId, courseId) {
  const progress = await CourseProgress.findOne({ studentId, courseId });
  if (!progress) throw new HttpError(404, 'Progression introuvable');
  return progress;
}

async function completeLesson(studentId, courseId, lessonNumber) {
  const progress = await get(studentId, courseId);
  if (!Number.isInteger(lessonNumber) || lessonNumber < 1 || lessonNumber > progress.totalLessons) {
    throw new HttpError(400, 'Numéro de leçon invalide');
  }

  return CourseProgress.findOneAndUpdate(
    { studentId, courseId },
    { $addToSet: { completedLessons: lessonNumber } },
    { new: true, runValidators: true }
  );
}

async function saveQuizScore(studentId, courseId, score) {
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    throw new HttpError(400, 'score entre 0 et 100');
  }
  await get(studentId, courseId);
  return CourseProgress.findOneAndUpdate(
    { studentId, courseId },
    { $max: { quizScore: score } },
    { new: true, runValidators: true }
  );
}

async function remove(studentId, courseId) {
  const deleted = await CourseProgress.findOneAndDelete({ studentId, courseId });
  if (!deleted) throw new HttpError(404, 'Progression introuvable');
}

module.exports = { create, get, completeLesson, saveQuizScore, remove };
