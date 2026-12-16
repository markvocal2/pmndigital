import { renderNotFound } from '@/lib/site/pages/blog';
import { page } from '@/lib/site/shell';

export const dynamic = 'force-dynamic';

/** Any address no other route answers: the site's own 404 page (a short text for missing files). */
export async function GET(req: Request) {
  if (/\.\w{2,5}$/.test(new URL(req.url).pathname)) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  return page(await renderNotFound(), 404);
}
