# Optional local Google sign-in

This milestone does not provision a cloud project or client. Password registration and login remain available without Google. The Google button requires the exact local origin, database configuration and both client settings.

## Database rollout

As the existing migration owner in travel_local run `npm run migrate -w @travel/api` twice. Verify versions 001 and 002 and apply the additional runtime permission below as owner. Substitute the existing restricted runtime role if its name differs. Existing table SELECT and display_name UPDATE grants remain in place.

```sql
GRANT INSERT (google_subject) ON users TO travel_app;
```

Do not grant updates to subject, email, password or role. Return the API to restricted runtime credentials. Readiness now requires 002. No existing user is linked. A unique Google subject and an exclusive password-or-Google constraint prevent mixed identities.

## Separate future client setup

1. With separate authorization, choose the app-specific Google Cloud project and configure Google Auth Platform branding, audience and approved test users. Request only openid, email and profile. No Drive, Gmail, billing or additional API integration is needed.
2. Create an OAuth client of type Web application. Register exactly `http://127.0.0.1:3100/api/auth/google/callback` as its authorized redirect URI. No browser SDK is used.
3. Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET privately on the API only. Never expose them through NEXT_PUBLIC variables, screenshots, logs, chat or version control. Use WEB_ORIGIN=http://127.0.0.1:3100 and PORT=4000. Restart the API and run `npm run dev -w @travel/web -- --hostname 127.0.0.1 --port 3100`. Browse by IP, not localhost.
4. Only after approval and configuration, test new customer sign-up, returning sign-in, consent cancellation, collision with a password account, sign-out and replay rejection. Avoid logging callback URLs or exporting network traces. Disable by removing the client settings and restarting the API.

## Boundaries

POST start requires the normal origin and custom-header checks. Google returns to a fixed GET callback. A separate HttpOnly SameSite=Lax cookie binds the browser to one pending attempt. The bounded in-process store expires attempts after five minutes and consumes matching state before exchange. A restart or another tab starting sign-in can invalidate an attempt. Multi-instance deployments would require shared atomic consumption and HTTPS.

The official Google library exchanges the code with PKCE and verifies the signed ID token. The API checks issuer, audience, optional authorized party, expiry, nonce, subject and verified email. No provider tokens are saved. Returning users are identified solely by Google subject. A changed provider email does not overwrite the local record. Email conflicts require the original sign-in method. Authenticated linking is deferred. Google sessions use the existing customer cookie, expiry, rotation, audit and revocation paths.
