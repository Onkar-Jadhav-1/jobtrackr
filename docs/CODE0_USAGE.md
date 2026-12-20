# Code0 usage log: JobTrackr

The assessment asks for **3–5 development activities** where Code0 was used, each covering *how it helped*, *what you independently verified*, and *the final outcome*. Fill this in **as you actually use Code0**: write down the prompt you gave and what it answered, and take a screenshot of the Code0 panel for each activity. Reviewers will ask you about these, so they need to be real.

Install the extension: <https://marketplace.visualstudio.com/items?itemName=frigga.code0>

---

## Template (copy once per activity)

### Activity N: \<short title\>

- **Area:** understanding, component, API, database, debugging, refactoring, or testing
- **File(s):** `path/to/file.js`
- **What I asked Code0:** paste or paraphrase your prompt
- **What Code0 suggested:** a short summary, or a screenshot at `docs/screenshots/code0-N.png`
- **What I verified myself:** tests run, manual steps, docs checked, edge cases tried
- **What I changed or rejected:** where the suggestion was wrong, incomplete, or didn't fit the codebase
- **Outcome:** the final result, with a commit link if you have one

---

## Suggested activities for this codebase

Pick 3–5 that you actually do with Code0. Each one maps to a real part of the project that you should be able to explain.

1. **Understanding the request flow.** Ask Code0 to explain how a `PATCH /api/applications/:id` request travels through `routes → protect → validate → controller → service → model → errorHandler`. Verify it by stepping through with breakpoints or `console.log`, and confirm what happens when the id belongs to another user (expected: 404).

2. **API creation and validation.** Ask Code0 to help write or review the Zod schemas in `server/src/validators/applicationSchemas.js`, for example how to accept `""` or `null` to clear a date. Verify with the "validates required fields, URLs and dates" test, and by sending bad payloads from Postman or curl.

3. **Database integration.** Ask Code0 to write or explain the stats aggregation in `services/applicationService.js` (`$match` + `$group` by status), and which indexes the list queries need. Verify the counts against seeded data and inspect the query plan with `.explain()`.

4. **Debugging.** Find a real bug you hit, or reproduce one of these:
   - The follow-up-before-applied check didn't run when only `appliedOn` was updated, because Mongoose path validators only run on modified paths. The fix was the `pre('validate')` hook.
   - Dates showed a day early in western timezones. The fix was formatting date-only values in UTC.

   Ask Code0 to explain the cause, then verify the fix with the partial-update test.

5. **Component development and refactoring.** Ask Code0 to refactor the repeated label/input/error markup into the reusable `FormField` component (a render prop that passes `id` and the aria attributes), or to extract the `useApplication` hook from the detail and edit pages. Verify the forms still show errors, and that `ApplicationForm.test.jsx` passes.

6. **Testing.** Ask Code0 to propose extra test cases for the user-isolation or overdue-filter logic, review them, and keep the ones that test real behaviour. Verify they fail when you deliberately break the code.

---

## Activities

### Activity 1: …

### Activity 2: …

### Activity 3: …
