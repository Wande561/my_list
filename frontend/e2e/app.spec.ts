import { test, expect, type Page } from '@playwright/test'

function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.floor(Math.random() * 10_000)}@example.com`
}

async function registerThroughUi(page: Page, email: string) {
  await page.goto('/register')
  await page.getByLabel('Name').fill('E2E Tester')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('password123')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/$/)
}

test('register, create, complete, filter, search, delete and undo', async ({ page }) => {
  const email = uniqueEmail()
  const title = `E2E ship wave one ${Date.now()}`

  await registerThroughUi(page, email)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    /Good (morning|afternoon|evening)/,
  )

  // Create a task from the workspace; it lands in the Inbox card.
  await page.getByRole('button', { name: 'New task' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title').fill(title)
  await dialog.getByRole('button', { name: 'Create task' }).click()
  await expect(page.getByText(title, { exact: true })).toBeVisible()

  // Complete it from the card.
  await page.getByRole('button', { name: `Complete "${title}"` }).click()

  // "All" on the tasks page excludes completed work; the Done filter shows it.
  await page.goto('/tasks')
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(page).toHaveURL(/status=COMPLETED/)
  await expect(page.getByText(title, { exact: true })).toBeVisible()

  // Search narrows the list.
  await page.getByLabel('Search tasks').fill('E2E ship')
  await expect(page.getByText(title, { exact: true })).toBeVisible()

  // Delete, then undo from the toast.
  await page.getByRole('button', { name: `Delete "${title}"` }).click()
  await expect(page.getByText(title, { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText(title, { exact: true })).toBeVisible()
})

test('shows a friendly error for a wrong password', async ({ page, request }) => {
  const email = uniqueEmail()
  const response = await request.post('http://localhost:8080/api/auth/register', {
    data: { email, password: 'password123', displayName: 'Login Tester' },
  })
  expect(response.ok()).toBeTruthy()

  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('wrong-password')
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('alert')).toContainText('Invalid email or password')
})

test('renders the 404 page for unknown routes', async ({ page }) => {
  await page.goto('/this-route-does-not-exist')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back to workspace' })).toBeVisible()
})

test('logout clears the session and survives a reload', async ({ page }) => {
  await registerThroughUi(page, uniqueEmail())
  await expect(page).toHaveURL(/\/$/)

  // Open the sidebar user menu, then sign out.
  await page.getByRole('button', { name: /E2E Tester/ }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()

  await expect(page).toHaveURL(/\/login/)
  await page.reload()
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})

test('quick add parses priority and date', async ({ page }) => {
  await registerThroughUi(page, uniqueEmail())

  const input = page.getByLabel('Quick add task')
  await input.fill('E2E quick tomorrow !high')
  await input.press('Enter')

  await expect(page.getByText('E2E quick', { exact: true }).first()).toBeVisible()

  // The list shows the parsed priority and due date.
  await page.goto('/tasks')
  await page.getByLabel('Search tasks').fill('E2E quick')
  const row = page.locator('li').filter({ hasText: 'E2E quick' })
  await expect(row).toBeVisible()
  await expect(row.getByText('High', { exact: true })).toBeVisible()
  await expect(row.getByText('Tomorrow', { exact: true })).toBeVisible()
})

test('calendar renders the month and opens a day panel', async ({ page }) => {
  await registerThroughUi(page, uniqueEmail())
  await page.goto('/calendar')

  await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Today' })).toBeVisible()

  await page.getByRole('button', { name: /^Tasks on/ }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Add task' })).toBeVisible()
})

test('adds and completes a subtask from the drawer', async ({ page }) => {
  await registerThroughUi(page, uniqueEmail())
  const title = `E2E parent ${Date.now()}`

  await page.getByRole('button', { name: 'New task' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Title').fill(title)
  await form.getByRole('button', { name: 'Create task' }).click()
  await expect(page.getByText(title, { exact: true })).toBeVisible()

  // The detail drawer lives on the full task list.
  await page.goto('/tasks')
  await page.getByRole('button', { name: `Open details for "${title}"` }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toBeVisible()

  await drawer.getByLabel('New subtask').fill('Step one')
  await drawer.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(drawer.getByText('0/1 done')).toBeVisible()

  await drawer.getByRole('button', { name: 'Complete "Step one"' }).click()
  await expect(drawer.getByText('1/1 done')).toBeVisible()
})

test('bulk completes selected tasks', async ({ page }) => {
  await registerThroughUi(page, uniqueEmail())
  const stamp = Date.now()

  const quick = page.getByLabel('Quick add task')
  await quick.fill(`Bulk one ${stamp}`)
  await quick.press('Enter')
  await quick.fill(`Bulk two ${stamp}`)
  await quick.press('Enter')
  await expect(page.getByText(`Bulk two ${stamp}`, { exact: true }).first()).toBeVisible()

  await page.goto('/tasks')
  await page.getByRole('button', { name: 'Select', exact: true }).click()
  await page.getByRole('button', { name: `Select "Bulk one ${stamp}"` }).click()
  await page.getByRole('button', { name: `Select "Bulk two ${stamp}"` }).click()
  await expect(page.getByText('2 selected')).toBeVisible()

  await page.getByRole('button', { name: 'Complete', exact: true }).click()

  // Leave selection mode, then apply the Done filter (there are two "Done" buttons).
  await page.getByRole('button', { name: 'Done', exact: true }).first().click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(page.getByText(`Bulk one ${stamp}`, { exact: true })).toBeVisible()
  await expect(page.getByText(`Bulk two ${stamp}`, { exact: true })).toBeVisible()
})

test('command palette navigates', async ({ page }) => {
  await registerThroughUi(page, uniqueEmail())
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    /Good (morning|afternoon|evening)/,
  )

  await page.keyboard.press('Control+k')
  const input = page.getByLabel('Command palette')
  await expect(input).toBeVisible()
  await input.fill('Calendar')
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL(/\/calendar/)
})

test('exports data as a JSON download', async ({ page }) => {
  await registerThroughUi(page, uniqueEmail())

  await page.getByRole('button', { name: /E2E Tester/ }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export data' }).click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toMatch(/^my-list-\d{4}-\d{2}-\d{2}\.json$/)
})
