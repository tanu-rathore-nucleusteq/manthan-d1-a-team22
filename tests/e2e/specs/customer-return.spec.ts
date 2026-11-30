import { expect, test } from '@playwright/test'

// Runs against the web app's mock backend (synthetic demo data). Each test gets a fresh tab, so a fresh seed.

const PHOTO = {
  name: 'kurta.png',
  mimeType: 'image/png',
  // 1x1 transparent PNG
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64',
  ),
}

/** As a guest: the sign-in popup is offered once, and the customer carries on without it. */
async function findOrder(page: import('@playwright/test').Page, order: string, email: string) {
  await page.goto('/returns')
  await page.getByLabel('Order number').fill(order)
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Find order' }).click()
  await page.getByRole('button', { name: 'Continue without signing in' }).click()
}

test('electronics on day 11 is refused with its reason', async ({ page }) => {
  await findOrder(page, 'RR-10021', 'asha.verma@example.com')
  const headphones = page.getByRole('listitem').filter({ hasText: 'Wireless headphones' })
  await expect(headphones.getByRole('checkbox')).toBeDisabled()
  await expect(headphones).toContainText('Not returnable')
  await expect(headphones).toContainText('day 11')
  const briefs = page.getByRole('listitem').filter({ hasText: 'Cotton briefs' })
  await expect(briefs).toContainText('cannot be returned')
})

test('unknown order shows a clear error', async ({ page }) => {
  await findOrder(page, 'RR-99999', 'nobody@example.com')
  await expect(page.getByRole('alert').filter({ hasText: 'Order not found' })).toBeVisible()
})

test('customer creates a return, gets a label and marks it shipped', async ({ page }) => {
  await findOrder(page, 'RR-10021', 'asha.verma@example.com')

  // Items
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Select at least one item to return.')).toBeVisible()
  await page.getByRole('listitem').filter({ hasText: 'Cotton kurta' }).getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Continue' }).click()

  // Reason
  await page.getByLabel('Size or fit').check()
  await page.getByRole('button', { name: 'Continue' }).click()

  // Photo
  await page.locator('input[type="file"]').setInputFiles(PHOTO)
  await expect(page.getByAltText('Selected item')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()

  // Refund method
  await page.getByLabel(/Store credit/).check()
  await page.getByRole('button', { name: 'Continue' }).click()

  // Review and submit
  await expect(page.getByRole('heading', { name: 'Review your return' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Submit return' }).click()

  await expect(page.getByRole('heading', { name: 'Your return label' })).toBeVisible()
  // The label PDF downloads by itself the first time the label appears.
  expect((await download).suggestedFilename()).toMatch(/^return-label-RET-\d+\.pdf$/)
  await expect(page.getByText('Return created')).toBeVisible()
  await expect(page.getByRole('img', { name: /QR code for return RET-/ })).toBeVisible()

  await page.getByRole('button', { name: "I've shipped it" }).click()
  await expect(page).toHaveURL(/\/returns\/RET-\d+$/)
  await expect(page.getByText('Your parcel is on its way')).toBeVisible()
})

test('customer tracks an existing return', async ({ page }) => {
  await page.goto('/returns/track')
  await page.getByLabel('Return code').fill('RET-24051')
  await page.getByLabel('Email').fill('priya.nair@example.com')
  await page.getByRole('button', { name: 'Track return' }).click()
  await page.getByRole('button', { name: 'Continue without signing in' }).click()
  await expect(page.getByRole('heading', { name: 'Return RET-24051' })).toBeVisible()
  await expect(page.getByLabel('Return status history')).toContainText('In transit')
})

test('customer signs in from the popup, then picks an order on the account page', async ({
  page,
}) => {
  await page.goto('/returns')
  await page.getByLabel('Order number').fill('RR-10021')
  await page.getByLabel('Email').fill('asha.verma@example.com')
  await page.getByRole('button', { name: 'Find order' }).click()
  const popup = page.getByRole('dialog')
  await popup.getByLabel('Password').fill('demo1234')
  await popup.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/returns\/new\/RR-10021$/)

  await page.goto('/account')
  await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your returns' })).toBeVisible()
  const order = page.getByRole('row').filter({ hasText: 'RR-10021' })
  await order.getByRole('button', { name: 'Return items' }).click()

  // The order arrives filled in, and a signed-in customer isn't asked to sign in again.
  await expect(page.getByLabel('Order number')).toHaveValue('RR-10021')
  await page.getByRole('button', { name: 'Find order' }).click()
  await expect(page).toHaveURL(/\/returns\/new\/RR-10021$/)
})

test('wrong password keeps the popup open with a clear message', async ({ page }) => {
  await page.goto('/returns/track')
  await page.getByLabel('Return code').fill('RET-24051')
  await page.getByLabel('Email').fill('priya.nair@example.com')
  await page.getByRole('button', { name: 'Track return' }).click()
  const popup = page.getByRole('dialog')
  await popup.getByLabel('Password').fill('not-the-password')
  await popup.getByRole('button', { name: 'Sign in' }).click()
  await expect(popup.getByText('Wrong email or password.')).toBeVisible()
})

test('signed in as one customer, another customer return is refused', async ({ page }) => {
  await page.goto('/returns/track')
  await page.getByLabel('Return code').fill('RET-24051')
  await page.getByLabel('Email').fill('priya.nair@example.com')
  await page.getByRole('button', { name: 'Track return' }).click()
  const popup = page.getByRole('dialog')
  await popup.getByLabel('Email').fill('asha.verma@example.com')
  await popup.getByLabel('Password').fill('demo1234')
  await popup.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('alert').filter({ hasText: 'Not on your account' })).toBeVisible()
  await expect(page).toHaveURL(/\/returns\/track$/)
  // Signed in, the form uses the account's email.
  await expect(page.getByLabel('Email')).toHaveValue('asha.verma@example.com')
  await expect(page.getByLabel('Email')).not.toBeEditable()
})

test('signing out asks again before the next return or tracking', async ({ page }) => {
  await findOrder(page, 'RR-10021', 'asha.verma@example.com')
  await expect(page).toHaveURL(/\/returns\/new\/RR-10021$/)

  // A guest can still sign in from the form.
  await page.goto('/returns/track')
  await page.getByRole('button', { name: 'Sign in' }).click()
  const popup = page.getByRole('dialog')
  await popup.getByLabel('Email').fill('asha.verma@example.com')
  await popup.getByLabel('Password').fill('demo1234')
  await popup.getByRole('button', { name: 'Sign in' }).click()
  await expect(popup).toBeHidden()
  await expect(page.getByLabel('Email')).toHaveValue('asha.verma@example.com')

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByLabel('Email')).toBeEditable()
  await page.getByLabel('Return code').fill('RET-24051')
  await page.getByLabel('Email').fill('priya.nair@example.com')
  await page.getByRole('button', { name: 'Track return' }).click()
  await expect(popup.getByRole('button', { name: 'Continue without signing in' })).toBeVisible()
})
