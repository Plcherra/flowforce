# Messages page launch audit (coffee shops)

**Date:** 2026-11-30  
**Branch:** `cursor/messages-audit-dd26`  
**Scope:** `/app/messages` end to end — owner, manager, and staff flows. Audit only (no product code changes in this PR).  
**Out of scope:** Production data; applied migrations; deploy to `main`.

## Method

| Activity | Result |
| --- | --- |
| Code review | `src/features/messages/**`, `app/app/messages/**`, bottom nav in `src/app-shell/navigation/bottomNav/bottomNavDestinations.ts`, RLS in `migrations/20261104025858_feature_access_rls.sql` (participant-scoped messaging) and `20260524000600_phase5_messaging_forms_scheduling_rls.sql` (tenant `company_id` triggers), realtime publication `20261108151539_messages_realtime_publication.sql`, push registry `20260530000100_phase8_mobile_push_notifications.sql` |
| Unit tests | `node scripts/test-channel-scope.mjs`, `node scripts/test-message-translation.mjs` — **passed** |
| E2E (Playwright, test owner via env; no service role) | `e2e/messages-permissions.spec.ts`, `messages-conversation-depth.spec.ts`, `messages-delete-depth.spec.ts`, `messages-attachments.spec.ts`, `messages-group-complete-depth.spec.ts`, `messages-roster-edge.spec.ts`, `messages-channel-settings.spec.ts` — **10 passed**, **1 skipped** (`e2e/direct-message.spec.ts` — needs `TEST_RECIPIENT_*`) |
| Realtime two-session DM | **Not run** (missing second test account in this environment). Bell / `task_notifications` path reviewed in code; `notifyMessageRecipients` inserts in-app notifications. |
| i18n | Spot-check: user-facing strings route through `t()` / `MessageBody` + `TranslatedRecord`; six locale files carry `messages.*` keys (same pattern as Tasks audit). |
| Layout | Signed-in test owner at **1280×900** and **390×844** — screenshots below. |

### Role expectations (launch baseline)

| Role | Open `/app/messages` | Send (`messages.send`) | Moderate / group settings (`messages.manage`) | See chats |
| --- | --- | --- | --- | --- |
| **Owner / Admin** | Yes | Yes (contract default) | Yes | Channels where they are a member; RLS also allows managers to see membership rows |
| **Manager** | Yes | Yes | Yes | Same |
| **Staff (product default)** | Yes | Yes (`messages.send` in `productRoleContract.json`) | No (unless granted) | Participant channels only; explicit deny in custom roles respected (`productLevels.test.ts`) |

Server enforcement (high level): `message_channels` / `messages` / `channel_members` use participant + permission policies in `20261104025858_feature_access_rls.sql` (`current_user_is_channel_member`, `messages.send`, `messages.manage`). Client gates compose/send with `useCan` in `MessagesBoard.tsx` and `MessageInput.tsx`.

---

## Screenshots (current UI)

| Viewport | State | File |
| --- | --- | --- |
| Desktop 1280×900 | Roster chips + open thread | `docs/plans/messages-audit-screenshots/messages-desktop-1280.png` |
| Phone 390×844 | Same layout compressed (no list/thread split) | `docs/plans/messages-audit-screenshots/messages-phone-390.png` |

Additional E2E captures from this run (under `/opt/cursor/artifacts/` on the audit agent): `messages-conversation-depth.png`, `messages-roster-edge.png`, `messages-composer-attachment.png`, `messages-delete-own.png`, `messages-channel-settings.png`.

---

## Findings (prioritized)

### P0 — Broken / security / blocks launch

#### M-P0-1 — Active chat loads the **oldest** 50 messages, not the latest

| | |
| --- | --- |
| **Where** | `src/features/messages/hooks/useChannelMessages.tsx` (`INITIAL_MESSAGE_LIMIT = 50`); `src/features/messages/api/messagesRepository.ts` `listMessages` — `.order("created_at", { ascending: true })` + `.limit(50)` |
| **Reproduce** | Use any channel with **more than 50** historical messages (common once a shop has run Messages for a few weeks). Open the channel. Transcript shows the **first** messages ever sent; today's shift chatter is missing. New sends still appear at the bottom via realtime, so the bug looks like “random gap” mid-history. |
| **Café impact** | Opening briefing in `#opening-crew` shows last month’s notes instead of this morning’s dairy pull / line-down updates. Managers think the team “didn’t post.” |
| **Fix scope (batch A)** | Fetch **descending** with limit, reverse for display, or `order desc limit 50` then sort client-side; wire `loadMoreMessages` (already implemented in hook, unused in UI) with “Load earlier messages.” Playwright: seed 51 rows, assert newest visible. |

