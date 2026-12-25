# Code0 activity log

Record only what Code0 actually did, including suggestions you rejected. Then copy a summary into the README.

The first version of OpsLog was written with Claude, not Code0. The activities below are real gaps in the project, so the Code0 work is genuine and useful. Do at least three.

## 1. API and security: limit login attempts

- **Prompt idea:** "Add rate limiting to POST /api/auth/login so repeated failed logins from one address are blocked for a while. Follow the existing middleware and error format, and add tests."
- **Check:** the limit triggers, the error has the usual shape, a successful login still works, and the other tests still pass.

Code0 ran on OpenRouter's free models (Auto) on 25 December 2026.

- **Prompt used:** A detailed prompt drafted with Claude and sent through Code0. It named the files to read, the limit (5 failed logins in 15 minutes for each IP address), the error format and three tests to add. It also said not to weaken existing tests.
- **What Code0 produced:** `server/src/middleware/loginLimiter.js`, the change to `authRoutes.js` and three tests. It ran out of free requests (50 of 50) before giving its summary, so it never listed its limitations.
- **What was kept:** The limiter exactly as Code0 wrote it, apart from a missing newline at the end of the file.
- **What was changed and why (with Claude):**
  - Restored an existing login test. Code0 had removed its check that spaces and capital letters in an email are accepted, although the prompt said not to weaken tests.
  - Rewrote the "successful logins don't count" test. It logged in only once, so it passed even when successful logins were counted.
  - Removed test helpers that Code0 had copied, and put an import in order.
- **How it was verified (with Claude):**
  - All 76 API tests pass.
  - With the limiter changed on purpose to count successful logins, Code0's tests still passed. The rewritten test fails, as it should.
  - On the running API, the sixth wrong password returned 429, the correct password was then blocked too, and 7 successful logins and 7 invalid requests were not counted.
- **Limitations found:**
  - The limiter counts each login when it arrives and removes it if it succeeds. In a test of 8 correct logins at the same moment from one address, 3 were blocked. This was kept because counting only afterwards would let an attacker send many guesses at once.
  - Counts are kept in memory, so they reset when the server restarts and are not shared between servers.
  - People who share an address, such as an office, share one limit. Behind a proxy, Express's `trust proxy` setting would be needed.
- **Outcome:** Accepted after fixing the tests.
- **Screenshots:** [prompt, part 1](screenshots/code0/login-limit-prompt-1.jpg), [prompt, part 2](screenshots/code0/login-limit-prompt-2.jpg), [code](screenshots/code0/login-limit-code.jpg), [where it stopped](screenshots/code0/login-limit-stopped.jpg)

## 2. Full-stack feature: sort incidents

- **Prompt idea:** "Let people sort the incident list by newest, oldest or most severe. Add a validated `sort` option to GET /api/incidents and a menu on the list page that keeps its value in the URL."
- **Check:** an invalid value returns 400, paging still works with each order, and refresh keeps the choice.

- **Prompt used:**
- **What Code0 produced:**
- **What I changed and why:**
- **How I verified it:**
- **Outcome:**
- **Screenshot:**

## 3. Testing: the Services page

- **Prompt idea:** "Write tests for client/src/pages/Services.jsx covering adding, editing and deactivating a service, and a duplicate name error. Follow the style of pages.test.jsx."
- **Check:** break the page on purpose and confirm that a test fails.

- **Prompt used:**
- **What Code0 produced:**
- **What I changed and why:**
- **How I verified it:**
- **Outcome:**
- **Screenshot:**

## 4. Understanding and review: simultaneous updates

- **Prompt idea:** "Explain how server/src/services/incidentService.js handles two people changing an incident at once. Is there any case it misses?"
- **Check:** compare the answer with the code and tests. Note anything it got wrong.

- **Prompt used:**
- **What Code0 produced:**
- **What I changed and why:**
- **How I verified it:**
- **Outcome:**
- **Screenshot:**
