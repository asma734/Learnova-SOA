const PASS_SCORE = 70;

function percent(done, total) {
  return total <= 0 ? 0 : Math.floor((done * 100) / total);
}

function completed(done, total) {
  return total > 0 && done === total;
}

function passed(score) {
  return score !== null && score !== undefined && score >= PASS_SCORE;
}

module.exports = { PASS_SCORE, percent, completed, passed };