#### M-P0-2 — Phone layout is the desktop board (no thread takeover, no back affordance)

| | |
| --- | --- |
| **Where** | `MessagesShell` → `MessagesBoard.tsx` only; `MessagesMobileLayout.tsx` / `MessagesDesktopLayout.tsx` are **not mounted**. `MessagesMainArea` `isMobile` defaults `false`, so `MessagesHeader` never shows back (`onBack`). |
| **Reproduce** | 390px width → `/app/messages`. Horizontal chat chips, large header block, and in-card transcript + composer on one scroll stack. Compare to `messages-phone-390.png`. |
| **Café impact** | Barista on the floor cannot focus on one DM during service; composer scrolls away; feels like back-office web, not a phone chat app. |
| **Fix scope (batch B)** | At `md` breakpoint: keep desktop split; below `md`: list **or** full-screen thread using existing `MessagesMobileLayout` patterns + `100dvh` safe-area padding on composer. Playwright mobile project screenshots. |

#### M-P0-3 — Unread / “who has new stuff” can be wrong on busy tenants

| | |
| --- | --- |
| **Where** | `src/features/messages/api/channelDirectory.ts` `latestMessageTimes` — global `.order("created_at", { ascending: false }).limit(200)` then first row per `channel_id`; unread dot in `chatIsUnread` uses `latest_message_at`. |
| **Reproduce** | Shop with many channels and high message volume. Quiet DM may show **no** dot while `last_read_at` is stale, because its latest message never lands in the last 200 rows globally. |
| **Café impact** | Manager misses DM from closers about safe lock; unread filters lie. |
| **Fix scope (batch C)** | Per-channel aggregate (RPC or lateral join), or maintain `message_channels.last_message_at` via trigger. Unit test with >200 messages across channels. |

---

### P1 — UX / should fix before launch

#### M-P1-1 — Unread **filter** and unread **dot** use different timestamps

| | |
| --- | --- |
| **Where** | Dot: `chatIsUnread` (`latest_message_at` vs `last_read_at`) in `channelScope.ts`. Filter: `useMessagesViewModel.ts` `activeFilter === "unread"` compares `channel.updated_at` to `last_read_at`. |
| **Reproduce** | New message in a channel updates `latest_message_at` but not `updated_at` on the channel row → dot on, `/app/messages/unread` omits chat (or the reverse after rename). |
| **Café impact** | “Unread” route and filters disagree during rush. |
| **Fix scope** | Single helper: unread iff `latest_message_at > last_read_at`. Align `communicationReadiness.ts` (also uses `updated_at`). |

#### M-P1-2 — No in-UI filter tabs; only deep links work

| | |
| --- | --- |
| **Where** | `useMessagesViewModel` supports `all` / `unread` / `teams` via `/app/messages/[filter]`; `MessagesBoard` has search only (no tabs). Legacy `MessageFilterBar` unused in shell. |
| **Reproduce** | E2E `messages-roster-edge.spec.ts` passes via direct navigation; there is no visible “Teams” or “Unread” control on the page. |
| **Café impact** | Staff never discover unread/team views; owner training burden. |
| **Fix scope** | Compact segmented control under title (All · Unread · Groups), matching Tasks status tabs pattern. |

#### M-P1-3 — Message **edit** and **search** exist in code but are not reachable in the UI

| | |
| --- | --- |
| **Where** | `updateMessage` / `MessageSearch` / `setShowMessageSearch` in view model; `MessagesList` accepts `onUpdateMessage` but never calls it; no control sets `showMessageSearch`. |
| **Reproduce** | Open any chat → no edit affordance on own bubble (only delete). No search icon in `MessagesHeader` / board. |
| **Café impact** | Typos in “86 oat milk” broadcast can’t be fixed; finding last week’s fridge temp note requires manual scroll in dead history (worse with M-P0-1). |
| **Fix scope** | Long-press / menu on own message → edit; header search icon opening existing `MessageSearch` modal. |

