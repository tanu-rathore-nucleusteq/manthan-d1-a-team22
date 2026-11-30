# Sign-in and new user guide

How customers and staff get into ReturnRight, how a manager sets up a new staff member, and the accounts to test with. Start the app first with `docker compose up --build` (or `scripts/start.ps1`), then open http://localhost:8080.

## Who signs in

| User | Signs in? | How they get in |
| --- | --- | --- |
| Customer | Optional | Order number plus the email on the order always works. The demo customers can also sign in with email and password to see all their orders and returns in **My account**. |
| Warehouse agent | Yes | Username and password, created by an operations manager |
| Finance reviewer | Yes | Username and password, created by an operations manager |
| Operations manager | Yes | Username and password, created by another manager or by the seed data |

There is no public sign-up. Only a signed-in operations manager can create staff accounts, so nobody can make themselves a finance reviewer and approve their own refunds.

## Test credentials

These accounts come from the seed data and are synthetic, for local testing only.

### Staff (web app on http://localhost:8080, or the API)

| Role | Username | Email (also works as the username) | Password | Lands on |
| --- | --- | --- | --- | --- |
| Operations manager | `manager1` | `manager1@example.com` | `change-me-demo` | Dashboard |
| Warehouse agent | `warehouse1` | `warehouse1@example.com` | `change-me-demo` | Inspection queue |
| Finance reviewer | `finance1` | `finance1@example.com` | `change-me-demo` | Approvals |

The password is `DEMO_PASSWORD` in `.env` (default `change-me-demo`). If you change it, reset the data so the seed applies it: `docker compose exec api python -m scripts.seed`.

### Staff in mock mode (`VITE_USE_MOCKS=true`, no backend)

| Role | Username | Password |
| --- | --- | --- |
| Operations manager | `manager` | `demo1234` |
| Warehouse agent | `warehouse` | `demo1234` |
| Finance reviewer | `finance` | `demo1234` |

Accounts created in mock mode live in the browser tab only and disappear on reload.

### Customer accounts (optional)

| Email | Password | Mock mode password |
| --- | --- | --- |
| `asha.verma@example.com` | `change-me-demo` (`DEMO_PASSWORD`) | `demo1234` |
| `rohan.mehta@example.com` | `change-me-demo` (`DEMO_PASSWORD`) | `demo1234` |

Only these two seeded customers have an account; every other customer uses the order number and email. In mock mode every demo customer signs in with `demo1234`. See [ADR-002](adr/0002-optional-customer-accounts.md) for why.

### Customer orders

No password needed. On the home page choose **Start a return** or **Track a return** and enter:

| Email | Order | What it shows |
| --- | --- | --- |
| `asha.verma@example.com` | `ORD-DEMO-01` | Happy path: shirt, grade A, full refund |
| `asha.verma@example.com` | `ORD-DEMO-02` | Refused: phone on day 11 (electronics window is 10 days) |
| `asha.verma@example.com` | `ORD-DEMO-03` | Allowed: earbuds on day 10 |
| `asha.verma@example.com` | `ORD-DEMO-04` | Refused: innerwear is never returnable |
| `asha.verma@example.com` | `ORD-DEMO-05` | Allowed on day 30 |
| `asha.verma@example.com` | `ORD-DEMO-06` | Refused on day 31 |
| `asha.verma@example.com` | `ORD-DEMO-07` | Grade C pays 50% |
| `asha.verma@example.com` | `ORD-DEMO-08` | 12,000 laptop waits for finance |
| `asha.verma@example.com` | `ORD-DEMO-09` | Two 6,000 blenders: return total waits for finance |
| `asha.verma@example.com` | `ORD-DEMO-10` | Mixed basket: shirt allowed, phone refused |
| `rohan.mehta@example.com` | `ORD-DEMO-11` | The 4th return in 30 days flags the customer |

Each demo order can be returned once. To use them again, reset the data: `docker compose exec api python -m scripts.seed`.

### Sample new staff accounts to create

