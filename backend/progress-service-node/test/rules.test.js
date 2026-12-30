const { PASS_SCORE, percent, completed, passed } = require('../src/utils/rules');

describe('progress rules', () => {
  test('uses the official 70 percent quiz threshold', () => {
    expect(PASS_SCORE).toBe(70);
    expect(passed(69)).toBe(false);
    expect(passed(70)).toBe(true);
  });

  test('calculates integer lesson percentage', () => {
    expect(percent(2, 3)).toBe(66);
    expect(percent(0, 5)).toBe(0);
    expect(percent(5, 5)).toBe(100);
  });

  test('marks a course complete only when all lessons are done', () => {
    expect(completed(4, 5)).toBe(false);
    expect(completed(5, 5)).toBe(true);
    expect(completed(0, 0)).toBe(false);
  });
});
