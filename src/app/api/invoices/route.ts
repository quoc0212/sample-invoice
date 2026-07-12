import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { invoicesQuerySchema } from '@/lib/schemas';
import { clearSessionCookies } from '@/lib/session';

export async function GET(request: Request) {
  try {
    // 1. Read tokens safely from HTTPOnly cookies [cite: 74]
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('access_token')?.value;
    const orgToken = cookieStore.get('org_token')?.value;

    if (!accessToken || !orgToken) {
      // No tokens present (not logged in or session expired) -> return 401
      return NextResponse.json({ error: 'Unauthorized: Missing tokens' }, { status: 401 });
    }

    // 2. Read and validate query params from the client request
    const { searchParams } = new URL(request.url);
    const parsed = invoicesQuerySchema.safeParse({
      pageNum: searchParams.get('pageNum') ?? undefined,
      pageSize: searchParams.get('pageSize') ?? undefined,
      sortBy: searchParams.get('sortBy') ?? undefined,
      ordering: searchParams.get('ordering') ?? undefined,
      keyword: searchParams.get('keyword') ?? undefined,
      status: searchParams.get('status') ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { pageNum, pageSize, sortBy, ordering, keyword, status } = parsed.data;

    // 3. Build the target URL for the 101 Digital upstream service [cite: 140, 141]
    const targetUrl = new URL(`${process.env.API_BASE_URL}/invoice-service/1.0.0/invoices`);
    targetUrl.searchParams.append('pageNum', String(pageNum));
    targetUrl.searchParams.append('pageSize', String(pageSize));
    targetUrl.searchParams.append('sortBy', sortBy);
    targetUrl.searchParams.append('ordering', ordering);

    // Only add keyword and status if the user provided them [cite: 151]
    if (keyword) targetUrl.searchParams.append('keyword', keyword);
    if (status) targetUrl.searchParams.append('status', status);

    // 4. Call the upstream API with the bearer token and org token [cite: 145, 148]
    const response = await fetch(targetUrl.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'org-token': orgToken,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      // If the token expired on the upstream server, it typically returns 401. Pass that status straight through to the client.
      const errorData = await response.text();
      const failResponse = NextResponse.json(
        { error: 'Failed to fetch invoices', details: errorData },
        { status: response.status }
      );
      if (response.status === 401) {
        // Clear stale cookies so the client can log in cleanly.
        clearSessionCookies(failResponse);
      }
      return failResponse;
    }

    // 5. Return the JSON data to the browser
    const data = await response.json();
    return NextResponse.json(data, { status: 200 });

  } catch (error) {
    console.error('Fetch Invoices API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}