#### M-P1-4 — Desktop IA is horizontal chips + fat card, not list + thread

| | |
| --- | --- |
| **Where** | `MessagesBoard.tsx` — chip roster, `rounded-3xl` single card, subtitle “Chats with people and groups…” |
| **Reproduce** | 1280px screenshot: chips scroll horizontally; thread shares card with heavy chrome. |
| **Café impact** | Does not match owner direction (compact, categorized, not stacked cards); harder to scan 12+ group + DM names. |
| **Fix scope** | See **Design proposal** below. |

#### M-P1-5 — No “load earlier” despite hook support

| | |
| --- | --- |
| **Where** | `useChannelMessages` exports `loadMoreMessages` / `hasMore`; not passed into `MessagesMainArea` / `MessagesList`. |
| **Reproduce** | Channels with >50 messages (once M-P0-1 fixed) still cannot scroll to older content without a control. |
| **Café impact** | Compliance / “what did we say about the health visit” requires export outside FlowForce. |
| **Fix scope** | Top-of-transcript “Load earlier messages” when `hasMore`. |

#### M-P1-6 — In-app DM alerts only; no Capacitor push pipeline for chat

| | |
| --- | --- |
| **Where** | `messageDelivery.ts` inserts `task_notifications` (`type: direct_message`); `NotificationsPanel` deep-links to `?channel=`. `mobile_push_preferences.messages` exists; **no** edge worker sends push on new `messages` row. |
| **Reproduce** | Send DM while recipient is backgrounded in native shell → no OS notification (bell may update when app open). |
| **Café impact** | Native app launch without push repeats “missed DM” pain from SMS groups. |
| **Fix scope** | Proposed migration already has device registry; add queued fan-out (respect prefs, badge counts) on INSERT to `messages` or `task_notifications`. |

#### M-P1-7 — Realtime two-account path not covered in this run

| | |
| --- | --- |
| **Where** | `e2e/direct-message.spec.ts` (skipped without `TEST_RECIPIENT_EMAIL`). |
| **Reproduce** | Run with paired test users: sender DM → recipient chip + bubble without refresh. |
| **Café impact** | Regression risk on the core launch story. |
| **Fix scope** | Keep in release gate env; document required secrets in `e2e/README.md` (no credential values in repo). |

---

### P2 — Polish / debt

#### M-P2-1 — Threads / replies UI dormant

| | |
| --- | --- |
| **Where** | `ThreadedMessageView`, `handleThreadMessage`, `reply_to_id` insert path; `MessagesList` never calls `onThreadMessage` (direct chats explicitly hide thread buttons in E2E). |
| **Reproduce** | Group chat → no “Reply in thread” on bubbles. |
| **Fix scope** | Either enable threads on group channels or remove dead portal code to shrink bundle. |

#### M-P2-2 — Legacy card components unused in production shell

| | |
| --- | --- |
| **Where** | `ConversationsPanel.tsx`, `ChatPanel.tsx`, `CommunicationReadinessPanel.tsx`, `MessagesSidebar.tsx` (only referenced from unused mobile/desktop layouts). |
| **Fix scope** | Delete or wire one canonical list component after layout redesign. |

#### M-P2-3 — Polling fallback every 4s on focus

| | |
| --- | --- |
| **Where** | `useRefreshWhileVisible.ts` used by channel list + message list. |
| **Reproduce** | Throttle network → list still refreshes on interval when tab visible. |
| **Fix scope** | Backoff + rely on realtime; show subtle “Reconnecting…” banner when `useRealtime` drops. |

#### M-P2-4 — No @mention model

| | |
| --- | --- |
| **Where** | No mention parser, highlight, or notification type. |
| **Fix scope** | Phase 2: `@name` autocomplete + mention-specific notification preference. |

#### M-P2-5 — Reactions work but are easy to miss

| | |
| --- | --- |
| **Where** | `MessageReactions.tsx` under each bubble. |
| **Fix scope** | Long-press sheet on mobile; tooltip on desktop. |

#### M-P2-6 — Attachments composer UX

| | |
| --- | --- |
| **Where** | `MessageAttachments.tsx`; E2E confirms upload + send payload. |
| **Fix scope** | Image thumbnails inline before send; size cap messaging for café LTE. |

---

## Design proposal (FlowForce style)

