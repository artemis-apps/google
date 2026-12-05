# Google bridge

Each account's Google contacts, calendars, events and Drive files, provided to the other apps, read and changed at Google: it keeps none of them. An app of [Ismou](https://github.com/ismou-workspace/core): see [`docs/google.md`](docs/google.md), and the platform's documentation in [the SDK](https://github.com/ismou-workspace/sdk/tree/main/docs).

## Install

In Ismou › Admin › Marketplace, add this repository (`https://github.com/ismou-workspace/google`) and install Google bridge. Or run it on a server of its own, `ghcr.io/ismou-workspace/google` (`PUBLIC_URL`, `CORE_URL`, a volume on `/data`), and enroll it from its address in Admin › Applications.

## Develop

Node 26 and pnpm 11, and [the core](https://github.com/ismou-workspace/core) running with its own `pnpm dev`.

```sh
pnpm install
pnpm dev   # http://localhost:5177, proxying its API on 4400
```

Open it: it offers to enroll it in the core. Then:

```sh
pnpm lint && pnpm typecheck && pnpm test
pnpm build && pnpm package   # dist/: its marketplace bundle and package file
```

## Release

Set the version in `ismou-app.json`, commit, then tag it (`v0.2.0`) and push the tag: its workflow attaches the bundle to a GitHub release, names it in `ismou-app.json` on `main` and publishes `ghcr.io/ismou-workspace/google`.

## License

[MIT](LICENSE)
