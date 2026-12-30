const express = require('express');
const controller = require('../controllers/progress.controller');

const router = express.Router();

router.post('/', controller.create);
router.get('/:studentId/:courseId', controller.get);
router.put('/:studentId/:courseId/lessons/:lessonNumber', controller.completeLesson);
router.put('/:studentId/:courseId/quiz', controller.quiz);
router.delete('/:studentId/:courseId', controller.remove);

module.exports = router;
