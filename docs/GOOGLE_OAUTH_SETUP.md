# Roam India Google web sign-in (prepared, disabled)

The current hosted preview does not enable Google authentication. The local code can enable it only after separately authorized setup and verification; email/password continues unchanged. Do not reuse other apps' credentials or add secrets to Git.

- Exact hosted service origin: https://roam-india.onrender.com
- Exact authorized redirect URI for its separate Web application client: https://roam-india.onrender.com/api/auth/google/callback
- Existing original local test callback remains http://127.0.0.1:3100/api/auth/google/callback.
- Hosted runtime environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ROAM_GOOGLE_ENABLED=1. Default off, missing/invalid origin or client config fail closed. The enable flag does not bypass any Google consent or publication requirements.
- Store the secret only in the service's protected environment configuration. Do not paste it in chat or commit it. No new Google Cloud project, provider settings, Render secret or deployment is created by this code.
- Before enabling, verify official Google OAuth setup, app consent audience/test users, branding/privacy requirements and exact callback registration. Real-account browser test requires owner participation and an explicit release decision.

The implementation binds a five-minute one-use OAuth attempt to a browser cookie, state, nonce and PKCE S256 verifier, verifies signed issuer/audience/expiry/email claims, and uses provider subject only. A same-email password account is not silently linked. Only validated internal customer paths can be used for the post-auth return. Hosted HTTPS uses secure HttpOnly SameSite=Lax cookies, no real OAuth tokens are persisted or logged. In-memory attempts can expire on server restart/cold start; retry sign-in in that case.

Verification: mocked security tests cover exact hosted opt-in, local compatibility, code replay, binding, expiry, nonce, issuer/audience, verified email, safe return path and collision behavior. Actual external Google sign-in remains blocked until separate configuration and user testing.