import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useBlocker } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X, ArrowLeft } from 'lucide-react';
import { duedayQuery, useDueday } from '@/lib/use-dueday';
import { callDuedayApi, requestDueday } from '@/lib/dueday-api';
import { reconcileDecision, uncertainDecision } from '@/lib/dueday-decision';
import { wait, UNCONFIRMED_DECISION_LOCK_MS } from '@/lib/dueday-queue';
import type { ApiReply } from '@/lib/dueday-contract';
import { canDecide, draftErrors, validRejection, type DraftData, type QueueItem } from '@/lib/dueday-model';
import { accessQuery } from '@/lib/shell-data';
import { useDemoMode } from '@/lib/use-demo-mode';
import { PageScaffold } from './PageScaffold';
import { DuedayReadState, Fact } from './DuedayReadState';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { StatusChip } from './StatusChip';
import { ApiError } from './ApiError';
import { EmailPreview } from './EmailPreview';
export function DraftContent({ actionKey, userId }: { actionKey: string; userId: string }) {
  const query = useDueday<DraftData>('draft', actionKey);
  const access = useQuery(accessQuery(userId));
  const client = useQueryClient();
  const demo = useDemoMode();
  const navigate = useNavigate();
  const [mode, setMode] = useState('after');
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [sendingMessage, setSendingMessage] = useState('');
  const decisionLock = useRef(false);
  useBlocker({ shouldBlockFn: () => decisionLock.current, enableBeforeUnload: pending });
  useEffect(() => {
    if (!pending) return;
    const blockLink = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a')) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    document.addEventListener('click', blockLink, true);
    return () => document.removeEventListener('click', blockLink, true);
  }, [pending]);
  const [outcome, setOutcome] = useState<{ decision: string; time: string; next: string | null } | null>(null);
  const data = query.data?.ok ? query.data : null;
  const draft = data?.draft;
  const allowed = !!draft && !!access.data && canDecide(access.data.role, access.data.can_approve, draft.can_decide);
  async function complete(decision: 'APPROVE' | 'REJECT') {
    const time = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(new Date()) + ' IST';
    if (demo) {
      for (const view of ['summary', 'approvals', 'activity'] as const) {
        const options = duedayQuery(view);
        await client.invalidateQueries({ queryKey: options.queryKey, exact: true, refetchType: 'none' });
        await client.fetchQuery(options);
      }
    }
    const approvals = client.getQueryData<{ ok: boolean; waiting: QueueItem[] }>(['dueday', 'read', 'approvals', null]);
    setOutcome({ decision, time, next: approvals?.waiting?.find(item => item.action_key !== actionKey)?.action_key ?? null });
    decisionLock.current = false; setPending(false);
    if (!demo) await Promise.all(['summary', 'approvals'].map(view => client.invalidateQueries({ queryKey: ['dueday', 'read', view], refetchType: 'none' })));
    await client.invalidateQueries({ queryKey: ['dueday', 'read', 'draft', actionKey], exact: true });
  }
  async function decide(decision: 'APPROVE' | 'REJECT') {
    if (!draft || !allowed || decisionLock.current) return;
    if (decision === 'REJECT' && !validRejection(note)) { setError('Please give a reason of at least 5 characters.'); return; }
    decisionLock.current = true;
    setPending(true); setError(''); setWarning('');
    setSendingMessage(demo ? "Updating this demo…" : "Sending to n8n… this can take up to a minute. Please don't close this page.");
    const reply = await callDuedayApi('decide', { action_key: draft.action_key, decision, ...(decision === 'REJECT' ? { note: note.trim() } : {}) });
    if (reply.ok) { await complete(decision); return; }
    if (!uncertainDecision(reply)) { setError(reply.message); decisionLock.current = false; setPending(false); return; }
    setSendingMessage('Checking what happened…');
    const result = await reconcileDecision(async () => {
      const check = await requestDueday('read', { view: 'draft', id: actionKey }, { retryRead: false });
      if (check.reply.ok) client.setQueryData(['dueday', 'read', 'draft', actionKey], check.reply);
      return check.reply as ApiReply<{ draft?: { status?: string } }>;
    });
    if (result === 'APPROVE' || result === 'REJECT') { await complete(result); return; }
    if (result === 'waiting') {
      setWarning('Nothing was sent. Google Sheets was busy. Wait a minute, then press the button again.');
    } else {
      setSendingMessage('');
      setWarning("We couldn't confirm. Do not press again yet. Open Approvals in a minute to see the status.");
      await wait(UNCONFIRMED_DECISION_LOCK_MS);
    }
    decisionLock.current = false; setPending(false);
  }
  if (outcome) return <PageScaffold title={outcome.decision === 'APPROVE' ? (demo ? 'Approved in demo. Nothing was sent.' : 'Approved and sent to the test inbox') : 'Rejected. Nothing was sent.'} money><div className="flex min-h-[55vh] flex-col items-center justify-center gap-5 text-center"><span className={`flex size-20 items-center justify-center rounded-full ${outcome.decision === 'APPROVE' ? 'bg-success text-success-foreground' : 'bg-muted text-muted-foreground'}`}>{outcome.decision === 'APPROVE' ? <Check className="size-10" /> : <X className="size-10" />}</span><p className="text-sm">{outcome.decision === 'APPROVE' ? `Approved by ${access.data?.name} · ${outcome.time}` : note}</p><p className="text-xs text-muted-foreground">{demo ? 'Demo only · no emails sent' : outcome.decision === 'APPROVE' ? 'n8n stage 6: Approved → send to buyer · Test inbox only' : 'n8n stage 7: Rejected'}</p><Button onClick={() => { if (outcome.next) { setOutcome(null); setNote(''); setRejecting(false); navigate({ to: '/approvals/$key', params: { key: outcome.next } }); } else navigate({ to: '/today' }); }}>Next reminder</Button><Button variant="link" asChild><Link to="/approvals">Back to Approvals</Link></Button></div></PageScaffold>;
  return <PageScaffold title={draft?.buyer_name ?? 'Draft review'} money><Button variant="link" asChild className="px-0"><Link to="/approvals" aria-disabled={pending} tabIndex={pending ? -1 : 0}><ArrowLeft />Approvals</Link></Button><DuedayReadState pending={query.isPending} error={query.error} hasData={!!data} note={query.refreshNote} retry={query.refetch}>{data && draft && <><p className="text-sm text-muted-foreground">{draft.contact_name} · {draft.segment_label}</p><div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Fact label="Invoice" value={data.facts?.invoice_id} /><Fact label="Amount" value={data.facts?.amount_text} /><Fact label="Due date" value={data.facts?.due_date_text} /><Fact label="Status" value={data.facts?.overdue_text} peach /></div><section className="border-y border-border py-5"><h2 className="font-semibold">Why this reminder</h2><p className="mt-2 text-xs text-muted-foreground">Rule-based decision</p><p className="mt-3 text-sm font-medium">{draft.moment_label} · {draft.style_label}</p><p className="mt-2 text-sm text-muted-foreground">{draft.rationale}</p></section><div><p className="text-xs text-muted-foreground">Subject</p><h2 className="mt-1 font-semibold">{draft.subject}</h2></div><h2 className="hidden text-lg font-semibold lg:block">Same invoice. Two very different reminders.</h2><Tabs value={mode} onValueChange={setMode} className="lg:hidden"><TabsList><TabsTrigger value="before">Before</TabsTrigger><TabsTrigger value="after">After</TabsTrigger></TabsList></Tabs><div className="grid gap-5 lg:grid-cols-2"><section className={`${mode === 'before' ? '' : 'hidden'} lg:block`}><h3 className="mb-3 text-sm font-semibold text-muted-foreground">Before</h3><div className="whitespace-pre-wrap rounded-lg bg-muted p-5 text-sm leading-7 text-muted-foreground">{data.before_text ?? draft.before_text}</div><ul className="mt-4 space-y-2 text-xs text-destructive">{['No payment link', 'No due date or overdue status', 'No easy way to respond'].map(text => <li key={text} className="flex gap-2"><X className="size-4 shrink-0" />{text}</li>)}</ul><p className="mt-3 text-xs text-muted-foreground">A typical generic reminder, for comparison. Never sent.</p></section><section className={`${mode === 'after' ? '' : 'hidden'} min-w-0 lg:block`}><span className="mb-3 inline-block rounded-full bg-info px-3 py-1 text-xs font-semibold text-info-foreground">After</span>{(data.preview_html ?? draft.preview_html) ? <EmailPreview html={data.preview_html ?? draft.preview_html ?? ''} /> : <ApiError message="The reminder preview is unavailable. Please refresh before deciding." />}<p className="mt-3 break-words text-xs text-muted-foreground">{demo ? 'Demo preview only. Nothing will be sent.' : <>This is exactly what will be sent · to {data.sends_to ?? draft.sends_to} (test inbox) · Test inbox only</>}</p></section></div>{draftErrors(draft.draft_errors).map((message, index) => <ApiError key={index} message={message} />)}{!allowed && <div className="space-y-3 border-t border-border pt-4">{access.data?.role === 'accounts' && !access.data.can_approve && <p className="text-sm text-muted-foreground">Only approvers can send reminders to buyers.</p>}{!draft.can_decide && <><StatusChip status={draft.status} label={draft.status_label} /><p className="text-sm text-muted-foreground">{draft.approver} · {draft.approved_at_text}</p></>}</div>}{error && <ApiError message={error} />}{warning && <div role="status" className="rounded-lg bg-amber p-4 text-sm text-amber-foreground">{warning}</div>}{pending && sendingMessage && <p role="status" className="text-sm text-muted-foreground">{sendingMessage}</p>}{allowed && <>{rejecting && <section className="space-y-3 border-t border-border pt-4"><label htmlFor="rejection-note" className="text-sm font-semibold">Reason for rejecting</label><Textarea id="rejection-note" value={note} onChange={event => setNote(event.target.value)} disabled={pending} minLength={5} maxLength={2000} placeholder="e.g. Spoke to Amit, he is paying on Friday" /><div className="flex gap-2"><Button variant="destructive" onClick={() => decide('REJECT')} disabled={pending || !validRejection(note)}>Reject reminder</Button><Button variant="ghost" onClick={() => setRejecting(false)} disabled={pending}>Cancel</Button></div></section>}<div className="sticky bottom-16 z-20 flex flex-wrap justify-end gap-3 border-t border-border bg-card p-4 md:bottom-0"><span className="mr-auto self-center text-xs text-muted-foreground">Test inbox only</span><Button variant="outline" disabled={pending} onClick={() => setRejecting(true)}>Reject</Button><Button disabled={pending || !(data.preview_html ?? draft.preview_html)} onClick={() => decide('APPROVE')}>{pending ? (demo ? 'Updating…' : 'Sending…') : demo ? 'Approve in demo' : 'Approve and send'}</Button></div></>}</>}</DuedayReadState></PageScaffold>;
}
