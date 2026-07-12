import { NextResponse } from 'next/server';
import { loginSchema } from '@/lib/schemas';
import { applySessionCookies } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { username, password } = parsed.data;

    // 1. Request an access token (use URLSearchParams for application/x-www-form-urlencoded)
    const tokenParams = new URLSearchParams({
      client_id: process.env.CLIENT_ID as string,
      client_secret: process.env.CLIENT_SECRET as string,
      grant_type: 'password',
      scope: 'openid',
      username: username,
      password: password,
    });

    const tokenResponse = await fetch(`${process.env.AUTH_BASE_URL}/t/101digital.core/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: tokenParams.toString(),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      return NextResponse.json({ error: 'Authentication failed', details: errorData }, { status: tokenResponse.status });
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // 2. Use the access token to fetch the user profile & org token
    const profileResponse = await fetch(`${process.env.API_BASE_URL}/membership-service/1.0.0/users/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!profileResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: profileResponse.status });
    }

    const profileData = await profileResponse.json();
    
    // Extract org_token from the response structure
    const memberships = profileData.data ? profileData.data.memberships : profileData.memberships;
    const orgToken = memberships?.[0]?.token;

    if (!orgToken) {
      return NextResponse.json({ error: 'Organization token not found in profile' }, { status: 403 });
    }

    // 3. Set HTTPOnly cookies via NextResponse
    const response = NextResponse.json(
      { success: true, message: 'Logged in successfully' }, 
      { status: 200 }
    );

    applySessionCookies(response, {
      accessToken,
      orgToken,
    });

    // Return the response with HTTPOnly cookies attached
    return response;

  } catch (error) {
    console.error('Login API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}