Owner direction: **compact, categorized, not big stacked cards**; **phone-native**, not squeezed desktop.

### Desktop (≥ `lg`, ~1280px)

```
┌─────────────────────────────────────────────────────────────┐
│ Messages   [All|Unread|Groups]   [Search…]   [New chat]      │
├──────────────┬──────────────────────────────────────────────┤
│ Direct (4)   │  #opening-crew · 6 people        [···]      │
│ · Jamie      │  ─────────────────────────────────────────  │
│ · Alex   ●   │  (transcript, max-width bubbles)            │
│              │                                              │
│ Groups (3)   │                                              │
│ · Opening    │  ─────────────────────────────────────────  │
│ · Closers    │  [Attach]  [Message…]            [Send]     │
└──────────────┴──────────────────────────────────────────────┘
```

- **Left rail ~280px**: sections **Direct** and **Groups** (and optional **Muted** later), dense rows (avatar + title + time + unread pill), not `rounded-3xl` cards.
- **Right pane**: flat thread header (reuse `MessagesHeader` actions), transcript `flex-1 min-h-0`, composer **sticky** to pane bottom (not page scroll).
- Reuse tokens from Tasks/Schedule: `bg-muted/40` page, `border-b` headers, `primary` unread dots — align with existing app shell.

### Phone (≤ `md`, ~390px)

1. **List screen**: full viewport; segmented filters; floating **New chat**; bottom nav stays visible; safe-area `pb` on list.
2. **Thread screen**: route or state pushes full-screen thread; **Back to chats** in header; composer `sticky bottom-0` with `env(safe-area-inset-bottom)`; hide horizontal chips entirely.
3. Optional: swipe-back from thread to list (Capacitor gesture later).

### Capacitor / native notes

| Topic | Current | Launch recommendation |
| --- | --- | --- |
| Push | DB prefs + device registry only | Fan-out on new message; respect `mobile_push_preferences.messages`; deep link `/app/messages?channel=` |
| Keyboard | Web `Textarea` resize to 160px | `Keyboard.resize` / `visualViewport` padding on composer so last bubble stays visible |
| Badge | Bell uses `task_notifications` | Expose unread channel count on bottom nav **Messages** icon (aggregate `last_read_at`) |
| Background | 4s polling when visible | Prefer realtime; pause polling when app backgrounded (`App` state) |

---

## Permissions & data isolation (reviewed, no P0 found)

- Participant-scoped `SELECT` on `messages` (member of channel) in `20261104025858_feature_access_rls.sql` — good vs earlier company-wide policy in phase 5 migration (superseded).
- `deleteMessage` relies on RLS for moderate delete (`messagesRepository.ts` comment) — matches E2E delete-depth behavior.
- `listVisibleChannels` client-filters membership; RLS still required on `message_channels` queries.
- Storage paths for attachments use company-scoped buckets (phase 5 / 13 migrations); client uses signed URLs (`openSignedStorageUrl`).

---

## Suggested fix batches (for implementation runs)

| Batch | IDs | Theme |
| --- | --- | --- |
| A | M-P0-1, M-P1-5 | History pagination / correct window |
| B | M-P0-2, M-P1-4 | Responsive layout + design pass |
| C | M-P0-3, M-P1-1, M-P1-2 | Unread truth + navigation |
| D | M-P1-3 | Edit + search surfaces |
| E | M-P1-6, Capacitor | Push + keyboard |
| F | M-P2-* | Polish and dead-code cleanup |

**Migrations:** Only **propose** (e.g. `message_channels.latest_message_at` trigger, push fan-out table) in implementation PRs — do not apply from audit runs.

**Pricing:** No billing changes in scope; pack prices remain locked (Ops $59, Team $19, Insights $19, Stock $29).

---

## Open questions for owner

1. Should **staff** default keep `messages.send` (current contract), or should some FOH roles be read-only with manager broadcast only?
2. Are **group threads / replies** in v1, or is v1 strictly linear chat + reactions?
3. For native launch, is **push for every DM** acceptable, or digest / mentions-only?

---

## Progress log (audit run)

- **Shipped:** `docs/plans/messages-audit.md` + screenshots only.  
- **Blockers:** Two-session realtime E2E skipped (no recipient test account in agent env).  
- **Prove:** Playwright messages suite 10/11 (see Method).  
- **Questions:** Listed above; not guessed.