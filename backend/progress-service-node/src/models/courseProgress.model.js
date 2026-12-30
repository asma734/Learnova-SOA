const mongoose = require('mongoose');

const courseProgressSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, trim: true },
    courseId: { type: String, required: true, trim: true },
    totalLessons: { type: Number, required: true, min: 1 },
    quizScore: { type: Number, default: null, min: 0, max: 100 },
    completedLessons: { type: [Number], default: [] },
  },
  { versionKey: false, timestamps: true }
);

courseProgressSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

module.exports = mongoose.model('CourseProgress', courseProgressSchema);
