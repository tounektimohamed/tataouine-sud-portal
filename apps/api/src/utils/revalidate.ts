export async function triggerFrontendRevalidation(tags: string[] = ['cms'], paths: string[] = []) {
  const webBase = process.env.NEXT_INTERNAL_URL || 'http://127.0.0.1:3000';
  const secret = process.env.REVALIDATE_SECRET || 'tataouine-dev-revalidate-secret';

  try {
    await fetch(`${webBase}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify({ tags: Array.from(new Set(['cms', ...tags])), paths }),
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // Tolérant si Next.js n'est pas démarré (ex: tests unitaires API isolés)
  }
}
