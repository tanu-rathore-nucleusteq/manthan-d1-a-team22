# ADR-002: Customer accounts are optional, use their own token, and exist only for demo customers

- Status: proposed (branch `fix/customer-accounts-and-label-pdf`, not merged)
- Date: 2026-11-30
- Deciders: ReturnRight team

## Context

Until now customers had no login: the order number and email prove ownership (`docs/frontend-api-guide.md`). A customer with several returns has to type a return code and email for each one. We want a signed-in customer to see all their orders and returns in one place, and to start a return from an order without typing it.

The guest flow is the tested, documented path that the end-to-end catalogue and the demo script rely on, so the new feature must not replace it. The `customers` table had no password, and there is no email service to verify a new account.

## Options

| Question | Options considered | Chosen |
| --- | --- | --- |
| When to ask | Require sign-in before continuing; offer it once with "Continue without signing in" | Offer it once per tab |
| Signed in, someone else's order | Allow it like a guest; allow it with a warning; refuse it | Refuse it on the server |
| Passwords | One shared password for all 500 customers; self sign-up proven by order number and email; one-time codes by email; accounts for the demo customers only | Demo customers only |
| Token | Staff JWT with a new `CUSTOMER` role; a separate customer token | A separate customer token |

A shared password lets anyone who knows an email sign in as that customer. Self sign-up proven by order number and email adds no proof beyond today's check, but would expose every order of the customer to anyone holding one order's details. One-time codes need an email service we don't have. Adding `CUSTOMER` to the `Role` enum would let customers through `AnyStaff = require_role(*Role)`.

## Decision

1. **Optional.** When a customer who isn't signed in presses "Find order" or "Track return", a popup offers to sign in. "Continue without signing in" carries on exactly as before and isn't asked again in that tab until the customer signs out. A "Sign in" link under both forms lets a guest change their mind. The order number and email stay the proof of ownership on every return endpoint.
2. **Demo accounts only.** `customers.password_hash` is nullable (migration `0001_customer_password`). The seed gives the two demo customers, `asha.verma@example.com` and `rohan.mehta@example.com`, the password from `DEMO_PASSWORD`. On a database that already has data, `--if-empty` adds only the missing demo accounts. Everyone else keeps the guest flow.
3. **Separate token.** `POST /auth/customer/login` issues a 30-minute JWT (`CUSTOMER_JWT_EXPIRE_MINUTES`) with `sub=customer_id` and the audience `returnright:customer`. Staff checks refuse it because staff tokens never carry an audience, and the customer check refuses staff tokens because they lack it. It works only on `GET /me`, `/me/orders` and `/me/returns`, which always filter by the token's customer.
4. **Slowed guessing.** After 5 wrong passwords for one email in 15 minutes (`LOGIN_MAX_FAILURES`, `LOGIN_LOCKOUT_MINUTES`), sign-in answers 429 until the oldest failure leaves the window. A wrong password and an email without an account get the same 401 message.
5. **Refund status per return** is the least advanced refund among its items, so "paid" means every refund on the return is paid.
6. **Signed in means your own orders.** The web app also sends the customer token on the order lookup, return creation and return detail routes. There, an order or return that belongs to another customer answers 403 `not_on_your_account` ("This order isn't on the account you're signed in with. Sign out to use another email."), and the forms use the account's email, read-only, with a "Sign out" link. Without a token, or with an expired or staff token, the routes work for a guest exactly as before. This keeps the screen honest: otherwise a customer signed in as Asha could start a return on Rohan's order by typing his details, which looks like a bypass even though a guest with those details can do the same and the return and refund still go to Rohan.

## Consequences

- Tests cover customer A not seeing customer B's orders or returns, customer A being refused B's order and return by order number and email, the guest path still working with no token or a staff token, customer tokens getting 401 on staff routes and staff tokens getting 401 on `/me`, the lockout, and the same answer for a wrong password and a missing account.
- The 403 is a consistency check, not an extra lock: a guest holding Rohan's order number and email can still use them, as the use case requires.
- Fixed while adding it: signing out didn't reset "Continue without signing in", so after choosing it once, signing in and then out never offered the popup again in that tab.
- The lockout is kept in memory, per API process. Several API replicas would each count separately; a shared store such as Redis would fix that.
- Real sign-up needs an email service to verify the address. Until then, accounts are a demo feature.
