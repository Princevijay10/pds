# PDS Social Automation — Implementation Plan

## Locked product decisions

- Platforms: the connected Instagram professional account and its linked Facebook Page.
- Formats: single-image posts, multi-image carousels, and Reels.
- Approval: mandatory human preview and approval. Drafts must never publish automatically.
- Schedule: editable in the PDS Admin panel, stored and interpreted in `Asia/Kolkata` (IST). No fixed daily time is hardcoded.
- Publishing: after approval, queue the content for its selected scheduled time; both platforms are selected by default, with separate platform results.
- Cost target: ₹0/month using existing services and free tiers where feasible. No promise of unlimited AI generation, storage, bandwidth or compute.
- WhatsApp: explicitly out of scope. No WhatsApp API, message sending, WhatsApp scheduler, credentials, routes or UI.

## Repository findings

The existing backend is an ES-module Express application using MongoDB/Mongoose, Cloudinary and cookie-based admin authentication. The existing admin shell is in React and has room for a Social Media Manager navigation area.

The previous daily automation was not a PDS social publisher: it generated an Indian-occasion SVG poster and sent it through WhatsApp. Its route, service, model and environment settings were unrelated to the required Instagram/Facebook workflow.

This branch removes the legacy automation route from the Express app, removes WhatsApp variables from `server/.env.example`, and deletes the old WhatsApp/daily-poster implementation files. It intentionally does not modify production deployment settings, Meta credentials, user records or the `main` branch.

## Proposed architecture

### Backend modules

```text
server/src/
  models/
    SocialPost.js
    SocialAccount.js
    SocialPublishAttempt.js
    SocialSettings.js
  routes/
    socialRoutes.js
    metaOAuthRoutes.js
  services/
    socialContentService.js
    metaOAuthService.js
    metaInstagramService.js
    metaFacebookService.js
    socialPublishingService.js
    tokenVault.js
  jobs/
    publishDuePosts.js
```

Reuse the existing admin authentication middleware (`protect`, `adminOnly`), MongoDB connection and Cloudinary integration. Do not store Meta tokens in browser storage or expose them to the React client.

### Suggested data model

- **SocialPost**: title, content type, media assets, caption, hashtags, alt text, selected platforms, scheduledAtUtc, timezone, approval state, createdBy, approvedBy, approvedAt, revision number.
- **SocialAccount**: platform, account/page ID, display name, token ciphertext, token expiry/last validated time, granted scopes, connection state.
- **SocialPublishAttempt**: post ID, platform, attempt number, state, request correlation data, external media/post ID, permalink, error code/message, timestamps.
- **SocialSettings**: timezone (default `Asia/Kolkata`), configurable daily publish time, default platforms, approval-required flag (must remain true).

Keep platform state independent. A successful Instagram publish must not mark Facebook as successful. Use a unique idempotency key per post revision and platform to prevent duplicate publishing on retries.

### Approval state machine

```text
draft -> pending_approval -> approved -> scheduled -> publishing -> published
                    |                          |              |
                    +-> rejected                |              +-> partial / failed
                                               +-> cancelled
```

Only an admin approval action may transition `pending_approval` to `approved`. Editing a previously approved post creates a new revision and returns it to `pending_approval`. A rejected post cannot enter the publishing queue.

The preview screen must show the actual image/video, caption, hashtags, selected platforms, scheduled IST time and format-specific validation. Approval is an explicit action; it is not implied by saving a draft.

### Meta account connection

1. Create/configure a Meta developer app owned by the PDS account.
2. Connect the Instagram professional account and the linked Facebook Page through the supported Meta login flow.
3. Request only permissions needed for account discovery and publishing. Confirm exact scopes against the selected Meta login product and app review requirements before production.
4. Implement OAuth state validation, redirect URI allow-listing, token exchange, token expiry tracking and disconnect/revoke handling.
5. Encrypt tokens at rest using authenticated encryption (AES-256-GCM) with a dedicated server secret stored only in Render environment variables. Never log tokens.
6. Display connection health and granted permissions in Admin > Social Media > Accounts.

Required setup values will be added to Render only after the Meta app is configured. Never commit real secrets:
- META_APP_ID
- META_APP_SECRET
- META_GRAPH_API_VERSION
- META_REDIRECT_URI
- META_TOKEN_ENCRYPTION_KEY

The Graph API version must be configured centrally and reviewed before upgrades; do not scatter version strings across services.

### Publishing adapters

**Instagram**
- Single image: create a media container, poll its processing state when required, then publish it.
- Carousel: create child containers, create the carousel container, verify readiness, then publish.
- Reel: create a REELS container using a publicly reachable Cloudinary video URL, poll processing status, then publish.
- Persist the returned Instagram media ID and permalink where available.

**Facebook Page**
- Photo posts: use the Page photos publishing flow.
- Multi-photo carousel-style posts: use the supported Page multi-photo attachment flow and verify ordering.
- Reels/video: use the Page video/Reels publishing flow supported by the selected Graph API version.
- Persist the returned Page post/video ID and permalink where available.

