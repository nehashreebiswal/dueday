import { describe, expect, it } from 'vitest';
import { canDecide, filterInvoices, validRejection, type Invoice } from '@/lib/dueday-model';
import { authorisedNames, isSelfRoleEdit, userOperation } from '@/lib/dueday-users-schema';
describe('DueDay decision rules', () => {
  it('accounts without can_approve cannot decide', () => { expect(canDecide('accounts', false, true)).toBe(false); });
  it('accounts with can_approve can decide an eligible draft', () => { expect(canDecide('accounts', true, true)).toBe(true); });
  it('owners can decide an eligible draft', () => { expect(canDecide('owner', false, true)).toBe(true); });
  it('a decided or blocked draft cannot be decided again', () => { expect(canDecide('owner', true, false)).toBe(false); });
  it('rejection requires at least five characters', () => { expect(validRejection('abcd')).toBe(false); expect(validRejection('Later')).toBe(true); });
  it('whitespace does not satisfy the rejection minimum', () => { expect(validRejection('   a   ')).toBe(false); });
});
describe('Owner user management', () => {
  it('identifies and blocks self role edits', () => { expect(isSelfRoleEdit('owner-id', 'owner-id')).toBe(true); expect(isSelfRoleEdit('owner-id', 'accounts-id')).toBe(false); });
  it('preserves exact approver names from Settings', () => { expect(authorisedNames('Ramesh Kulkarni|Priya')).toEqual(['Ramesh Kulkarni', 'Priya']); });
  it('accepts only owner and accounts roles', () => { expect(userOperation.safeParse({ op: 'invite', full_name: 'Priya', email: 'priya@example.test', role: 'admin', can_approve: true, redirect: 'https://app.example.test/auth' }).success).toBe(false); });
});
describe('Invoice display filters', () => {
  const rows = [{ invoice_id: 'BPIS-2026-112', buyer_name: 'Bharat', group: 'drafted', outstanding_text: '₹11,67,042' }, { invoice_id: 'APC-2026-101', buyer_name: 'Amit', group: 'your_call', outstanding_text: '₹1,00,000' }] as Invoice[];
  it('preselects the requested group without recalculating figures', () => { expect(filterInvoices(rows, 'drafted', '')).toEqual([rows[0]]); });
  it('searches buyer or invoice number without changing order or amounts', () => { expect(filterInvoices(rows, '', 'apc-2026')).toEqual([rows[1]]); });
});