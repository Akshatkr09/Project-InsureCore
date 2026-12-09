import {describe,it,expect} from 'vitest';
const validDecision=(requested:number,coverage:number,deductible:number,approved:number)=>approved>0&&approved<=requested&&approved<=coverage&&approved>=deductible;
const eligible=(start:Date,end:Date,incident:Date)=>incident>=start&&incident<=end;
describe('InsureCore domain boundaries',()=>{
 it('accepts inclusive policy effective dates',()=>{const start=new Date('2026-01-01T00:00:00Z'),end=new Date('2026-12-31T00:00:00Z');expect(eligible(start,end,start)).toBe(true);expect(eligible(start,end,end)).toBe(true)});
 it('rejects incident outside policy dates',()=>{expect(eligible(new Date('2026-01-01'),new Date('2026-12-31'),new Date('2025-12-31'))).toBe(false)});
 it('does not approve an amount above request or coverage',()=>{expect(validDecision(1000,900,100,950)).toBe(false);expect(validDecision(1000,2000,100,1001)).toBe(false)});
 it('rejects settlement without approval amount',()=>{expect(validDecision(1000,2000,100,0)).toBe(false)});
 it('accepts valid claim amount boundary',()=>{expect(validDecision(1000,1000,100,1000)).toBe(true)});
});
