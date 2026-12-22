# Cloudflare Workers Builds

Connect only `DNLNVK/buildiq-testing` and select `academy/private-access` for the
private test Worker. Disable preview builds. Leave other project deployments alone.

| Setting | Value |
| --- | --- |
| Cloudflare test Worker name | `buildiq-testing` |
| Build command, repository root | `node private-academy/prepare-deploy.mjs` |
| Deploy command, repository root | `npx --yes wrangler@4.175.0 deploy --config private-academy/wrangler.jsonc --name buildiq-testing` |
| Build variable | `BUILD_IQ_D1_DATABASE_ID`, from the provisioned D1 database |

Add the runtime settings listed in the README under Worker Settings before
testing sign-in. Build variables and Worker runtime settings are separate.
After deployment, without a session verify that `/academy/`,
`/academy/academy.json` and `/academy/app.js` redirect to `/login` and
`/api/progress` returns 401. Sign in as the owner and check the same resources,
save a chapter position and resume it in a separate browser session.