Do not assume Instagram and Facebook use identical endpoints or have identical media constraints. Validate aspect ratio, duration, file type, size and caption limits per platform before approval and again before publish.

### Scheduler and reliability

- Store scheduled times in UTC and retain the IANA timezone `Asia/Kolkata` for display and recurring schedule calculations.
- The Admin Settings screen controls the daily publish time; changing it affects future generated schedules only, not already approved posts unless the admin explicitly reschedules them.
- A lightweight dispatcher claims due jobs atomically, creates platform-specific attempts and invokes each adapter independently.
- Use a database lease/lock and idempotency key so two scheduler invocations cannot publish the same platform target twice.
- Retry only transient errors with bounded exponential backoff. Do not automatically retry permission, validation, expired-token or media-format errors without admin intervention.
- Do not rely on an in-process timer on a sleeping Render free instance. Evaluate a free external cron trigger (for example a Cloudflare Worker Cron Trigger) calling a protected dispatch endpoint, or another verified free scheduler. Confirm current free-tier limits before choosing.
- Keep a manual “Process due queue” admin action for controlled testing and recovery.

### Admin UI

Add a Social Media section to the existing admin navigation:
- Overview: connected accounts, drafts awaiting approval, scheduled items, recent publish outcomes.
- Content calendar: day/week views and editable schedule.
- Create content: upload media, select post/carousel/reel, write platform-specific captions, select both platforms by default.
- Approval queue: preview, edit, approve, reject.
- Publishing queue: per-platform state, retry when safe, cancel/reschedule.
- Accounts: connect/disconnect Instagram and Facebook, token health and permissions.
- Settings: timezone fixed to IST initially; daily publish time editable by admin.

## Delivery phases and acceptance criteria

### Phase 0 — Legacy WhatsApp removal (this branch)
- [x] Remove `/api/automation` route mount.
- [x] Remove WhatsApp credentials from the example environment file.
- [x] Delete legacy WhatsApp and daily occasion-poster route/service/model files.
- [ ] Search the complete repository for any remaining WhatsApp references, workflows, secrets documentation or UI and remove only confirmed obsolete references.
- [ ] Run server and client CI.

### Phase 1 — Meta prerequisites
- [ ] Confirm the Instagram account is Professional (Business or Creator) and linked to the correct Facebook Page.
- [ ] Create/configure Meta developer app and OAuth redirect URI.
- [ ] Verify app roles, permissions, access level and app review requirements.
- [ ] Complete a development-mode connection test.

### Phase 2 — Secure account connection
- [ ] OAuth connect/callback/disconnect routes with CSRF state checks.
- [ ] Encrypted token storage and expiry/health tracking.
- [ ] Account connection UI.
- Acceptance: admin can connect and disconnect both accounts without tokens entering client-side storage or logs.

### Phase 3 — Drafts, preview and approval
- [ ] Models, validation, media upload integration and content CRUD.
- [ ] Approval state machine and audit trail.
- [ ] Admin preview and calendar UI.
- Acceptance: no API or scheduler path can publish a draft or unapproved revision.

### Phase 4 — Publishing adapters
- [ ] Instagram single image.
- [ ] Facebook single photo.
- [ ] Instagram carousel and Facebook multi-photo post.
- [ ] Instagram Reel and Facebook Reel/video.
- Acceptance: each format is tested separately on a controlled test post, with platform-specific IDs and errors recorded.

### Phase 5 — Scheduler and operations
- [ ] Configurable daily IST schedule.
- [ ] Atomic queue claims, idempotency and safe retry policy.
- [ ] Scheduler trigger, monitoring and manual recovery.
- Acceptance: an approved test item publishes once per selected platform; partial failure is represented accurately and never causes a duplicate retry on the successful platform.

### Phase 6 — Production rollout
- [ ] Configure Render environment variables and Meta app production settings.
- [ ] Verify domain, OAuth callback, Cloudinary public media delivery and token health.
- [ ] Start with admin-triggered test posts, then enable scheduled publishing.
- [ ] Review cost/quota dashboard monthly.

## Risks and constraints

- Meta permissions, app mode, review requirements and API versions can change. Verify them in the current Meta developer dashboard before production.
- Instagram publishing requires media to be fetchable by Meta from a public URL during processing. Keep approved media URLs stable until processing completes.
- Free tiers have quotas and can change. AI generation, video storage/egress and reliable scheduling may exceed ₹0 if usage grows.
- Render free instances may sleep; an in-process scheduler is not a reliable production clock.
- The code branch does not contain or assume any real Meta app credentials. Account connection and publishing cannot be completed until the owner configures the Meta app and grants access.

## Definition of done

The feature is complete only when a human-approved post can be scheduled at an admin-configured IST time, published through official Meta APIs to both selected accounts, tracked independently for each platform, safely retried without duplicates, and reviewed in the PDS Admin panel. WhatsApp remains absent from the product.
