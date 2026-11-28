import { createFileRoute } from '@tanstack/react-router';
import { DraftContent } from '@/components/DraftContent';
export const Route = createFileRoute('/_authenticated/approvals_/$key')({
  head: () => ({ meta: [{ title: 'Draft review — DueDay' }, { name: 'description', content: 'Review one reminder and record a named approval or rejection.' }, { property: 'og:title', content: 'Draft review — DueDay' }, { property: 'og:description', content: 'Review one reminder and record a named approval or rejection.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: DraftPage,
});
function DraftPage() { const { key } = Route.useParams(); const { user } = Route.useRouteContext(); return <DraftContent key={key} actionKey={key} userId={user.id} />; }
