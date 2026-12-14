import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-revalidate-secret');
  const expected = process.env.REVALIDATE_SECRET || 'tataouine-dev-revalidate-secret';

  if (secret !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      tags?: string[];
      paths?: string[];
    };
    const tags = Array.isArray(body.tags) && body.tags.length > 0 ? body.tags : ['cms'];
    for (const tag of tags) {
      revalidateTag(tag);
    }
    if (Array.isArray(body.paths)) {
      for (const p of body.paths) {
        revalidatePath(p);
      }
    } else {
      revalidatePath('/', 'layout');
    }
    return NextResponse.json({ revalidated: true, tags });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Revalidation error' },
      { status: 500 }
    );
  }
}
