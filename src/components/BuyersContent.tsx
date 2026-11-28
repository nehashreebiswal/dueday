import { Link } from '@tanstack/react-router';
import { useDueday } from '@/lib/use-dueday';
import type { Buyer, Invoice, ExceptionItem } from '@/lib/dueday-model';
import { PageScaffold } from './PageScaffold';
import { DuedayReadState, EmptyState, Fact } from './DuedayReadState';
import { InvoiceList } from './InvoiceList';
import { ExceptionsList } from './AttentionContent';
import { Button } from './ui/button';
import { ArrowLeft, ArrowRight } from 'lucide-react';
export function BuyersContent() {
  const query = useDueday<{ items: Buyer[] }>('buyers');
  const data = query.data?.ok ? query.data : null;
  return <PageScaffold title="Buyers" money><DuedayReadState pending={query.isPending} error={query.error} hasData={!!data} note={query.refreshNote} retry={query.refetch}><div className="divide-y divide-border">{data?.items?.map(buyer => <Link key={buyer.buyer_id} to="/buyers/$id" params={{ id: buyer.buyer_id }} className="flex flex-wrap items-center gap-3 py-5"><div className="min-w-0 flex-1"><h2 className="font-semibold">{buyer.buyer_name}</h2><div className="mt-2 flex flex-wrap gap-2"><span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{buyer.segment_label}</span><span className="text-xs text-muted-foreground">{buyer.open_invoices} open invoices</span></div></div><span className="num font-semibold">{buyer.exposure_text}</span><ArrowRight className="size-4 text-primary" /></Link>)}</div>{!data?.items?.length && <EmptyState>No buyers to show.</EmptyState>}</DuedayReadState></PageScaffold>;
}
export function BuyerContent({ id }: { id: string }) {
  const query = useDueday<{ buyer: Buyer; facts?: Partial<Buyer>; invoices: Invoice[]; contacts: { date_text: string; stage: string; response: string; promise_text: string; action_taken: string }[]; exceptions: ExceptionItem[] }>('buyer', id);
  const data = query.data?.ok ? query.data : null;
  const facts = data?.facts ?? data?.buyer;
  return <PageScaffold title={data?.buyer?.buyer_name ?? 'Buyer profile'} money><Button asChild variant="link" className="px-0"><Link to="/buyers"><ArrowLeft />Buyers</Link></Button><DuedayReadState pending={query.isPending} error={query.error} hasData={!!data} note={query.refreshNote} retry={query.refetch}>{data && <><p className="text-xs text-muted-foreground">Illustrative CRM data (synthetic)</p><div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Fact label="Contact" value={facts?.contact_name} /><Fact label="Email" value={facts?.contact_email} /><Fact label="Tenure" value={facts?.tenure} /><Fact label="Payment terms" value={facts?.payment_terms_text} /><Fact label="Average delay" value={facts?.avg_delay_text} /><Fact label="Promises" value={facts?.promises_text} /><Fact label="Disputes" value={facts?.disputes} /><Fact label="Importance" value={facts?.importance_label} /></div><section><h2 className="text-lg font-semibold">Invoices</h2><InvoiceList items={data.invoices ?? []} /></section><section><h2 className="text-lg font-semibold">Contact timeline</h2><ol className="mt-4 space-y-4 border-l border-border pl-4">{data.contacts?.map((item, index) => <li key={index}><p className="text-xs text-muted-foreground">{item.date_text} · {item.stage}</p><p className="mt-1 text-sm">{item.response}</p><p className="mt-1 text-sm text-muted-foreground">{item.promise_text}</p><p className="mt-1 text-sm text-muted-foreground">{item.action_taken}</p></li>)}</ol>{!data.contacts?.length && <EmptyState>No contacts recorded.</EmptyState>}</section><section><h2 className="text-lg font-semibold">Exceptions</h2><ExceptionsList items={data.exceptions ?? []} /></section></>}</DuedayReadState></PageScaffold>;
}
