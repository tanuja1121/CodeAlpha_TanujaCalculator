const assert = require('node:assert/strict');
const { evaluate, numberText } = require('../calculator.js');

const calculations = [
  ['12+8', '20'],
  ['12-8', '4'],
  ['7*6', '42'],
  ['81/9', '9'],
  ['2+3*4', '14'],
  ['18/3*2', '12'],
  ['10-3-2', '5'],
  ['-5*4', '-20'],
  ['5*-2', '-10'],
  ['5--2', '7'],
  ['0.1+0.2', '0.3'],
  ['.5+1.25', '1.75'],
  ['10%','0.1'],
  ['200*10%','20'],
  ['1e+10/2','5000000000'],
  ['-0','0']
];
for (const [expression, expected] of calculations) {
  assert.equal(numberText(evaluate(expression)), expected, expression);
}
for (const expression of ['8/0','0/0','1+','x+1','alert(1)','1.2.3','1e999','10%%','2^(3)']) {
  assert.throws(() => evaluate(expression), Error, expression);
}
console.log('25 arithmetic and invalid-input tests passed.');