Use these when testing the sign-up flow (they don't exist until you create them):

| Full name | Work email | Role | Temporary password | Signs in as |
| --- | --- | --- | --- | --- |
| Priya Shah | `priya@example.com` | Warehouse agent | `Welcome2026x` | `priya` |
| Karan Mehra | `karan@example.com` | Finance reviewer | `Welcome2026x` | `karan` |
| Neha Gupta | `neha@example.com` | Operations manager | `Welcome2026x` | `neha` |

## Sign in as a customer

1. On **Start a return** or **Track a return**, fill in the form and press **Find order** or **Track return**.
2. If you aren't signed in, a popup offers to sign in. Enter your email and password and click **Sign in**, or click **Continue without signing in**. Either way the flow carries on as before, and the popup isn't shown again in that tab until you sign out. Changed your mind? Click **Sign in** under the form.
3. Signed in, open **My account**. It lists every order with how many items can still be returned, and every return with its status and refund status.
4. Click **Return items** on an order: the order number and email are filled in, and **Find order** goes straight to the return form. Click a return to see its status, or **Label** to open its label.
5. While you're signed in, both forms use your account's email and you can't change it, so you can only return or track your own orders. To use someone else's order number and email, click **Sign out** under the form and carry on as a guest.

The customer session lasts 30 minutes. **Sign out** is on the My account page. After 5 wrong passwords for one email, sign-in for that email is locked for 15 minutes; the order number and email still work.

## Sign in as staff

1. Open http://localhost:8080 and click **Staff sign in**.
2. Enter your **Username** (the part of your email before the @, or the full email) and **Password**.
3. Click **Sign in**. You land on your role's screen: the inspection queue, approvals or the dashboard.

Your session lasts 1 hour. When it ends, the app signs you out and returns you to the sign-in page. To leave sooner, click **Sign out** in the header.

## Set up a new staff member (operations manager)

1. Sign in as a manager, for example `manager1` / `change-me-demo`.
2. Open the form in one of two ways:
   - **Team** in the menu, then the **Add a staff member** form beside the staff list.
   - The **Sign up** page: the **Sign up** button in the header and **Create a staff account** on the sign-in page both lead there, and ask you to sign in as a manager first.
3. Fill in the form:
   - **Full name:** at least 2 characters.
   - **Work email:** must not be used by another staff member. The part before the @ must be unique too, because people sign in with it.
   - **Role:** Warehouse agent, Finance reviewer or Operations manager.
   - **Password:** a temporary password of at least 10 characters with at least one letter and one number. The Sign up page asks for it twice.
4. Submit. The new person appears on the Team page, and a message confirms the username they sign in with.
5. Give the new person their username and temporary password in person, not in a group chat.

Every account created, switched off or switched on is recorded in the audit log with the manager's name.

### First sign-in for the new staff member

1. Open http://localhost:8080 and click **Staff sign in**.
2. Enter the username (for `priya@example.com` it is `priya`) and the temporary password.
3. You land on the screen for your role.

## Switch an account off or on (operations manager)

1. Sign in as a manager and open **Team**.
2. Click **Switch off** next to the person. They can no longer sign in.
3. Click **Switch on** to let them back in.

A manager can't switch off their own account; ask another manager. A session that is already open keeps working until it expires (at most 1 hour).

## Do the same through the API

Useful for scripts and for testing in Swagger at http://localhost:8000/docs.

1. Sign in and copy `access_token` from the answer:

   ```bash
   curl -X POST http://localhost:8000/api/v1/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"manager1","password":"change-me-demo"}'
   ```

   In Swagger, click **Authorize** and paste the token.

2. Create a staff account:

   ```bash
   curl -X POST http://localhost:8000/api/v1/staff \
     -H "Authorization: Bearer <access_token>" \
     -H "Content-Type: application/json" \
     -d '{"full_name":"Priya Shah","email":"priya@example.com","role":"warehouse_agent","password":"Welcome2026x"}'
   ```

   Roles are `warehouse_agent`, `finance_reviewer` and `operations_manager`.

3. List the team with `GET /api/v1/staff`. Switch someone off with `PATCH /api/v1/staff/{user_id}` and the body `{"is_active": false}`.

## Troubleshooting

| You see | Why | What to do |
| --- | --- | --- |
| **Sign in failed** | Wrong username or password, or the account is switched off | Check the username is the part before the @. Ask a manager to check the Team page. |
| The sign-up page sends you to sign in | You aren't signed in as a manager | Sign in as `manager1` first |
| **Login already in use** | Another staff member has that email, or the same name before the @ | Use a different email |
| A password error | Under 10 characters, or no letter or no number | For example `Welcome2026x` |
| "You don't have access to this page" | Your role can't use that screen (for example finance on the warehouse queue) | Use **Go to your work queue**, or sign in with the right role |
| Customer: "We couldn't find an order" | Order number and email don't match | Check both; the email must be the one on the order |
| Customer: the order is already returned | Demo orders can be returned once | Reset the data: `docker compose exec api python -m scripts.seed` |
| Customer: **Wrong email or password.** | Only the two demo customers have accounts, or the password is wrong | Sign in as `asha.verma@example.com`, or click **Continue without signing in** |
| Customer: **Too many wrong passwords** | 5 wrong passwords for that email in 15 minutes | Wait 15 minutes, or carry on with the order number and email |
| Customer: **Not on your account** | You're signed in, and that order or return belongs to another customer | Click **Sign out** under the form, then enter the order number and email again |
| Customer: My account asks you to sign in again | The 30-minute customer session ended | Sign in again |

## Security notes

- Passwords are stored as bcrypt hashes and never shown back, not even to managers.
- A wrong username and a wrong password get the same answer, so the sign-in page doesn't reveal which accounts exist.
- Every staff request carries a signed token (JWT) with the user's role, checked on every call.
- Customers prove ownership with the order number and email; return codes are random and can't be guessed.
- A signed-in customer gets a separate token that works only on their own account pages and their own orders and returns. Staff screens refuse it, and the account pages refuse staff tokens.
- The credentials in this guide are dummy values for local testing. Change `DEMO_PASSWORD` and `JWT_SECRET` in `.env` before anyone else uses the app.
