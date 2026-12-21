# CampusFix – Test Report

This report lists the automated tests for **CampusFix (Campus Complaint and Maintenance Management System)** and their results.

## How to run the tests

```bash
npm install     # once
npm test        # runs the API tests (server) and then the React form tests (client)
```

| Part | Tool | Files | What is tested |
|---|---|---|---|
| API (server) | Vitest + Supertest | `server/tests/auth.test.js`, `complaints.test.js`, `admin.test.js` | REST endpoints, validation, sessions, role checks, summary numbers |
| Forms (client) | Vitest + React Testing Library + jsdom | `client/src/tests/LoginPage.test.jsx`, `SubmitComplaint.test.jsx` | Login form and Submit Complaint form as a user would use them |

- **API tests** start the real Express app with a fresh **in-memory SQLite database** that has the same demo data as `npm run seed`. They never touch `campusfix.db`.
- **Form tests** render the real React pages in a simulated browser and replace the server with a fake `fetch`, so they need no running server.

## Summary

| Total tests | Positive | Negative | Passed | Failed |
|---|---|---|---|---|
| **22** | 8 | 14 | **22** | 0 |

Test run: 21 Dec 2026 · Windows 11 · Node.js 24.18.0 · Vitest 5.1.2.

## Test cases

**Default accounts used in the steps:**

| Role | Email | Password |
|---|---|---|
| Admin | admin@campusfix.local | Admin@123 |
| Student | sara@campusfix.local | Student@123 |
| Student | ali@campusfix.local | Student@123 |

### Module 1 – User Authentication

| Test ID | Description | Steps | Input | Expected Result | Actual Result | Pass/Fail |
|---|---|---|---|---|---|---|
| T01 | Admin login with correct details | POST `/api/auth/login` | Admin email and password | 200; user details with role `admin`, no password hash; `campusfix.sid` cookie with `HttpOnly` | 200, admin user returned without the hash, HttpOnly session cookie set | Pass |
| T02 | Login with wrong password (negative) | POST `/api/auth/login` | sara@campusfix.local / `WrongPassword1` | 401, "Invalid email or password.", no cookie | 401 with that message, no cookie | Pass |
| T02b | Empty login form (negative) | POST `/api/auth/login` with an empty body | `{}` | 400 with "Email is required." and "Password is required." | 400 with both field messages | Pass |
| T03 | Registration with invalid details (negative) | POST `/api/auth/register` | Name `A`, email `not-an-email`, password `123`, confirm `456` | 400 with a message for all 4 fields; no user created | 400 with 4 field messages; still 3 users | Pass |
| T03b | Register a student, then the same email again | 1. POST register with valid details 2. Read the stored hash 3. POST register again with the email in capitals | Name "New Student", email new.student@campusfix.local, password `Password123` | 201 with role `student`; password stored as a bcrypt hash; second attempt gets 409 "An account with this email already exists." | 201 student; bcrypt hash stored; duplicate gets 409 | Pass |
| T07 | Protected route without a session, and after logout (negative) | 1. GET `/api/complaints/mine` without logging in 2. Log in as Sara 3. Log out 4. GET `/api/auth/me` | No cookie, then Sara's session | 401 "Please log in to continue." before login and after logout | 401, 200, 200, 401 | Pass |

### Module 2 – Complaint Management

