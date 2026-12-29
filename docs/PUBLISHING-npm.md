# Publishing aadi ui to npm (0.1.0)

This guide is written for two readers at once:

- **A helper**, who does the browser steps on npmjs.com.
- **Aaditya**, who signs in, approves 2FA and runs the terminal commands.

npm has no "upload a package" button on its website. A package can only be published from a terminal (or from CI). So the helper sets up the account side and checks the result, and the publish command runs on your own computer.

---

## What gets published

Nine packages, all version `0.1.0`, MIT, public, under the `@aadi-ui` scope:

| Order | Package | Depends on |
|---|---|---|
| 1 | `@aadi-ui/core` | — |
| 2 | `@aadi-ui/three` | core |
| 3 | `@aadi-ui/react` | core |
| 4 | `@aadi-ui/react-three` | core, react, three |
| 5 | `@aadi-ui/editor` | core, react (+ katex) |
| 6 | `@aadi-ui/social` | core, react |
| 7 | `@aadi-ui/media` | core, react |
| 8 | `@aadi-ui/commerce` | core, react, social |
| 9 | `@aadi-ui/dating` | core, react, social |

`pnpm -r publish` works out this order by itself. It also skips any package whose `0.1.0` is already on npm, so it is safe to run again after a partial failure.

Checked before this guide was written:

