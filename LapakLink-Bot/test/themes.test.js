const assert = require('node:assert/strict');
const test = require('node:test');
const { THEMES, createThemeKeyboard, parseThemeCallback } = require('../src/themes');

test('exposes seven unique theme choices with callback buttons', () => {
  const keyboard = createThemeKeyboard();
  const buttons = keyboard.inline_keyboard.flat();

  assert.equal(THEMES.length, 7);
  assert.equal(new Set(THEMES.map((theme) => theme.key)).size, 7);
  assert.equal(buttons.length, 7);
  assert.deepEqual(
    buttons.map((button) => button.callback_data),
    THEMES.map((theme) => `theme:${theme.key}`)
  );
});

test('only accepts callback data for a defined theme', () => {
  assert.equal(parseThemeCallback('theme:kuliner-hangat'), 'kuliner-hangat');
  assert.equal(parseThemeCallback('theme:unknown'), null);
  assert.equal(parseThemeCallback('type_product'), null);
});
