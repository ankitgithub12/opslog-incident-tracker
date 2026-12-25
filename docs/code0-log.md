# Code0 activity log

The first version of OpsLog was written with Claude, not Code0. Code0 was then used for the three activities below. Claude drafted the prompts, reviewed the results and helped write this log.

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

## 2. Understanding and review: simultaneous updates

Code0 ran with GitHub Copilot on 25 December 2026. OpenRouter's free requests had run out.

- **Prompt used:** Asked Code0 to explain what happens when two people change the same incident at once, whether any change can be lost, and the smallest fix. It was told to name the function and line for each claim, and not to change files.
- **What Code0 produced:** It explained that each change and its timeline entry are saved in one conditional write, so the second of two clashing changes gets a 409 error. It named a comment sent while the incident is being closed as the most important problem.
- **How it was verified (with Claude):** Against a real MongoDB:
  - 30 pairs of simultaneous assignments: one succeeded and one got a 409 every time.
  - 60 comments sent while the incident was being closed: 33 were saved before the close and 27 got a 409. No comment appeared after the close.
- **What Code0 got wrong or missed:**
  - It gave a status called "acknowledged". OpsLog has no such status; the next one is "investigating".
  - It said the comment is "silently rejected". The page does show an error.
  - It suggested adding the comment to a reopened incident, but incidents can't be reopened.
  - It missed that someone with an out-of-date page can replace a newer assignee without a warning, because the API compares with the data at the time of the request, not with what the person saw. The timeline still records both changes. This is now a known limitation in the README.
- **What was changed and why (with Claude):** Following up the comment problem showed a real bug on the page. If someone else closed the incident first, the comment box disappeared and the typed text was lost. The page now shows the unsaved text so it can be copied. A test for this failed before the fix and passes now.
- **Outcome:** The main explanation was correct and led to a real fix. The suggested fix was not used.
- **Screenshots:** [answer, part 1](screenshots/code0/review-1.jpg), [part 2](screenshots/code0/review-2.jpg), [part 3](screenshots/code0/review-3.jpg)

## 3. Testing and debugging: the Services page

Code0 ran with GitHub Copilot on 25 December 2026.

- **Prompt used:** Asked for tests for adding, renaming and deactivating a service, and for a duplicate name error, in the style of the existing page tests. It was told to list what the tests don't cover.
- **What Code0 produced:** `client/src/pages/Services.test.jsx` with four tests, and a clear list of what they leave out. It was told not to run them. **All four failed** when they were run.
- **What was changed and why (with Claude):** The page was correct. The tests had three mistakes:
  - Adding and deactivating: the updated list was prepared after the click, so the page had already loaded the old one. It is now prepared before the click. The rename test had the same mistake.
  - Renaming: the page has two "Name" boxes, one for editing and one for adding. The test now looks inside the list.
  - Duplicate name: the test used an invented error reply, with the same message twice. It now uses the reply the API really sends.
- **How it was verified (with Claude):** All 44 React tests pass. The page was then broken on purpose in three ways (no name error, wrong active value, list not reloaded), and the tests caught each one.
- **Not covered:** Reactivating a service, cancelling an edit, and errors other than a duplicate name.
- **Outcome:** The structure and scenarios were kept, and all four tests were repaired.
- **Screenshots:** [prompt](screenshots/code0/services-tests-prompt.jpg), [result](screenshots/code0/services-tests-result.jpg)
