# Resend transactional email

Production sends verification, password reset, invites, invoices, and other
notifications through **[Resend](https://resend.com/)**.

Local development continues to use **Mailtrap** (or stdout `log` fallback).

## Architecture

| Layer    | Choice                                                     |
| -------- | ---------------------------------------------------------- |
| Provider | `EMAIL_PROVIDER=resend`                                    |
| SDK      | [`resend`](https://github.com/resend/resend-node) Node SDK |
| From     | `MyWorkspace <noreply@myworkspace.ng>`                     |
| Auth     | `RESEND_API_KEY` in Secrets Manager → ECS task             |

App entrypoint: `EmailService` in `@saas/auth` resolves
`resend` → `mailtrap` → `log`.

## One-time Resend setup

1. Create an account / API key at [resend.com/api-keys](https://resend.com/api-keys)
   (permission: **Sending access** is enough for the API).
2. Add domain `myworkspace.ng` at [resend.com/domains](https://resend.com/domains).
3. Add the DNS records Resend shows (DKIM CNAMEs + SPF) in Route 53.
4. Wait until the domain shows **Verified**.
5. Merge secrets and deploy (below).

### Merge secrets

```bash
./terraform/scripts/merge-api-secrets.sh prod \
  EMAIL_PROVIDER=resend \
  RESEND_API_KEY='re_xxxxxxxx' \
  RESEND_FROM_EMAIL=noreply@myworkspace.ng \
  RESEND_FROM_NAME=MyWorkspace
```

Then ensure the ECS task definition maps those keys and force a new deployment
(or run `./terraform/scripts/push-images.sh prod …` after the Resend client code
is in the image).

Remove obsolete SES keys from the secret when convenient:

```bash
# Optional cleanup — edit JSON and delete SES_* / old EMAIL_PROVIDER=ses
```

## Local

```bash
# Prefer Mailtrap in .env for local
EMAIL_PROVIDER=mailtrap
MAILTRAP_API_TOKEN=...

# Or exercise Resend locally
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=noreply@myworkspace.ng
RESEND_FROM_NAME=MyWorkspace
```

## SES removed

AWS SES (identity, config set, DKIM/MAIL FROM DNS, task IAM `ses:*`) has been
removed from this stack. Prefer Resend for all production transactional mail.
