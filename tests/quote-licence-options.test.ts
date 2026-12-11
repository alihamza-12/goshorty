import assert from 'node:assert/strict';
import test from 'node:test';
import { ISSUE_COUNTRIES, LICENCE_DURATIONS, isIssueCountry, isLicenceDuration } from '../src/components/quote/licenceOptions';

test('duration labels match the shared NI and EU/EEA screenshot', () => {
  assert.deepEqual(LICENCE_DURATIONS, ['0 to 5 Months', '6 to 11 Months', 'Over 1 year', 'Over 2 years', 'Over 3 years', 'Over 4 years', 'Over 5 years', 'Over 6 years', 'Over 7 years', 'Over 8 years']);
  assert.ok(LICENCE_DURATIONS.every(isLicenceDuration));
  assert.equal(isLicenceDuration('5 years or more'), false);
});
test('country options match every visible screenshot entry and reject arbitrary previous text', () => {
  assert.deepEqual(ISSUE_COUNTRIES, ['Austria','Belgium','Bulgaria','Croatia','Cyprus','Czech Republic','Denmark','Estonia','Finland','France','Germany','Gibraltar','Greece','Guernsey','Hungary','Iceland','Ireland','Isle of Man','Italy','Jersey','Latvia','Liechtenstein','Lithuania','Luxembourg','Malta','Netherlands','Norway','Poland','Portugal','Romania','San Marino','Slovakia','Slovenia','Spain','Sweden','Switzerland']);
  assert.ok(ISSUE_COUNTRIES.every(isIssueCountry));
  assert.equal(new Set(ISSUE_COUNTRIES).size, ISSUE_COUNTRIES.length);
  assert.equal(isIssueCountry(''), false);
  assert.equal(isIssueCountry('Not a country'), false);
});
