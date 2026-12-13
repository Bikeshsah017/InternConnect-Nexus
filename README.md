# InternConnect Nexus

**API-driven internship registration and management system**  
Bikesh Sah · Cognifyz IT Solutions Pvt. Ltd. · Full Stack Development Internship  
Level 3 — Advanced · Task 5 — API Integration and Front-End Interaction

Create a fictional applicant in the four-step registration wizard, then open the workspace to review the record, change its status and see the dashboard totals update. The browser, Express API and EJS fallback use one temporary store. A fresh server starts empty.

## Run locally

Use Node.js 22.13 or newer and npm. From the extracted project folder, run:

```sh
npm ci
npm start
```

Open [the application](http://127.0.0.1:3000/), [the management dashboard](http://127.0.0.1:3000/dashboard) or [the API reference](http://127.0.0.1:3000/api-docs). Stop the server with Ctrl+C in its terminal. To use another port in PowerShell, set `$env:PORT='3005'` before starting. Bootstrap, icons and Chart.js are served locally after installation.

## Task 5 requirement mapping

| Official requirement | Implementation | How to demonstrate it |
|---|---|---|
| Create server endpoints for CRUD | Express collection and item routes under `/api/v1/registrations` | Run the Postman collection from creation through deletion. |
| Connect a frontend to the application's own API | Shared Fetch service, asynchronous wizard, management dialogs | Open the browser's Network panel, submit the wizard and inspect the POST and its 201 response. |
| Fetch and display API data | Server-paged table, statistics cards and four Chart.js charts | Change a record to Approved. Inspect the PATCH, refreshed list and recalculated statistics. |

## Explore the application

| Page | What you can do |
|---|---|
| `/`, `/features`, `/about` | Explore the catalog, registration workflow and internship project. |
| `/registration`, `/dashboard/new` | Use the same four-step wizard with conditional course and domain fields, skill selection, live preview, progress, character count, review and a password-strength exercise. |
| `/dashboard` | See actual counts, recent registrations and a searchable table. |
| `/dashboard/registrations` | Search, filter, sort and page through records. Open a detail, edit, status or delete dialog. The edit dialog changes experience, weekly hours and skills. |
| `/dashboard/analytics` | Explore status, domain, experience and daily registration counts. Expand a chart's data table alternative to read its values. |
| `/dashboard/domains`, `/dashboard/settings` | Browse domain-specific skills, check API health and change the browser theme. |
| `/api-docs` | Copy endpoint URLs and example bodies, or download the Postman collection. |
| `/registrations`, `/success/:id` | Open the earlier server-rendered dashboard or a registration receipt. The HTML form fallback posts to `/submit`. |

The History API router loads page content without a full document reload. It updates titles, moves focus, handles Back and Forward, and disposes of page listeners and pending requests. Every named page also has an Express route for direct visits.

## Follow one request through the code

1. The wizard checks applicable fields using `public/js/rules.mjs`. It removes the password exercise fields, turns the selected skills into an array and sends JSON.
2. `public/js/apiService.js` calls the relative URL using Fetch. An async function returns a promise. Each `await` waits for the HTTP response or JSON parsing while the browser can still render the loading state.
3. `routes/apiRoutes.js` matches the HTTP method and path. The controller chooses the status, message and response data. The service checks the field allowlist, applies the shared validation rules and enforces unique emails.
4. The store assigns a UUID, readable display ID and timestamps. A successful POST returns the created record and a Location header. The browser opens its receipt. A duplicate returns a field error and the wizard focuses the email field.
5. The dashboard reads the collection and stats independently. Searching cancels stale list requests. After a mutation it refreshes the list and counts from the server. Opening analytics reads the same live stats, and chart instances are destroyed when the page closes.

**Stack.** HTML5, CSS3, Bootstrap 5, Bootstrap Icons, EJS, vanilla ES modules, DOM and History APIs, Fetch, async/await, Node.js, Express, JSON, Chart.js and npm. Tests use the Node test runner, native Fetch, headless Chrome and a Postman collection.

## REST API

Base path `/api/v1`. Collection URLs refer to groups of registrations. Item URLs identify one record using the UUID in `data.id`. The shorter `publicId` is for display and search.

| Method | Resource | Operation |
|---|---|---|
| GET | /registrations | Read a filtered, sorted page plus metadata. |
| POST | /registrations | Create a profile and return 201 with its server-assigned identity. |
| GET | /registrations/:id | Read the full record. |
| PUT | /registrations/:id | Replace all required editable profile fields. Omitted optional fields clear. An omitted status keeps its previous value. |
| PATCH | /registrations/:id | Merge permitted changes and validate the complete resulting record. |
| DELETE | /registrations/:id | Remove the record and return its UUID. |
| GET | /dashboard/stats | Read totals, status/domain/experience distributions, UTC date counts and recent registrations. |
| GET | /domains | Read domain names, descriptions and available skills. |
| GET | /health | Read API status, version and server timestamp. |

**Listing.** Use `search` for name, UUID, display ID or domain. Exact filters are `domain`, `experience`, `status` and `mode`. Use `sort=fullName|createdAt|updatedAt` and `order=asc|desc`. Page numbers start at 1. Page sizes are 5, 10, 20 or 50. The default is 10 records ordered newest first. A page past the end resolves to the last available page. An empty collection returns page 1 of 1 with total 0.

**Writing.** Send `Content-Type: application/json`. Use [the complete fictional example](docs/example-registration.json) for POST and PUT. Set graduation to the current year or one of the next eight. The domain catalog and form schema define valid options. A BSc applicant supplies a specialization and a valid semester. Full Stack Development additionally requires frontend framework, backend framework and database. AI requires language, ML experience and AI tools. Cloud requires a platform and interests. UI/UX requires design tools and experience. Domain changes must include applicable track fields and compatible skills.

PATCH accepts `domain`, applicable track fields, `experience`, `hours`, `skills` and `status`. The four demonstration statuses are Pending, Under Review, Approved and Rejected. Weekly hours must be an integer from 1 through 40. A status-only change can send:

```json
{"status":"Approved"}
```

An empty list and a duplicate-email response illustrate the response format:

```json
{"success":true,"message":"Registrations retrieved.","data":[],"metadata":{"page":1,"pages":1,"total":0,"size":10}}
```

```json
{"success":false,"message":"This email is already registered.","errors":{"email":"This email is already registered."}}
```

Successful reads, changes and deletion return 200. Creation returns 201. Invalid input or malformed JSON returns 400, missing resources 404, duplicate email 409, oversized requests 413 and unsupported media 415. Unexpected server errors return 500. API errors use JSON.

## Project structure and customization

| Location | Responsibility |
|---|---|
| `server.js` | Localhost listener, EJS configuration, assets, API and page routing |
| `routes/`, `controllers/` | Match incoming requests and translate service results into JSON or rendered HTML |
| `services/` | Registration operations, query validation and calculated dashboard statistics |
| `storage/registrationStore.js` | Shared in-memory Map, creation, duplicate checks, updates and deletion |
| `utils/` | Form schema, server validation, domain catalog and response helpers |
| `views/`, `views/partials/` | Page structure, shared wizard, navigation, documentation and responsive workspace |
| `public/js/` | Browser API calls, lifecycle, navigation, wizard, theme, management and charts |
| `public/css/` | Base design, workspace components, themes and responsive layouts |
| `tests/`, `docs/` | HTTP/browser regression checks, sample profile and Postman collection |

To add a domain, update the catalog and its skill choices in `public/js/rules.mjs`, then add conditional fields in `utils/validators.js` if needed. To change a statistic, start in `services/dashboardService.js` and follow its response field into `public/js/workspace.js`. For styling, start with `public/css/nexus.css` for Task 5 components.

## Testing

```sh
npm test
npm run test:browser
```

The HTTP suite starts isolated application processes or listeners. The browser suite creates a disposable Chrome profile and starts an isolated server. On Windows it looks for Chrome under Program Files. Elsewhere set `CHROME_PATH` to the Chrome or Chromium executable before running it.

| Verification performed | Result |
|---|---|
| Node HTTP, storage, validation, API and inherited regressions | 55 passed, 0 failed, 0 skipped |
| Headless Chrome end-to-end suite | Passed. Includes creation without reload, field-level duplicate feedback, loading state, receipt, dialogs, status counts, charts, search, filters, pagination and offline recovery. |
| Inherited browser behavior | Passed. Includes JavaScript-disabled submissions, draft handling, browser history, keyboard checks, theme persistence, console checks and nine viewport widths from 320 to 1920 pixels. |
| Postman collection via Newman | 11 requests and 11 status assertions passed, 0 failures. |

Manual verification remains for physical touch devices, screen-reader narration, non-Chromium browsers and importing through the Postman desktop UI. Screenshots below are placeholders for your own capture.

### Run the Postman collection

1. Start the application. In Postman choose **Import**, then select [InternConnect-Nexus.postman_collection.json](docs/InternConnect-Nexus.postman_collection.json).
2. The collection's `baseUrl` defaults to `http://127.0.0.1:3000/api/v1`. Adjust it if you changed the port. Use a fresh demo session or change the fictional email in both creation and replacement examples.
3. Run the collection in order. POST creates an applicant and saves the returned UUID to `registrationId`. GET reads it. PUT replaces the profile. PATCH changes review status, then a second PATCH demonstrates validation failure.
4. Inspect the statistics before DELETE. DELETE removes the sample and the final GET confirms 404. Use the Collection Runner to inspect each expected status. To keep a sample for a presentation, stop before DELETE.

## Privacy and limits

Use fictional profiles and invented password-exercise strings only. The Fetch submission excludes both password fields. The legacy HTML fallback validates them transiently and discards them. Both paths store validated profile fields only. Views escape submitted text, client rendering uses DOM text nodes, and API writes have size limits and field allowlists.

The server binds to 127.0.0.1. Anyone able to reach that local service can operate its demo records. Keep it local. The in-memory store clears on restart and belongs to a single server process. Analytics describe the registrations currently held there, including counts grouped by creation date. Removing a record also removes its contribution. Theme preference persists in browser storage. Statuses represent an educational review exercise.

## Screenshots

| Capture to add | Suggested view |
|---|---|
| Registration wizard | A fictional profile with domain-specific skills and live preview |
| Management workspace | Two different review statuses and the edit dialog |
| Analytics | A populated chart view in the preferred theme |

## Two-minute demonstration script

| Time | On screen | Suggested narration |
|---|---|---|
| 0:00–0:15 | Home, then Dashboard | “This is InternConnect Nexus, my Cognifyz Task 5 submission. The dashboard reads registrations from an Express API running on my computer.” |
| 0:15–0:45 | Complete a fictional wizard profile, with the Network panel open | “The selected domain controls the skill choices. The browser validates each step. On submit, Fetch sends JSON and the server returns 201 with a UUID.” |
| 0:45–1:10 | Receipt, records table, View, Edit and Status | “The same record appears in the dashboard. I can fetch its details, edit weekly hours and move its simulated review status to Approved.” |
| 1:10–1:30 | Filter the table, then open Analytics | “The server performs search, sorting and pagination. Chart.js renders distributions from the stored records. The approved count now includes my change.” |
| 1:30–1:48 | Show API documentation and the Postman collection | “Each route returns a consistent JSON envelope. A duplicate email returns 409 and invalid input returns field errors.” |
| 1:48–2:00 | Cancel deletion, then confirm if desired | “Deletion requires confirmation. The list and statistics refresh from the API. All demo records clear when the server restarts.” |

## Share the submission

For GitHub, create an empty repository under your account. From a standalone copy of this Task 5 folder, initialize Git, inspect the staged file list and commit the source. Replace `YOUR-REPOSITORY-URL` with the URL of your empty repository before pushing.

```sh
git init -b main
git add .
git status --short
git commit -m "Implement Task 5 API-driven internship registration"
git remote add origin YOUR-REPOSITORY-URL
git push -u origin main
```

For a ZIP submission, include the source, views, public assets, tests, docs, package files, README and .gitignore. The following PowerShell command lists the deliverables explicitly and omits dependencies and Git history. Run it in the Task 5 folder and use a fresh output filename.

```powershell
Compress-Archive -Path controllers,docs,public,routes,services,storage,tests,utils,views,server.js,package.json,package-lock.json,README.md,.gitignore -DestinationPath InternConnect-Nexus-Task5.zip
```

Extract the ZIP into a fresh folder and use the same install, start and test commands above.

## Learning outcomes and future work

The implementation demonstrates how HTTP methods describe operations, why validation also belongs on the server, how a shared service keeps EJS and JSON workflows consistent, and how abortable requests keep a rapidly changing search view current. A later internship task can introduce durable storage and authenticated access.

**Author** — Bikesh Sah
