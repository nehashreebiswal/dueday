import { useState } from 'react';
import { useDueday } from '@/lib/use-dueday';
import { filterInvoices, GROUP_ORDER, type Invoice } from '@/lib/dueday-model';
import { PageScaffold } from './PageScaffold';
import { DuedayReadState, EmptyState } from './DuedayReadState';
import { InvoiceList } from './InvoiceList';
import { StatusChip } from './StatusChip';
import { Button } from './ui/button';
import { Input } from './ui/input';
export function InvoicesContent({ group, onGroup }: { group: string; onGroup: (value: string) => void }) {
  const query = useDueday<{ items: Invoice[] }>('invoices');
  const [search, setSearch] = useState('');
  const items = query.data?.ok ? query.data.items ?? [] : [];
  const filtered = filterInvoices(items, group, search);
  return <PageScaffold title="Invoices" money><DuedayReadState pending={query.isPending} error={query.error} hasData={!!query.data} note={query.refreshNote} retry={query.refetch}><Input aria-label="Search buyer or invoice number" placeholder="Search buyer or invoice number" value={search} onChange={event => setSearch(event.target.value)} /><div className="flex flex-wrap gap-2"><Button size="sm" variant={!group ? 'default' : 'outline'} onClick={() => onGroup('')}>All · {items.length}</Button>{[...GROUP_ORDER, 'paid'].map(value => { const count = items.filter(item => item.group === value).length; return count || group === value ? <Button key={value} size="sm" variant={group === value ? 'default' : 'outline'} onClick={() => onGroup(value)} className="h-auto whitespace-normal py-1.5"><StatusChip status={value} /><span>{count}</span></Button> : null; })}</div>{filtered.length ? <InvoiceList items={filtered} /> : <EmptyState>No invoices match this view.</EmptyState>}</DuedayReadState></PageScaffold>;
}
