import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { UserPlus, Save } from 'lucide-react';
import { manageDuedayUsers } from '@/lib/dueday-users.functions';
import { authorisedNames, userFields, type ManagedUser } from '@/lib/dueday-users-schema';
import { useDueday } from '@/lib/use-dueday';
import { accessQuery } from '@/lib/shell-data';
import { PageScaffold } from './PageScaffold';
import { DuedayReadState } from './DuedayReadState';
import { ApiError } from './ApiError';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
export function UsersContent({ userId }: { userId: string }) {
  const access = useQuery(accessQuery(userId));
  const owner = access.data?.role === 'owner';
  const run = useServerFn(manageDuedayUsers);
  const client = useQueryClient();
  const summary = useDueday('summary');
  const names = authorisedNames(summary.data?.meta?.['authorised_users']);
  const users = useQuery({ queryKey: ['dueday-users'], enabled: owner, retry: false, queryFn: async () => { const reply = await run({ data: { op: 'list' } }); if (!reply.ok) throw new Error(reply.message); return reply.users ?? []; } });
  const [inviting, setInviting] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'owner' | 'accounts'>('accounts');
  const [approve, setApprove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function invite(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage('');
    const checked = userFields.safeParse({ full_name: name, role, can_approve: approve });
    if (!checked.success) { setError('Enter a full name and choose a role.'); return; }
    setBusy(true);
    try {
      const reply = await run({ data: { op: 'invite', ...checked.data, email, redirect: `${window.location.origin}/auth` } });
      if (!reply.ok) setError(reply.message);
      else { setMessage('Invitation sent.'); setInviting(false); setName(''); setEmail(''); await client.invalidateQueries({ queryKey: ['dueday-users'] }); }
    } catch { setError('The invitation could not be sent. Please try again.'); }
    setBusy(false);
  }
  if (!owner) return <PageScaffold title="Users"><p className="text-sm text-muted-foreground">{access.isPending ? 'Checking access…' : 'Only the owner can manage users.'}</p></PageScaffold>;
  return <PageScaffold title="Users"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Invited users only</p><Button onClick={() => setInviting(!inviting)}><UserPlus />Invite user</Button></div>{names.length > 0 && <p className="break-words text-xs text-muted-foreground">n8n authorised approvers: {names.join(' · ')}</p>}{error && <ApiError message={error} />}{message && <p role="status" className="text-sm text-success-foreground">{message}</p>}{inviting && <form onSubmit={invite} className="space-y-4 border-y border-border py-5"><label className="block space-y-2 text-sm"><span>Full name</span><Input required maxLength={100} value={name} onChange={event => setName(event.target.value)} /><span className="block text-xs text-muted-foreground">Must match the approver name in n8n exactly, e.g. Ramesh Kulkarni or Priya</span></label><label className="block space-y-2 text-sm"><span>Email</span><Input type="email" required maxLength={255} value={email} onChange={event => setEmail(event.target.value)} /></label><RoleSelect value={role} onChange={setRole} /><label className="flex items-center gap-3 text-sm"><Switch checked={approve} onCheckedChange={setApprove} />Can approve</label><Button type="submit" disabled={busy}>{busy ? 'Sending invitation…' : 'Send invitation'}</Button></form>}<DuedayReadState pending={users.isPending} error={users.error} hasData={!!users.data} retry={users.refetch}><div className="divide-y divide-border">{users.data?.map(user => <UserRow key={user.id} user={user} self={user.id === userId} names={names} onSaved={() => client.invalidateQueries({ queryKey: ['dueday-users'] })} />)}</div></DuedayReadState></PageScaffold>;
}
function RoleSelect({ value, onChange, disabled = false }: { value: 'owner' | 'accounts'; onChange: (value: 'owner' | 'accounts') => void; disabled?: boolean }) {
  return <Select value={value} onValueChange={value => { if (value === 'owner' || value === 'accounts') onChange(value); }} disabled={disabled}><SelectTrigger aria-label="Role" className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="owner">Owner</SelectItem><SelectItem value="accounts">Accounts</SelectItem></SelectContent></Select>;
}
function UserRow({ user, self, names, onSaved }: { user: ManagedUser; self: boolean; names: string[]; onSaved: () => unknown }) {
  const run = useServerFn(manageDuedayUsers);
  const [name, setName] = useState(user.full_name);
  const [role, setRole] = useState<'owner' | 'accounts'>(user.role ?? 'accounts');
  const [approve, setApprove] = useState(user.can_approve);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  async function save() {
    setBusy(true); setError(''); setSaved(false);
    try { const reply = await run({ data: { op: 'update', id: user.id, full_name: name, role, can_approve: approve } }); if (!reply.ok) setError(reply.message); else { setSaved(true); await onSaved(); } } catch { setError('The changes could not be saved. Please try again.'); }
    setBusy(false);
  }
  return <article className="space-y-3 py-5"><p className="break-all text-sm text-muted-foreground">{user.email}{self ? ' · You' : ''}</p><label className="block space-y-2"><span className="text-xs text-muted-foreground">Full name</span><Input aria-label={`Full name for ${user.email}`} value={name} onChange={event => setName(event.target.value)} disabled={self || busy} maxLength={100} /><span className="block text-xs text-muted-foreground">Must match the approver name in n8n exactly, e.g. Ramesh Kulkarni or Priya</span></label>{names.length > 0 && !names.includes(name) && <p className="rounded-lg bg-amber p-3 text-xs text-amber-foreground">n8n will refuse this person's approvals until their exact name is added to Settings.authorised_users.</p>}<div className="flex flex-wrap items-center gap-3"><RoleSelect value={role} onChange={setRole} disabled={self || busy} /><label className="flex items-center gap-2 text-sm"><Switch aria-label={`Can approve for ${user.email}`} checked={approve} onCheckedChange={setApprove} disabled={self || busy} />Can approve</label>{!self && <Button variant="outline" onClick={save} disabled={busy || !name.trim()}><Save />{busy ? 'Saving…' : 'Save'}</Button>}</div>{self && <p className="text-xs text-muted-foreground">You cannot change your own role or approval access.</p>}{error && <ApiError message={error} />}{saved && <p className="text-xs text-success-foreground">Saved.</p>}</article>;
}
