/* Расчёт матрицы судьбы (базовые точки по методу Н. Ладини).
   Денежный блок и совместимость — упрощённые формулы прототипа. */
(function (root) {
  function digitSum(n) {
    return String(Math.abs(n)).split('').reduce((s, c) => s + Number(c), 0);
  }

  function reduce22(n) {
    while (n > 22) n = digitSum(n);
    return n;
  }

  function calcMatrix(day, month, year) {
    const A = reduce22(day);
    const B = month;
    const C = reduce22(digitSum(year));
    const D = reduce22(A + B + C);
    const E = reduce22(A + B + C + D);
    const F = reduce22(A + B);
    const G = reduce22(B + C);
    const H = reduce22(C + D);
    const I = reduce22(D + A);
    return { A, B, C, D, E, F, G, H, I, money: H, moneyBlock: reduce22(H + E) };
  }

  function dayEnergy(E, date) {
    return reduce22(
      E + reduce22(date.getDate()) + (date.getMonth() + 1) + reduce22(digitSum(date.getFullYear()))
    );
  }

  function compatibility(m1, m2) {
    const pair = reduce22(m1.E + m2.E);
    const score = 60 + ((m1.E * 7 + m2.E * 7 + Math.abs(m1.A - m2.A) * 3) % 39);
    return { score, pair };
  }

  function parseDate(str) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || '');
    if (!match) return null;
    const year = +match[1], month = +match[2], day = +match[3];
    const d = new Date(year, month - 1, day);
    if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
    if (year < 1920 || d > new Date()) return null;
    return { day, month, year };
  }

  const api = { reduce22, calcMatrix, dayEnergy, compatibility, parseDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Matrix = api;
})(this);
