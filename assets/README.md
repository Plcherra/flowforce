# FlowForce Capacitor assets (PLACEHOLDER)

These PNG files are **placeholder** Capacitor starter artwork. They are not final App Store / Play branding.

Pedro must replace:

- `icon-only.png` (or `icon-foreground.png` + `icon-background.png`) with final FlowForce app icon artwork.
- `splash.png` with final splash artwork.

Regenerate native icon and splash targets:

```bash
npm run mobile:cap:assets
npm run mobile:cap:sync
```

`@capacitor/assets` reads from this folder. Do not ship store builds until branded assets are in place.