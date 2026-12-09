import {describe,it,expect} from 'vitest';
import {canTransitionClaim,isIncidentCovered,isValidSettlementAmount} from '../apps/api/src/lib/rules';
describe('claim domain rules',()=>{
 it('checks effective dates inclusively',()=>{const s=new Date('2026-03-01Z'),e=new Date('2027-03-01Z');expect(isIncidentCovered(s,e,s)).toBe(true);expect(isIncidentCovered(s,e,e)).toBe(true);expect(isIncidentCovered(s,e,new Date('2026-02-28Z'))).toBe(false)});
 it('blocks invalid approved amounts',()=>{expect(isValidSettlementAmount(1000,2000,100,500)).toBe(true);expect(isValidSettlementAmount(1000,2000,100,99)).toBe(false);expect(isValidSettlementAmount(1000,900,100,950)).toBe(false);expect(isValidSettlementAmount(1000,2000,100,1001)).toBe(false)});
 it('allows only intended claim transitions',()=>{expect(canTransitionClaim('APPROVED','SETTLED')).toBe(true);expect(canTransitionClaim('SETTLED','APPROVED')).toBe(false);expect(canTransitionClaim('REJECTED','APPEALED')).toBe(true);expect(canTransitionClaim('SUBMITTED','SETTLED')).toBe(false)});
});
