import { z } from 'zod';
export const userFields = z.object({ full_name: z.string().trim().min(1).max(100), role: z.enum(['owner', 'accounts']), can_approve: z.boolean() });
export const userOperation = z.discriminatedUnion('op', [
  z.object({ op: z.literal('list') }),
  userFields.extend({ op: z.literal('invite'), email: z.string().trim().email().max(255), redirect: z.string().url() }),
  userFields.extend({ op: z.literal('update'), id: z.string().uuid() }),
]);
export type ManagedUser = { id: string; full_name: string; email: string | null; role: 'owner' | 'accounts' | null; can_approve: boolean };
export function isSelfRoleEdit(callerId: string, targetId: string) { return callerId === targetId; }
export function authorisedNames(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : typeof value === 'string' ? value.split('|').filter(Boolean) : [];
}