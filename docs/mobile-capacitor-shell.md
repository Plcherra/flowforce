# Mobile Capacitor Shell

Date: 2026-11-30 (internal test build prep)

## Goal

Ship a Capacitor shell around the live Next.js app so Pedro can run **internal** iOS and Android test builds against production (`https://flowforce.uk`) or local dev, without treating the product as a static export.

## Runtime model

The shell loads the real SSR/API Next.js deployment through Capacitor’s remote `server.url`. The bundled `mobile-shell/` folder is only a fallback when no server URL is configured.

**Default production server URL:** `https://flowforce.uk`  
**Override for dev / device testing:** `CAPACITOR_SERVER_URL`

```bash
# Local Next.js on your machine (set CAPACITOR_SERVER_URL to your dev origin)
npm run mobile:cap:sync
npm run mobile:ios:open    # or mobile:android:open

# Physical device on LAN (HTTPS recommended)
CAPACITOR_SERVER_URL=https://<your-tunnel-or-lan-host> npm run mobile:cap:sync

# Production web app (default when env is unset)
npm run mobile:cap:sync
```

### Allowed navigation origins

Configured in `capacitor.config.ts` via `src/services/mobile/capacitorServerContract.ts`:

- loopback hosts used for local dev
- `flowforce.uk`, `www.flowforce.uk`, `*.flowforce.uk`
- `flowforce.app`, `*.flowforce.app`

## Active config

| Item | Value |
|------|--------|
| Config | `capacitor.config.ts` |
| Server contract | `src/services/mobile/capacitorServerContract.ts` |
| App ID | `com.flowforce.app` |
| App name | `FlowForce` |
| Fallback web dir | `mobile-shell` |
| iOS project | `ios/App` |
| Android project | `android` |
| Native runtime UI | `src/app-shell/mobile/CapacitorNativeShell.tsx` |
| App detection | `html.capacitor-native` + `data-native-app="true"` via `src/lib/mobile/isNativeApp.ts` |

## Auth in the native WebView

### Redirect strategy

- **Inside the WebView** (magic link opens on `flowforce.uk`): same-origin `/auth` routes continue to work.
- **System browser OAuth / email** return via custom URL scheme: `com.flowforce.app://auth/callback`.

The app maps scheme URLs back to `https://flowforce.uk/auth` (preserving query + hash for PKCE / recovery) in `resolveNativeDeepLinkToWebUrl`.

Signup and password reset from the native app use `getMobileAuthEmailRedirectUrl()` so confirmation emails target the scheme when `Capacitor.isNativePlatform()` is true.

### Auth redirect allowlist (Pedro — dashboard only)

In the hosted auth project dashboard (**Authentication → URL configuration → Redirect URLs**), add:

1. `https://flowforce.uk/**`
2. `https://` + `www.flowforce.uk` + `/**`
3. Loopback dev server on port 3000 (`http://` + `127.0.0.1` + `:3000/**`)
4. Local hostname dev on port 3000 (`http://` + `localhost` + `:3000/**`)
5. `com.flowforce.app://auth/callback`
6. `com.flowforce.app://**` (wildcard for nested callback paths)

Keep **Site URL** as `https://flowforce.uk` (or `https://www.flowforce.uk` if that is already your canonical setting—match production).

**Future (not required for first internal build):** Apple Universal Links (`apple-app-site-association` on `flowforce.uk`) and Android App Links (`assetlinks.json`) so `https://flowforce.uk/...` links open the installed app without the custom scheme.

### Native deep link wiring

- iOS: `CFBundleURLTypes` → scheme `com.flowforce.app` in `ios/App/App/Info.plist`
- Android: `VIEW` intent filter on `MainActivity` for `com.flowforce.app://auth/callback`

## Native polish (store-safe baseline)

| Concern | Implementation |
|---------|------------------|
| Status bar + safe area | `@capacitor/status-bar`, `viewport-fit=cover`, `html.capacitor-native` CSS vars, `.app-viewport` safe-area padding |
| Splash | `@capacitor/splash-screen` + native splash assets (placeholder until branded) |
| App icon pipeline | `@capacitor/assets` — `assets/` (**PLACEHOLDER** — see `assets/README.md`) → `npm run mobile:cap:assets` |
| Android back button | `@capacitor/app` `backButton` → history back or minimize |
| External links | `@capacitor/browser` opens non-FlowForce `target=_blank` links in the system browser |
| Offline / no connection | `MobileNativeOfflineScreen` via `@capacitor/network` |
| Native detection | `isNativeApp()` and `html.capacitor-native` for layout tweaks |

## Push notifications (groundwork)

- Plugin: `@capacitor/push-notifications` (configured in `capacitor.config.ts`).
- After sign-in, `MobilePushPermissionPrompt` offers an explicit enable flow; token registration uses RPC `register_mobile_push_device`.
- Data model: migration `20260530000100_phase8_mobile_push_notifications.sql` under `supabase/migrations/` (`mobile_push_devices`, preferences, RPCs). **Review and apply on production** before expecting live tokens (Pedro applies migrations remotely—do not apply from this PR).
- Sending plan: server-side worker (later) selects tenant-scoped rows and dispatches task/schedule events through APNs/FCM; see `docs/mobile-push-notifications.md`.

## Scripts

```bash
npm run check:mobile-capacitor
npx cap sync
npm run mobile:cap:doctor
npm run mobile:cap:assets    # regenerate icons/splash from assets/ (placeholder art)
npm run mobile:ios:open
npm run mobile:android:open
npm run mobile:android:debug # CI/Android compile gate
```

## Pedro-only checklist

Do **not** expect these in the repository:

1. **Apple Developer** — distribution certificate, App ID `com.flowforce.app`, provisioning profile (development + TestFlight).
2. **Google Play** — upload keystore / Play App Signing for release builds.
3. **Final icon & splash artwork** — replace placeholder files in `assets/`, run `npm run mobile:cap:assets`, then `mobile:cap:sync`.
4. **Auth redirect URLs** — list in [Auth redirect allowlist](#auth-redirect-allowlist-pedro--dashboard-only) above.
5. **Push credentials** — APNs key and FCM project wired in Xcode / Firebase Console (after migration applied).
6. **Push migration** — apply `20260530000100_phase8_mobile_push_notifications.sql` on production if not already applied.

### Run on a device

**iOS (Xcode)**

1. `npm run mobile:cap:sync` with a reachable `CAPACITOR_SERVER_URL` (production default: none needed).
2. `npm run mobile:ios:open`
3. Select your team under **Signing & Capabilities**, pick a device, Run.

**Android (Android Studio)**

1. Same `mobile:cap:sync` step.
2. `npm run mobile:android:open`
3. Gradle sync → Run on emulator or USB device (debug keystore is automatic).

On this Mac, Android Gradle may need Android Studio’s bundled JBR:

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
```

## Verification

```bash
npm run check:mobile-capacitor
npm run check:mobile-auth-routing
npm run check:mobile-push-notifications
CAPACITOR_SERVER_URL=https://flowforce.uk npx cap sync
npx cap doctor
```

CI also runs `npm run check:mobile-capacitor`, `npx cap sync`, and the Android debug compile gate in `.github/workflows/release-gates.yml`.