'use strict';

const math = CalculatorMath;
const $ = selector => document.querySelector(selector);
const expressionDisplay = $('#expression');
const resultDisplay = $('#result');
const statusDisplay = $('#displayStatus');
const operators = '+-*/';
const maxLength = 120;

const storage = {
  get(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value === null ? fallback : value;
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
};

let expression = '';
let lastEquation = '';
let completed = false;
let message = '';
let previewValue = 0;
let previewValid = true;
let memory = Number(storage.get('tanuja-calc-memory', 0));
if (!Number.isFinite(memory)) memory = 0;
const savedHistory = storage.get('tanuja-calc-history', []);
let history = Array.isArray(savedHistory)
  ? savedHistory.filter(item => item && typeof item.expression === 'string' &&
      typeof item.result === 'string' && Number.isFinite(Number(item.result))).slice(0, 50)
  : [];
let toastTimeout;

function isOperator(character) {
  return typeof character === 'string' && character.length === 1 && operators.includes(character);
}

function trailingOperand() {
  const match = expression.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?$/i);
  if (!match) return null;
  let start = match.index;
  if (start > 0 && expression[start - 1] === '-' &&
      (start === 1 || isOperator(expression[start - 2]))) start--;
  return { start, value: expression.slice(start) };
}

function pending() {
  return isOperator(expression.at(-1));
}

function startNew() {
  expression = '';
  lastEquation = '';
  completed = false;
  message = '';
}

function prepareContinuation() {
  if (completed) {
    completed = false;
    lastEquation = '';
  }
  message = '';
}

function appendDigit(digit) {
  if (completed) startNew();
  if (expression.endsWith('%') || expression.length >= maxLength) return;
  message = '';
  const operand = trailingOperand();
  if (operand && (operand.value === '0' || operand.value === '-0')) {
    if (digit !== '0') expression = expression.slice(0, -1) + digit;
    return;
  }
  expression += digit;
}

function decimal() {
  if (completed) startNew();
  if (expression.endsWith('%') || expression.length >= maxLength) return;
  message = '';
  const operand = trailingOperand();
  if (operand && (operand.value.includes('.') || /e/i.test(operand.value))) return;
  expression += (!expression || pending()) ? '0.' : '.';
}

function chooseOperator(operator) {
  prepareContinuation();
  if (!expression) {
    if (operator === '-') expression = '-';
    else expression = '0' + operator;
    return;
  }
  if (expression === '-') return;
  if (pending()) {
    const last = expression.at(-1);
    const beforeLast = expression.at(-2);
    // A minus after an operator begins a negative operand (5 × −2).
    if (operator === '-' && !(last === '-' && isOperator(beforeLast))) expression += '-';
    else {
      const base = expression.replace(/[+*/-]+$/, '');
      expression = (base || '0') + operator;
    }
    return;
  }
  if (expression.length < maxLength) expression += operator;
}

function toggleSign() {
  prepareContinuation();
  const operand = trailingOperand();
  if (!operand) {
    if (expression === '-' || (expression.endsWith('-') && isOperator(expression.at(-2)))) expression = expression.slice(0, -1);
    else if (!expression || pending()) expression += '-';
    return;
  }
  const value = operand.value.startsWith('-') ? operand.value.slice(1) : '-' + operand.value;
  expression = expression.slice(0, operand.start) + value;
}

function percent() {
  prepareContinuation();
  if (trailingOperand() && !expression.endsWith('%') && expression.length < maxLength) expression += '%';
}

function backspace() {
  prepareContinuation();
  expression = expression.slice(0, -1);
}

function calculate() {
  if (!expression) return;
  if (completed) return;
  try {
    const value = math.evaluate(expression);
    const result = math.numberText(value);
    history.unshift({expression, result});
    history = history.slice(0, 50);
    storage.set('tanuja-calc-history', history);
    lastEquation = expression;
    expression = result;
    completed = true;
    message = '';
    renderHistory();
  } catch (error) {
    message = error.message;
  }
}

function evaluatePreview() {
  if (!expression || expression === '-') return { valid: true, value: 0, status: expression ? 'Enter a number' : 'Ready' };
  try {
    const value = math.evaluate(expression);
    return { valid: true, value, status: completed ? 'Result' : 'Live result' };
  } catch (error) {
    // A pending operator is not an arithmetic error. Keep displaying the latest
    // complete portion while the user types the next operand.
    if (pending()) {
      const prefix = expression.replace(/[+*/-]+$/, '');
      try { return {valid: true, value: prefix ? math.evaluate(prefix) : 0, status: 'Enter a number'}; }
      catch {}
    }
    return { valid: false, value: 0, status: error.message };
  }
}

function changeMemory(action) {
  if (action === 'mc') {
    memory = 0;
    announce('Memory cleared');
  } else if (action === 'mr') {
    prepareContinuation();
    const value = math.numberText(memory);
    const operand = trailingOperand();
    if (operand) expression = expression.slice(0, operand.start) + value;
    else if (!expression || expression === '-') expression = value;
    else if (pending()) {
      if (expression.endsWith('-') && isOperator(expression.at(-2))) expression = expression.slice(0, -1);
      expression += value;
    }
    announce('Memory recalled');
  } else {
    if (!previewValid) return;
    const value = memory + (action === 'mplus' ? previewValue : -previewValue);
    if (!Number.isFinite(value)) { announce('Memory value is too large'); return; }
    memory = Number(math.numberText(value));
    announce(action === 'mplus' ? 'Added to memory' : 'Subtracted from memory');
  }
  storage.set('tanuja-calc-memory', memory);
}

