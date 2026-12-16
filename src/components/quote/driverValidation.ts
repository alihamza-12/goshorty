/** Client-side format checks only: these do not verify a licence or insurer eligibility. */
export function formatDateOfBirth(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 8);
  return d.slice(0, 2) + (d.length > 2 ? '/' + d.slice(2, 4) : '') + (d.length > 4 ? '/' + d.slice(4) : '');
}
export function validDateOfBirth(value: string, now?: Date): boolean {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!m) return false;
  const day = Number(m[1]), month = Number(m[2]), year = Number(m[3]);
  const d = new Date(year, month - 1, day);
  return year >= 1900 && d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day && d <= (now ?? new Date());
}
export function validGbLicence(parts: string[]): boolean {
  if (parts.length !== 3 || !/^[A-Z9]{5}$/.test(parts[0]) || !/^\d{6}$/.test(parts[1]) || !/^[A-Z9]{2}[A-Z0-9]{3}$/.test(parts[2])) return false;
  const month = Number(parts[1].slice(1, 3));
  const day = Number(parts[1].slice(3, 5));
  const realMonth = month >= 51 && month <= 62 ? month - 50 : month;
  // Leap years are possible: use a leap year to check possible day/month combinations.
  return realMonth >= 1 && realMonth <= 12 && day >= 1 && day <= new Date(2000, realMonth, 0).getDate();
}
export function validNiLicence(value: string): boolean { return /^\d{8}$/.test(value); }

/** The quote form checks only the displayed 5 / 6 / 5 lengths, not authenticity or character patterns. */
export function validUkLicenceLength(parts:string[]):boolean {
  const lengths=[5,6,5];
  return Array.isArray(parts) && parts.length===3 && parts.every((part,i)=>typeof part==='string' && part.length===lengths[i]);
}
