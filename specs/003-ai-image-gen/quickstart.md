# Quickstart: AI Image Generation Integration Scenarios

**Feature**: 003-ai-image-gen | **Date**: 2026-03-06

---

## Scenario 1: Basic Image Generation (Happy Path)

Tests: FR-001, FR-002, FR-003, FR-004, FR-005, FR-007, FR-008, SC-001

**Steps**:
1. Authenticate: `POST /api/v1/auth/login` → receive access token
2. Load form data in parallel:
   - `GET /api/v1/ai/styles` → styles list
   - `GET /api/v1/ai/sizes` → sizes list
3. Submit generation:
   ```
   POST /api/v1/ai/generate
   { "prompt": "Neon city skyline at night", "style": "neon", "size": "1080x1920", "provider": "gemini" }
   ```
4. **Expected**: 200 OK with `data.cloudinaryUrl` populated; `data.cached: false`
5. Verify image URL loads in browser (permanent Cloudinary URL)

---

## Scenario 2: Cache Hit (Duplicate Request within 5 Minutes)

Tests: FR-009, SC-002

**Steps**:
1. Submit generation request (Scenario 1 step 3) — first call
2. Wait 0 seconds, submit identical request again
3. **Expected**: second response returns in <500ms with `data.cached: true` and the same `cloudinaryUrl`
4. Wait 5 minutes 1 second, submit again
5. **Expected**: third response has `data.cached: false` (cache expired)

---

## Scenario 3: Form Validation Errors

Tests: FR-002, SC-003

**Steps**:
```
POST /api/v1/ai/generate
{ "prompt": "", "style": "neon", "size": "1080x1920", "provider": "gemini" }
```
**Expected**: 422 Unprocessable Entity with per-field error for empty prompt

```
POST /api/v1/ai/generate
{ "prompt": "A" * 501, "style": "neon", "size": "1080x1920", "provider": "gemini" }
```
**Expected**: 422 with prompt max-length error

---

## Scenario 4: Daily Quota Enforcement

Tests: FR-024, FR-025, FR-026, SC-007

**Steps**:
1. Manually set Redis key `quota:generate:{userId}:{today}` to `49` (one below limit)
2. Submit a generation request
3. **Expected**: 200 OK; `quota.used` = 50; response includes warning header or quota endpoint returns `warning: true`
4. Submit another generation request
5. **Expected**: 429 Too Many Requests with `data.resetsAt` = midnight tonight

---

## Scenario 5: Save Generated Image to App

Tests: US2, FR-011, FR-012, FR-019, SC-004

**Prerequisites**: App and Category exist in the DB

**Steps**:
1. Generate an image (Scenario 1)
2. Note the `id` from the response
3. `POST /api/v1/content/images`
   ```json
   {
     "generatedImageId": "<id from step 2>",
     "appId": "<existing app UUID>",
     "categoryId": "<existing category UUID>",
     "topRated": true
   }
   ```
4. **Expected**: 201 Created; verify content library now includes the Cloudinary URL
5. Navigate away and return; verify URL is still accessible (no session dependency)

---

## Scenario 6: Generation History

Tests: US4, FR-020, FR-021, FR-022, FR-023

**Steps**:
1. Generate 3 images with different prompts (Scenarios 1–3)
2. `GET /api/v1/ai/history?page=1&limit=10`
3. **Expected**: returns 3 items with `prompt`, `style`, `size`, `provider`, `createdAt`, `cloudinaryUrl`
4. Verify items are ordered by `createdAt DESC` (most recent first)

**Empty state**:
1. Clear `generated_images` table for test user
2. `GET /api/v1/ai/history`
3. **Expected**: `data.items = []`, `data.total = 0`

---

## Scenario 7: AI Provider Error Handling

Tests: FR-014, SC-006

**Steps** (mock or use a deliberately bad prompt):
1. Submit a prompt that triggers Gemini's safety filter (e.g., an explicitly blocked topic)
2. **Expected**: 400 with `message` containing "content policy" or similar; no image stored in DB
3. Shut down network connectivity to Gemini endpoint (or use invalid API key)
4. **Expected**: 502 with `message` containing "AI provider error"; error toast shown on frontend within 3 seconds

---

## Scenario 8: Cloudinary Upload Failure

Tests: Edge case — Cloudinary failure after successful generation

**Steps** (requires mocking Cloudinary in tests):
1. Mock Cloudinary to throw an error
2. Submit generation request
3. **Expected**: 502 with message "Image upload failed"; no record inserted in `generated_images` table

---

## Environment Setup for Testing

```bash
# .env additions required
GEMINI_API_KEY=AIzaSyBzOpQWrg...   # AI Studio key
CLOUDINARY_CLOUD_NAME=dyjfsieex
CLOUDINARY_API_KEY=872389178932126
CLOUDINARY_API_SECRET=vHPJVUJa1-0bkTcx6J2bRe5yczI
CLOUDINARY_UPLOAD_PRESET=ANDREW_STUDIO
```

> **Security note**: These values must NEVER be committed to source control. Add all `CLOUDINARY_*` and `GEMINI_*` keys to `.gitignore` patterns. Use `.env.example` with placeholder values only.

