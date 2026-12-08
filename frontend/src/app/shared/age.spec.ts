import { ageOn } from './age';

describe('ageOn', () => {
  it('counts a year more from the birthday on, not before', () => {
    expect(ageOn('1987-03-05', new Date(2027, 2, 4, 23, 59))).toBe(39);
    expect(ageOn('1987-03-05', new Date(2027, 2, 5, 0, 0))).toBe(40);
    expect(ageOn('1987-03-05', new Date(2027, 2, 6))).toBe(40);
  });

  it('handles the months around the birthday', () => {
    expect(ageOn('1987-03-05', new Date(2027, 1, 28))).toBe(39);
    expect(ageOn('1987-03-05', new Date(2027, 3, 1))).toBe(40);
    expect(ageOn('1987-03-05', new Date(2026, 11, 31))).toBe(39);
  });
});
