import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createInvoicePayloadSchema } from '@/lib/schemas';
import { clearSessionCookies } from '@/lib/session';

export async function POST(request: Request) {
  try {
    // 1. Read tokens safely from HTTPOnly cookies
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('access_token')?.value;
    const orgToken = cookieStore.get('org_token')?.value;

    if (!accessToken || !orgToken) {
      return NextResponse.json({ error: 'Unauthorized: Missing tokens' }, { status: 401 });
    }

    // 2. Read and validate the payload from the client (ensure the correct "invoices": [...] structure and a single line item)
    const body = await request.json().catch(() => null);
    const parsed = createInvoicePayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid invoice payload', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const payload = parsed.data;

    // 3. Call the 101 Digital upstream API to create the invoice
    const targetUrl = `${process.env.API_BASE_URL}/invoice-service/1.0.0/invoices`;

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Operation-Mode': 'SYNC',
        'org-token': orgToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const failResponse = NextResponse.json(
        { error: 'Failed to create invoice', details: data },
        { status: response.status },
      );
      if (response.status === 401) {
        clearSessionCookies(failResponse);
      }
      return failResponse;
    }

    return NextResponse.json(data, { status: response.status });

  } catch (error) {
    console.error('Create Invoice API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
