import { textColorOn } from './contrast';

describe('textColorOn', () => {
  it.each([
    ['#1b3d6c', '#ffffff'],
    ['#008080', '#ffffff'],
    ['#000', '#ffffff'],
    // White text would fall below 4.5:1 on these (colors from the CV).
    ['#178b76', '#000000'],
    ['#4b86b4', '#000000'],
    ['#b3cde0', '#000000'],
    ['#FFF', '#000000'],
  ])('writes on %s in %s', (background, text) => {
    expect(textColorOn(background)).toBe(text);
  });

  it.each([null, '', 'teal', '#12345', 'rgb(0, 0, 0)'])('keeps white text on %o', (background) => {
    expect(textColorOn(background)).toBe('#ffffff');
  });
});
