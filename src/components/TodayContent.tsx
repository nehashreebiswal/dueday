import { useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Play, CheckSquare } from 'lucide-react';
import { useDueday } from '@/lib/use-dueday';
import { callDuedayApi } from '@/lib/dueday-api';
import { GROUP_ORDER, type SummaryData } from '@/lib/dueday-model';
import { accessQuery } from '@/lib/shell-data';
import { PageScaffold } from './PageScaffold';
import { DuedayReadState, Fact } from './DuedayReadState';
import { Button } from './ui/button';
import { ApiError } from './ApiError';
import { StatusChip } from './StatusChip';
import { useDemoMode } from '@/lib/use-demo-mode';
export function TodayContent({ userId }: { userId: string }) {
  const query = useDueday<SummaryData>('summary');
  const demo = useDemoMode();
  const access = useQuery(accessQuery(userId));
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState('');
  const runLock = useRef(false);
  async function run() {
    if (runLock.current) return;
    runLock.current = true;
    setRunning(true); setError(''); setStarted(false);
    const reply = await callDuedayApi('run_now');
    setRunning(false);
    runLock.current = false;
    if (!reply.ok) { setError(reply.message); return; }
    setStarted(true);
  }
  const data = query.data?.ok ? query.data : null;
  return <PageScaffold title={`Good morning${access.data?.name ? `, ${access.data.name.split(' ')[0]}` : ''}`} money><DuedayReadState pending={query.isPending} error={query.error} hasData={!!data} note={query.refreshNote} retry={query.refetch}>{data && <><div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Fact label="Outstanding" value={<><p className="text-3xl">{data.snapshot?.total_outstanding_text}</p><p className="mt-2 text-sm font-normal text-muted-foreground">{data.invoices_read} open invoices</p></>} /><Fact label="Overdue" peach value={<><p className="text-3xl">{data.snapshot?.total_overdue_text}</p><p className="mt-2 text-sm font-normal">{data.snapshot?.overdue_share_text} of what you are owed</p></>} /></div><Link to="/dashboards" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">See dashboards<ArrowRight className="size-4" /></Link><section className="border-y border-border py-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="flex items-center gap-2 text-lg font-semibold"><CheckSquare className="size-5 text-primary" />Waiting for your approval</h2><p className="num mt-2 text-muted-foreground">{data.waiting_count === 0 ? (demo ? 'All demo reminders have been reviewed. Nothing was sent.' : 'Nothing waiting. DueDay will draft the next reminders on the morning run.') : `${data.waiting_count} reminders · ${data.waiting_amount_text}`}</p></div>{data.waiting_count > 0 && <Button asChild><Link to="/approvals">Review now<ArrowRight /></Link></Button>}</div></section><section className="py-3"><h2 className="text-lg font-semibold">How DueDay worked this morning</h2><ol className="mt-5 grid gap-3 lg:grid-cols-7">{data.pipeline?.map(step => <li key={step.stage} className={`flex gap-3 border-l-2 p-2 lg:block lg:border-l-0 lg:border-t-2 ${step.stage === 5 && data.waiting_count > 0 ? 'border-primary bg-accent' : 'border-border'}`}><span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">{step.stage}</span><div className="lg:mt-3"><p className="text-xs font-medium">{step.label}</p><p className="num mt-1 text-sm font-semibold">{step.value}</p></div></li>)}</ol><p className="mt-3 text-xs text-muted-foreground">Test inbox only</p></section><section><h2 className="text-lg font-semibold">Where the money is</h2><div className="mt-3 divide-y divide-border">{GROUP_ORDER.map(group => { const item = data.groups?.[group]; return item ? <Link key={group} to="/invoices" search={{ group }} className="flex flex-wrap items-center gap-3 py-4"><StatusChip status={group} /><span className="text-sm text-muted-foreground">{item.count} invoices</span><span className="num ml-auto font-semibold">{item.amount_text}</span><ArrowRight className="size-4 text-muted-foreground" /></Link> : null; })}</div></section></>}</DuedayReadState><div className="space-y-3 border-t border-border pt-5">{error && <ApiError message={error} />}<Button variant="outline" onClick={run} disabled={running || started}><Play />{running ? 'Starting…' : "Run today's check now"}</Button>{started && <p role="status" className="text-sm text-success-foreground">{demo ? 'This is a demo. No check was run and no emails were sent.' : 'Started. Results take about a minute. Press Refresh then.'}</p>}</div></PageScaffold>;
}