- `pnpm build`, `pnpm typecheck` and `pnpm -r publish --dry-run` pass for all nine (run on Windows, from a path with a space in it, through PowerShell).
- Each tarball holds only `dist/`, `README.md`, `LICENSE` and `package.json`. `workspace:*` is rewritten to `0.1.0`, and `main` points at `dist/index.js`.
- The built JavaScript no longer imports `@aadi-ui/core/styles.css` (which `core` doesn't ship): the core tokens are bundled into each package's own `styles.css`.
- The packed tarballs install into a fresh Vite app (React 19 + Tailwind v4). It builds, server-renders every component with nothing on stderr (React 19), and loads in Chromium with no console errors; buttons, social, menus and toasts are styled and work.
- `@aadi-ui/core` was not taken on npm on 13 Dec 2026.

---

> **Batch 11 adds a thirteenth, `@aadi-ui/landing`** (core, icons, react). Publish it with the others.

> **Batch 12 adds a fourteenth, `@aadi-ui/health`** (core, icons, react). Publish it with the others.

> **Batch 13 adds a fifteenth, `@aadi-ui/ai`** (core, icons, react). Publish it with the others.
>
> **Batch 9 adds a twelfth, `@aadi-ui/civic`** (core, icons, react). Publish it with the others.
>
> **From batch 8 there are eleven packages.** `@aadi-ui/icons` (no dependencies) and `@aadi-ui/shaders` (core, react) are new, and social, commerce, dating and media now depend on icons. Bump all eleven to the same new version (0.2.0) and publish them together.

---

## Rules (the helper must follow these)

1. **Never type a password, a 2FA code, a recovery code or a token.** When a page asks for one, stop and say: "Please enter this yourself, then tell me to continue."
2. **Never create an access token.** Publishing uses `npm login` in the terminal, not a token.
3. **Do not change account settings** beyond what this guide lists, and ask Aaditya before each one.
4. **The org plan must be the free one.** Never pick a paid plan, and never enter card details.
5. If a page looks different from what this guide describes, stop and describe what you see. Do not guess.

---

## Part A: browser steps (the helper)

### A1. Make sure Aaditya is signed in

1. Open `https://www.npmjs.com/`.
2. If the top right shows **Sign In**, ask Aaditya to sign in (or sign up) himself and to tell you when he's done.
3. Once signed in, open the avatar menu (top right) and note the **username**. You will need it later.

### A2. Check that two-factor authentication is on

npm requires 2FA to publish.

1. Open `https://www.npmjs.com/settings/<username>/profile` (or avatar → **Account**).
2. Find the **Two-Factor Authentication** section.
3. If it shows it is enabled, move on to A3.
4. If not, tell Aaditya: "2FA is off. npm needs it to publish. Please turn it on now. A security key, Windows Hello or an authenticator app all work." He clicks through the setup himself. You may point to the button, but never type codes and never read recovery codes aloud.
5. Ask him to keep the recovery codes somewhere safe, off this computer.

### A3. Create the `aadi-ui` organization (free)

The `@aadi-ui/` scope belongs to an npm organization named `aadi-ui`. Without it, publishing fails with a 404.

1. Open `https://www.npmjs.com/org/create`.
2. In **Name**, type `aadi-ui` (all lowercase, with the hyphen).
3. For the plan, choose **Unlimited public packages**, the free plan. Do **not** pick the paid "Unlimited private packages" plan.
4. **Ask Aaditya to confirm**, then click **Create**.
5. If npm offers to invite members, skip it.
6. If the name is taken, stop. Tell Aaditya, because every package name would have to change.

Check: `https://www.npmjs.com/org/aadi-ui` opens and lists Aaditya as **owner**.

### A4. Hand over to the terminal

Tell Aaditya: "The npm account is ready. Run Part B in your terminal, then tell me when it finishes and I'll check the packages."

---

## Part B: terminal steps (Aaditya, on Windows)

Use **PowerShell** or **Windows Terminal**, not `C:\Windows\System32`. Work inside the repo folder.

### B1. One-time setup

```powershell
node -v          # needs 20 or newer
npm -v           # needs 11 or newer; if older:  npm install -g npm@latest
npm install -g pnpm
pnpm -v          # 10.x
```

### B2. Get the exact code that was tested

```powershell
cd C:\Users\<you>\code          # any folder you like
git clone https://github.com/AadityaBudakoti/react.git aadi-ui
cd aadi-ui
git checkout main
git pull
pnpm install
```

If you already have a clone, just `cd` into it and run `git checkout main`, `git pull` and `pnpm install`.

`git status` must say **nothing to commit, working tree clean**. pnpm refuses to publish from a dirty tree or from a branch other than `main`.

### B3. Rehearse (publishes nothing)

```powershell
pnpm release:check
```

This builds, typechecks and runs `pnpm -r publish --dry-run`. You should see nine `+ @aadi-ui/...@0.1.0` lines and no errors. Lines like `npm warn Unknown env config ...` and `This command requires you to be logged in (dry-run)` are harmless.

`release:check` works from a dirty tree and from any branch. `pnpm release` does not: it needs `main` and a clean tree.

If you see `The filename, directory name, or volume label syntax is incorrect` followed by `Command "release:check" not found`, your clone is older than the release prep. Run `git pull` and `pnpm install` first.

### B4. Sign in to npm from the terminal

```powershell
npm login
```

- npm opens a browser page (or prints a link). Sign in there and approve with your 2FA.
- This creates a **two-hour session**. If publishing happens more than two hours later, run `npm login` again.
- Check it worked: `npm whoami` prints your username.

### B5. Publish

```powershell
pnpm release
```

This rebuilds, then publishes all nine packages in dependency order.

- **Use `pnpm`, never `npm publish`.** Only pnpm turns `workspace:*` into `0.1.0` and applies the `publishConfig` paths. Packages published with plain npm would be broken.
- npm will ask for 2FA when publishing. With a security key or passkey, a browser page opens. If that page offers to skip the 2FA challenge for the next few minutes, ticking it saves you approving nine times. With an authenticator app, type the current code when prompted. If a code expires mid-way, just run `pnpm release` again; packages already published are skipped.

### B6. Tag the release on GitHub

```powershell
git tag v0.1.0
git push origin v0.1.0
```

---

## Part C: check the result (the helper)

1. Open each of these and confirm each shows **0.1.0**, **Public**, **MIT**, and the README with the aadi ui symbol:
   - `https://www.npmjs.com/package/@aadi-ui/core`
   - `https://www.npmjs.com/package/@aadi-ui/three`
   - `https://www.npmjs.com/package/@aadi-ui/react`
   - `https://www.npmjs.com/package/@aadi-ui/react-three`
   - `https://www.npmjs.com/package/@aadi-ui/editor`
   - `https://www.npmjs.com/package/@aadi-ui/social`
   - `https://www.npmjs.com/package/@aadi-ui/media`
   - `https://www.npmjs.com/package/@aadi-ui/commerce`
   - `https://www.npmjs.com/package/@aadi-ui/dating`
2. On each page, check that the **Repository** link points to `github.com/AadityaBudakoti/react`.
3. Open `https://www.npmjs.com/org/aadi-ui` and confirm all nine are listed.
4. Report a short table: package, version shown, any problem seen.

A new package can take a few minutes to appear in npm search. The package page itself appears almost at once.

### Optional: final smoke test (Aaditya)

```powershell
cd $env:TEMP
npm create vite@latest aadi-test -- --template react
cd aadi-test
npm install @aadi-ui/react motion radix-ui
```

Then, in `src/App.jsx`:

```jsx
import "@aadi-ui/react/styles.css";
import { Button } from "@aadi-ui/react";
export default function App() { return <Button>Continue</Button>; }
```

`npm run dev` should show a blue glass pill button.

---

## Troubleshooting

| Message | Cause | Fix |
|---|---|---|
| `404 Not Found - PUT .../@aadi-ui%2fcore` | The `aadi-ui` org doesn't exist, or you aren't a member | Do step A3; check `npm whoami` is the org owner |
| `402 Payment Required` | npm thinks it's a private scoped package | You used `npm publish` without `--access public`; use `pnpm release` |
| `403 ... cannot publish over the previously published versions` | `0.1.0` is already out | Normal on a re-run; pnpm skips it. For changes, bump the version (see below) |
| `ERR_PNPM_GIT_UNCLEAN` | Uncommitted files | Commit or stash, then run again. Never commit `apps/preview/src/gallery/props.json` |
| `ERR_PNPM_GIT_NOT_CORRECT_BRANCH` | Not on `main` | `git checkout main` |
| `401` / `ENEEDAUTH` | The two-hour session expired | `npm login`, then `pnpm release` again |
| `EOTP` / one-time password required | 2FA code missing or expired | Run again and enter a fresh code |
| A package page shows `workspace:*` in dependencies | It was published with npm, not pnpm | Bump to `0.1.1` and publish with `pnpm release`. Don't unpublish |

**Never unpublish.** npm only allows it within 72 hours, and a version number can never be reused. Publish a fixed version instead.

---

## Next releases

1. Change the `version` in all nine `packages/*/package.json` (they move together), e.g. `0.1.1` for fixes or `0.2.0` for new components. Also update the tarball names in `tests/consumer/package.json`.
2. Commit as yourself and push to `main`.
3. `pnpm release:check`, then `npm login` and `pnpm release`.
4. `git tag v0.1.1` and `git push origin v0.1.1`.

Later, publishing can move to GitHub Actions with npm **trusted publishing** (no tokens at all). It is worth doing once releases become regular.
