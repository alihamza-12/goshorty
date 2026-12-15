import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { getPolicyClock, getPolicyWindow, policyDateTimeToInstant } from '../src/lib/policy/london-time';
const require = createRequire(import.meta.url);
const backend = require('../../cuvva-backend/utils/policyStatus.js');
const conversion = require('../../cuvva-backend/utils/policyDateTime.js');
const p = (date:string, start:string, endDate:string, end:string, status='Upcoming') => ({startDate:date,startTime:start,endDate,endTime:end,status});

test('matches Cuvva status boundaries and actual end-minute expiry in winter and summer', () => {
  for (const [policy, start, end] of [
    [p('2026-01-15','10:00','2026-01-15','11:00'), '2026-01-15T10:00:00Z','2026-01-15T11:01:00Z'],
    [p('2026-07-15','10:00','2026-07-15','11:00'), '2026-07-15T09:00:00Z','2026-07-15T10:01:00Z'],
  ] as const) {
    const startMs=Date.parse(start), expiryMs=Date.parse(end);
    assert.deepEqual(getPolicyWindow(policy),{startMs,expiryMs});
    for(const now of [startMs-1000,startMs,startMs+1000,expiryMs-1,expiryMs]) {
      assert.equal(getPolicyClock(policy,now).status,backend.computePolicyStatus(policy,new Date(now)));
    }
    assert.equal(getPolicyClock(policy,startMs-1000).remainingMs,1000);
    assert.equal(getPolicyClock(policy,expiryMs-1).remainingMs,1);
    assert.equal(getPolicyClock(policy,expiryMs).remainingMs,0);
  }
});

test('DST changes, overnight, invalid and cancelled values',()=>{
  assert.equal(policyDateTimeToInstant('2026-03-29','01:30'),null);
  assert.equal(policyDateTimeToInstant('2026-10-25','01:30')?.toISOString(), conversion.policyDateTimeToInstant('2026-10-25','01:30')?.toISOString());
  const overnight=p('2026-03-28','23:00','2026-03-29','03:00');
  assert.deepEqual(getPolicyWindow(overnight),{startMs:Date.parse('2026-03-28T23:00:00Z'),expiryMs:Date.parse('2026-03-29T02:01:00Z')});
  const legacy=p('2026-03-28','23:00','2026-03-28','03:00');
  assert.deepEqual(getPolicyWindow(legacy),{startMs:Date.parse('2026-03-28T23:00:00Z'),expiryMs:Date.parse('2026-03-29T02:01:00Z')});
  assert.equal(getPolicyClock({...overnight,status:'Cancelled'}).status,'Cancelled');
  assert.equal(getPolicyClock({...overnight,startTime:'01:99'}).status,null);
  assert.equal(getPolicyClock({...overnight,startDate:null}).status,null);
});
