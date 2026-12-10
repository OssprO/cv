/**
 * Whole years from a YYYY-MM-DD birthdate to `today`, in local time.
 * The date is read by its parts: `new Date('1987-03-05')` is UTC midnight, which in Mexico is
 * still the 4th, so the age would change a day late.
 */
export function ageOn(birthdate: string, today: Date): number {
  const [year, month, day] = birthdate.split('-').map(Number);
  const hadBirthdayThisYear =
    today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  return today.getFullYear() - year - (hadBirthdayThisYear ? 0 : 1);
}
