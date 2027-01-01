# Transaction account icons

Place PNGs in this directory named after the source account ID, for example
`42.png`. Use a lowercase extension. Icons display at 32 pixels high.
Vite discovers the files automatically. Rebuild and redeploy the frontend
after adding or changing icons in production.

When upgrading, copy personal PNGs from `public/account_icons/` into
`src/assets/account_icons/` before building. Personal PNGs are ignored by Git,
so make sure they are present on the build machine.

If the account has no matching PNG, the transaction list uses `0.png`.