| Test ID | Description | Steps | Input | Expected Result | Actual Result | Pass/Fail |
|---|---|---|---|---|---|---|
| T04 | Student submits a complaint | 1. Log in as Sara 2. POST `/api/complaints` 3. GET `/api/complaints/mine` | Electricity, "Corridor light flickering", "Block D, Ground Floor", description | 201; status `Pending`; 1 history entry (none → Pending); listed first in "my complaints" | 201, Pending, 1 history entry, shown first | Pass |
| T05 | Empty complaint (negative) | Log in as Sara, POST `/api/complaints` | Title of spaces only, empty description, no category or location | 400 with a message per field: category, title, location, description; nothing saved | 400 with all 4 messages; complaint count unchanged | Pass |
| T05b | Unknown category / description too short (negative) | POST `/api/complaints` twice | 1. `categoryId: 99` 2. description `short` | 400 "Please choose a valid category." and 400 "Description must be at least 10 characters." | Both 400s with those messages | Pass |
| T06 | Student calls admin routes (negative) | Log in as Sara; call 3 admin endpoints | GET `/api/admin/complaints`, GET `/api/admin/summary`, PATCH `/api/admin/complaints/1/status` | 403 "You do not have permission to do this." for all three | 403 for all three | Pass |
| T08 | Admin updates status; student sees it | 1. Sara submits a complaint 2. Admin PATCHes its status with a remark 3. Sara GETs `/api/complaints/mine` | `{ status: "In Progress", remark: "Electrician assigned." }` | 200; status In Progress with the remark; history Pending → In Progress; Sara sees the new status, the remark and 2 history entries | All as expected | Pass |
| T09 | Invalid or backward status change (negative) | Log in as admin; 3 PATCH requests | 1. Status `Closed` 2. `Pending` on a Resolved complaint 3. Complaint id 9999 | 1. 400 "Choose a valid status…" 2. 400 "…already resolved…" 3. 404 | 400, 400, 404 | Pass |
| T11 | Search/filter and SQL injection text (negative) | Admin GETs `/api/admin/complaints` with different query values | 1. `status=Pending` 2. `category=5&search=wi-fi` 3. `search=' OR 1=1 --` 4. `status=Done` | 1. Only Pending rows 2. Only "Wi-Fi keeps disconnecting" 3. 200 with **0** rows (the text is searched for literally) 4. 400 | All as expected | Pass |
| T12 | Student reads another student's history (negative) | 1. Ali submits a complaint 2. Sara GETs its history 3. Ali GETs its history | Ali's complaint id | Sara gets 403; Ali gets 200 with 1 entry | 403, then 200 with 1 entry | Pass |
| T12b | Student sees only their own complaints | Sara GETs `/api/complaints/mine` | Sara's session | Every complaint in the list belongs to Sara | All belong to Sara | Pass |

### Module 3 – Reports / Summary

| Test ID | Description | Steps | Input | Expected Result | Actual Result | Pass/Fail |
|---|---|---|---|---|---|---|
| T10 | Summary updates after a submit and a status change | 1. Admin GETs summary 2. Sara submits an Electricity complaint 3. Admin GETs summary 4. Admin sets it to Resolved 5. Admin GETs summary | Electricity complaint, then `{ status: "Resolved" }` | After the submit: total +1, Pending +1. After resolving: Pending back to the original count, Resolved +1, Electricity total and resolved +1. All 5 categories listed and they add up to the total | All counts change as expected | Pass |

### React forms (React Testing Library)

| Test ID | Description | Steps | Input | Expected Result | Actual Result | Pass/Fail |
|---|---|---|---|---|---|---|
| T13 | Empty login form (negative) | Open the login page, click **Log in** | Empty email and password | "Email is required." and "Password is required." shown; Email field marked invalid; no login request sent | Both messages shown, field marked invalid, no request | Pass |
| T13b | Wrong credentials shown to the user (negative) | Type email and password, click **Log in**; fake server answers 401 | sara@campusfix.local / `WrongPassword` | Alert shows "Invalid email or password."; stays on the login page | Alert shown, no redirect | Pass |
| T13c | Successful login | Type valid details, click **Log in**; fake server answers 200 | sara@campusfix.local / `Student@123` | Request body has the email and password; student dashboard opens | As expected | Pass |
| T14 | Empty complaint form (negative) | Open "New complaint", click **Submit complaint** | All fields empty | 4 messages: "Please choose a category.", "Title is required.", "Location is required.", "Description is required."; no request sent | 4 messages shown, no request | Pass |
| T14b | Server-side error shown in the form (negative) | Fill in a valid form and submit; fake server answers 400 with a field error | Electricity, title, location, description | "Please choose a valid category." shown under the field; stays on the form | Message shown, no redirect | Pass |
| T14c | Valid complaint submitted | Fill in the form and submit; fake server answers 201 | Electricity, "Corridor light flickering", "Block D, Ground Floor", description | Request body `{ categoryId: 4, title, location, description }`; "My complaints" opens | As expected | Pass |

## Check that the tests can fail

To make sure the tests catch real bugs, two faults were added on purpose, the tests were run, and the code was then restored:

| Fault added | Test that failed |
|---|---|
| Role check removed in `server/src/middleware/auth.js` (students could use admin routes) | **T06** failed |
| "Please choose a category." check removed in `client/src/utils/validation.js` | **T14** failed |

After the code was restored, all 22 tests passed again.

## Manual end-to-end check

Besides the automated tests, the complete flow was run in a real (headless) Chrome browser against the running app. A student submitted a complaint and the admin changed it to **In Progress** with a remark. When the student logged in again, they saw the new status and the remark, and the summary page counts changed (Pending 5 → 4, In Progress 3 → 4).
