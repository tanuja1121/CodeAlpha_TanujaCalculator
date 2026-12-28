// Arithmetic engine. The parser only accepts numbers and calculator operators.
// It evaluates multiplication and division before addition and subtraction.
(function (root) {
  'use strict';

  function evaluate(expression) {
    const input = String(expression).replace(/\s+/g, '');
    let position = 0;

    function peek() {
      return input[position];
    }

    function take() {
      return input[position++];
    }

    function number() {
      const match = input.slice(position).match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);
      if (!match) throw new Error('Enter a number');
      position += match[0].length;
      let value = Number(match[0]);
      if (peek() === '%') {
        take();
        value /= 100;
      }
      if (!Number.isFinite(value)) throw new Error('Number is too large');
      return value;
    }

    function unary() {
      if (peek() === '+') {
        take();
        return unary();
      }
      if (peek() === '-') {
        take();
        return -unary();
      }
      return number();
    }

    function product() {
      let value = unary();
      while (peek() === '*' || peek() === '/') {
        const operator = take();
        const right = unary();
        if (operator === '/' && right === 0) throw new Error('Cannot divide by zero');
        value = operator === '*' ? value * right : value / right;
      }
      return value;
    }

    function sum() {
      let value = product();
      while (peek() === '+' || peek() === '-') {
        const operator = take();
        const right = product();
        value = operator === '+' ? value + right : value - right;
      }
      return value;
    }

    if (!input || input.length > 150) throw new Error('Enter a valid calculation');
    const value = sum();
    if (position !== input.length) throw new Error('Invalid calculation');
    if (!Number.isFinite(value)) throw new Error('Number is too large');
    return value;
  }

  // Rounds display values to 12 significant digits to avoid common floating-point
  // artifacts such as 0.1 + 0.2 displaying as 0.30000000000000004.
  function numberText(value) {
    if (!Number.isFinite(value)) throw new Error('Number is too large');
    if (value === 0 || Object.is(value, -0)) return '0';
    const rounded = Number(value.toPrecision(12));
    return String(Number.isFinite(rounded) ? rounded : value);
  }

  function pretty(expression) {
    return String(expression)
      .replace(/e([+-])/gi, 'E$1')
      .replace(/\*/g, ' × ')
      .replace(/\//g, ' ÷ ')
      .replace(/\+/g, ' + ')
      .replace(/-/g, ' − ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const api = { evaluate, numberText, pretty };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CalculatorMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
