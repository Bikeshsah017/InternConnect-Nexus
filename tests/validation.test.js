const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateRegistration } = require('../utils/validators');
const { applicant } = require('./fixture');
test('accepts and trims fictional input, with optional fields omitted', () => {
  const { values, errors } = validateRegistration({
    ...applicant,
    fullName: '  Alex Morgan  ',
  });
  assert.deepEqual(errors, {});
  assert.equal(values.fullName, 'Alex Morgan');
});
for (const [key, value] of [
  ['fullName', 'x'],
  ['college', '  '],
  ['email', 'no-at'],
  ['phone', '12abc'],
  ['skills', []],
  ['skills', ['Unknown']],
  ['skills', ['CSS', 'CSS']],
  ['domain', 'Unknown'],
  ['hours', '0'],
  ['hours', '41'],
  ['hours', '2.2'],
  ['experience', 'Other'],
  ['duration', 'One day'],
  ['mode', 'Unknown'],
  ['year', '0'],
  ['course', 'Invalid'],
  ['motivation', 'short'],
  ['motivation', 'x'.repeat(501)],
  ['terms', ''],
  ['terms', 'no'],
  ['portfolio', 'file:///example'],
  ['github', 'invalid'],
  ['college', ['Two', 'Values']],
  ['focus', { nested: true }],
])
  test(
    'rejects invalid ' + key + ' (' + String(value).slice(0, 12) + ')',
    () => {
      assert.ok(
        validateRegistration({ ...applicant, [key]: value }).errors[key],
      );
    },
  );
test('handles empty or malformed bodies and unexpected fields', () => {
  for (const body of [undefined, null, {}, [], 'value'])
    assert.ok(validateRegistration(body).errors.fullName);
  assert.ok(validateRegistration({ ...applicant, extra: 'value' }).errors.form);
});
test('accepts boundary values, international phone and web URLs', () => {
  for (const [hours, length] of [
    ['1', 20],
    ['40', 500],
  ]) {
    const { errors } = validateRegistration({
      ...applicant,
      hours,
      motivation: 'x'.repeat(length),
      phone: '+1 (202) 555-0142',
      github: 'https://github.com/example',
      portfolio: 'http://example.com',
    });
    assert.deepEqual(errors, {});
  }
});
