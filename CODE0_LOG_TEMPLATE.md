# Code0 AI Usage & Verification Log

Use this template to document each of the 5 required tasks before submitting your repository. Remember to review every line of code in the referenced files so you can explain the design decisions clearly during technical review.

---

## Task 1: Designing the Mongoose Schemas
- **Files Reviewed:** `server/src/models/User.js`, `server/src/models/Incident.js`
- **Prompt Used:** *(Record your prompt)*
- **What Was Produced:** Normalized `User` model with `role` enum (`admin`, `engineer`) and `Incident` model with embedded `timeline` subdocuments, `status`/`severity` enums, `resolvedAt` timestamp, and compound indexes.
- **What I Checked / Corrected:**
  - Verified `passwordHash` uses `select: false` so hashed passwords are never accidentally leaked in API responses.
  - Added compound index `{ status: 1, severity: 1, createdAt: -1 }` to support filtered list queries and dashboard severity counts efficiently.
  - Confirmed `assignee` and `createdBy` reference `User` ObjectIds cleanly.
- **Result:** Clean, indexed schemas ready for MongoDB Atlas.

---

## Task 2: Generating the Incident APIs
- **Files Reviewed:** `server/src/services/incident.service.js`, `server/src/controllers/incident.controller.js`, `server/src/routes/incident.routes.js`, `server/src/validators/incident.validator.js`
- **Prompt Used:** *(Record your prompt)*
- **What Was Produced:** Layered CRUD endpoints, state machine transition validator (`open → investigating → resolved`), timeline update endpoint, pagination/filtering, and `$facet` dashboard stats endpoint.
- **What I Checked / Corrected:**
  - Placed `GET /api/incidents/stats` *above* `GET /api/incidents/:id` so Express does not treat `"stats"` as an `:id` parameter.
  - Escaped regex characters in search queries to prevent ReDoS errors.
  - Enforced `rootCause` requirement when moving an incident to `resolved` and blocked invalid status jumps with HTTP `400`.
  - Restricted `DELETE /api/incidents/:id` to `admin` role via `authorize('admin')`.
- **Result:** All endpoints validated with Zod and cleanly separated into routes/controllers/services.

---

## Task 3: Building the React Form and List Components
- **Files Reviewed:** `client/src/components/IncidentFormModal.jsx`, `client/src/components/IncidentFilters.jsx`, `client/src/pages/IncidentsPage.jsx`, `client/src/pages/IncidentDetailPage.jsx`
- **Prompt Used:** *(Record your prompt)*
- **What Was Produced:** Modal form for creating/editing incidents, debounced search & filter controls, paginated incident table, and detail page with workflow action buttons and timeline feed.
- **What I Checked / Corrected:**
  - Added `300ms` debounce on search input and `AbortController` in `useEffect` to avoid stale results when rapidly switching filters.
  - Reset pagination to page `1` whenever filters or search terms change.
  - Hid the Delete button in the UI for `engineer` accounts while keeping backend RBAC enforcement intact.
- **Result:** Responsive, fast UI synced cleanly with backend validation rules.

---

## Task 4: Debugging an Authentication or CORS Error
- **Files Reviewed:** `server/src/app.js`, `server/src/middleware/auth.middleware.js`, `client/src/api/axios.js`
- **Prompt Used:** *(Record your prompt)*
- **What Was Produced:** CORS allowlist configuration, Bearer token extraction middleware, and Axios request/response interceptors.
- **What I Checked / Corrected:**
  - Configured `cors()` with explicit `origin` allowlist (`CLIENT_URL`) and allowed `Authorization` and `Content-Type` headers so preflight `OPTIONS` requests succeed between Vite (`:5173`) and Express (`:5000`).
  - Added a 401 Axios response interceptor to clear expired tokens and redirect cleanly without infinite reload loops on `/login`.
- **Result:** Seamless cross-origin JWT authentication across local dev and production deployments.

---

## Task 5: Writing API Tests
- **Files Reviewed:** `server/tests/setup.js`, `server/tests/auth.test.js`, `server/tests/incident.test.js`
- **Prompt Used:** *(Record your prompt)*
- **What Was Produced:** Jest + Supertest integration tests backed by `mongodb-memory-server`.
- **What I Checked / Corrected:**
  - Verified tests clean collections between runs so test cases remain independent.
  - Added explicit negative test cases: blocking `open → resolved` jump (`400`), blocking `resolved → open` jump (`400`), blocking `engineer` from deleting incidents (`403`), and verifying MTTR average calculation in `/api/incidents/stats`.
- **Result:** Full automated test suite passing with `npm test`.