function render() {
  const preview = evaluatePreview();
  previewValid = preview.valid;
  previewValue = preview.value;
  expressionDisplay.textContent = completed
    ? math.pretty(lastEquation) + ' ='
    : math.pretty(expression || '0');
  let text = preview.valid ? math.numberText(preview.value) : 'Error';
  resultDisplay.textContent = text;
  resultDisplay.classList.toggle('small', text.length > 11);
  resultDisplay.classList.toggle('error', !preview.valid);
  statusDisplay.textContent = message || preview.status;
  $('#memoryStatus').textContent = memory !== 0 ? 'M: ' + math.numberText(memory) : '';
  $('#copyResult').disabled = !preview.valid;
  expressionDisplay.scrollLeft = expressionDisplay.scrollWidth;
  resultDisplay.scrollLeft = resultDisplay.scrollWidth;
  document.querySelectorAll('.key.operator').forEach(button => {
    button.classList.toggle('active', !completed && pending() && expression.at(-1) === button.dataset.value);
  });
}

function renderHistory() {
  const list = $('#historyList');
  list.replaceChildren();
  $('#historyEmpty').hidden = history.length > 0;
  $('#clearHistory').disabled = history.length === 0;
  history.forEach(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'history-entry';
    button.title = 'Reuse result: ' + item.result;
    const equation = document.createElement('span');
    equation.className = 'history-expression';
    equation.textContent = math.pretty(item.expression) + ' =';
    const result = document.createElement('span');
    result.className = 'history-result';
    result.textContent = item.result;
    button.append(equation, result);
    button.addEventListener('click', () => {
      expression = item.result;
      lastEquation = item.expression;
      completed = true;
      message = '';
      render();
      announce('Result recalled');
    });
    list.append(button);
  });
}

function announce(text) {
  clearTimeout(toastTimeout);
  const toast = $('#toast');
  toast.textContent = text;
  toast.classList.add('show');
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 1800);
}

function perform(action, value) {
  switch (action) {
    case 'digit': appendDigit(value); break;
    case 'operator': chooseOperator(value); break;
    case 'decimal': decimal(); break;
    case 'clear': startNew(); break;
    case 'backspace': backspace(); break;
    case 'sign': toggleSign(); break;
    case 'percent': percent(); break;
    case 'equals': calculate(); break;
    case 'mc': case 'mr': case 'mplus': case 'mminus': changeMemory(action); break;
  }
  render();
}

document.querySelectorAll('button[data-action]').forEach(button => {
  button.addEventListener('click', () => perform(button.dataset.action, button.dataset.value));
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  let action, value;
  const key = event.key;
  if (/^\d$/.test(key)) { action = 'digit'; value = key; }
  else if (operators.includes(key) && key.length === 1) { action = 'operator'; value = key; }
  else if (key === 'x' || key === 'X') { action = 'operator'; value = '*'; }
  else if (key === '.') action = 'decimal';
  else if (key === '%') action = 'percent';
  else if (key === '=' || key === 'Enter') action = 'equals';
  else if (key === 'Backspace') action = 'backspace';
  else if (key === 'Escape' || key === 'Delete') action = 'clear';
  if (!action) return;
  event.preventDefault();
  perform(action, value);
  const button = [...document.querySelectorAll('.key')].find(b =>
    b.dataset.action === action && (value === undefined || b.dataset.value === value));
  if (button) {
    button.classList.add('pressed');
    setTimeout(() => button.classList.remove('pressed'), 110);
  }
});

$('#clearHistory').addEventListener('click', () => {
  history = [];
  storage.set('tanuja-calc-history', history);
  renderHistory();
  announce('History cleared');
});

$('#copyResult').addEventListener('click', async () => {
  if (!previewValid) return;
  const text = math.numberText(previewValue);
  try {
    if (!navigator.clipboard) throw new Error('Use fallback');
    await navigator.clipboard.writeText(text);
    announce('Result copied');
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;left:-1000px;top:0';
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    field.remove();
    announce(copied ? 'Result copied' : 'Copy is unavailable in this browser');
  }
});

function setTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('#themeButton span').textContent = dark ? '☀' : '☾';
  $('#themeButton').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  $('meta[name="theme-color"]').content = dark ? '#11141e' : '#f4f6fa';
}
setTheme(storage.get('tanuja-calc-theme', 'light'));
$('#themeButton').addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(theme);
  storage.set('tanuja-calc-theme', theme);
});

// Progressive Web App: installation is offered when supported by the browser.
let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  $('#installButton').hidden = false;
});
$('#installButton').addEventListener('click', async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null;
  $('#installButton').hidden = true;
});
window.addEventListener('appinstalled', () => {
  $('#installButton').hidden = true;
  announce('TANUJA Calc installed');
});
if ('serviceWorker' in navigator && ['http:', 'https:'].includes(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

renderHistory();
render();
