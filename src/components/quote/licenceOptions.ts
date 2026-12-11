/** Labels follow the supplied EU/EEA screenshots, not an eligibility taxonomy. */
export const LICENCE_DURATIONS = [
  '0 to 5 Months',
  '6 to 11 Months',
  'Over 1 year',
  'Over 2 years',
  'Over 3 years',
  'Over 4 years',
  'Over 5 years',
  'Over 6 years',
  'Over 7 years',
  'Over 8 years',
] as const;

/** Exact entries visible across the three country-of-issue screenshots. */
export const ISSUE_COUNTRIES = [
  'Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Cyprus', 'Czech Republic',
  'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Gibraltar', 'Greece',
  'Guernsey', 'Hungary', 'Iceland', 'Ireland', 'Isle of Man', 'Italy', 'Jersey',
  'Latvia', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Malta', 'Netherlands',
  'Norway', 'Poland', 'Portugal', 'Romania', 'San Marino', 'Slovakia',
  'Slovenia', 'Spain', 'Sweden', 'Switzerland',
] as const;

export function isLicenceDuration(value: string): boolean {
  return (LICENCE_DURATIONS as readonly string[]).includes(value);
}
export function isIssueCountry(value: string): boolean {
  return (ISSUE_COUNTRIES as readonly string[]).includes(value);
}
