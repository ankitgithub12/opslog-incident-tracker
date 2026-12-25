# Code0 activity log

Record only what Code0 actually did, including suggestions you rejected. Then copy a summary into the README.

The first version of OpsLog was written with Claude, not Code0. The activities below are real gaps in the project, so the Code0 work is genuine and useful. Do at least three.

## 1. API and security: limit login attempts

- **Prompt idea:** "Add rate limiting to POST /api/auth/login so repeated failed logins from one address are blocked for a while. Follow the existing middleware and error format, and add tests."
- **Check:** the limit triggers, the error has the usual shape, a successful login still works, and the other tests still pass.

- **Prompt used:**
- **What Code0 produced:**
- **What I changed and why:**
- **How I verified it:**
- **Outcome:**
- **Screenshot:**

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
