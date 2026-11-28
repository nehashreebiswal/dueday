import { createFileRoute } from '@tanstack/react-router';
import { BuyerContent } from '@/components/BuyersContent';
export const Route = createFileRoute('/_authenticated/buyers_/$id')({
  head: () => ({ meta: [{ title: 'Buyer profile — DueDay' }, { name: 'description', content: 'Buyer facts, invoice exposure and the contact history.' }, { property: 'og:title', content: 'Buyer profile — DueDay' }, { property: 'og:description', content: 'Buyer facts, invoice exposure and the contact history.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: BuyerPage,
});
function BuyerPage() { const { id } = Route.useParams(); return <BuyerContent id={id} />; }
