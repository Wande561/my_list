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
