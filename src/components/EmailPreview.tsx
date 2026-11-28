import { useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
export function EmailPreview({ html, title = 'Reminder preview' }: { html: string; title?: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(640);
  // An inert, sanitized copy measures layout; the actual email remains unmodified and sandboxed.
  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    const measure = document.createElement('div');
    measure.className = 'email-measure';
    measure.innerHTML = DOMPurify.sanitize(html, { FORBID_TAGS: ['script', 'style', 'link', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'video', 'audio'], FORBID_ATTR: ['src', 'srcset', 'href'] });
    measure.inert = true;
    document.body.appendChild(measure);
    const update = () => { measure.style.width = `${frame.clientWidth}px`; setHeight(Math.max(640, measure.scrollHeight + 48)); };
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    update();
    return () => { observer.disconnect(); measure.remove(); };
  }, [html]);
  return <iframe ref={ref} title={title} srcDoc={html} sandbox="" referrerPolicy="no-referrer" className="w-full rounded-lg border border-border bg-card" height={height} />;
}
