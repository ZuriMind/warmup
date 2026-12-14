import { expect, test, type Page } from "@playwright/test";

const demoEmail = process.env.DEMO_EMAIL ?? "demo@zurimind.dev";
const demoPassword = process.env.DEMO_PASSWORD ?? "ZuriDemo!2026";
const partnerEmail = process.env.DEMO_PARTNER_EMAIL ?? "friend@zurimind.dev";
const partnerPassword = process.env.DEMO_PARTNER_PASSWORD ?? "ZuriFriend!2026";
async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/lists$/);
}

test.describe("authentication", () => {
  test("guests are sent to login", async ({ page }) => {
    await page.goto("/lists");
    await expect(page).toHaveURL(/\/login\?next=%2Flists/);
    await expect(
      page.getByRole("heading", { name: "Pick up where you left off." }),
    ).toBeVisible();
  });

  test("wrong credentials show a clear error and empty fields are caught", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Enter your email address.")).toBeVisible();

    await page.getByLabel("Email").fill(demoEmail);
    await page.getByLabel("Password", { exact: true }).fill("wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(
      page.getByText("That email and password combination is incorrect."),
    ).toBeVisible();
  });

  test("demo session survives a refresh and logs out cleanly", async ({
    page,
  }) => {
    await login(page, demoEmail, demoPassword);
    await expect(page.getByRole("heading", { name: /Hi Demo/ })).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/lists$/);
    await expect(page.getByText("Launch week")).toBeVisible();

    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/lists");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("items", () => {
  test("add, persist, complete and delete an item", async ({ page }) => {
    await login(page, demoEmail, demoPassword);
    await page.goto("/lists");
    await page.getByRole("link", { name: /Launch week/ }).click();
    await expect(
      page.getByRole("heading", { name: "Launch week" }),
    ).toBeVisible();

    const body = `E2E item ${Date.now()}`;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = yesterday.toISOString().slice(0, 10);

    await page.getByLabel("New item").fill(body);
    await page.getByLabel("Due date (optional)").fill(yesterdayKey);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText(body, { exact: true })).toBeVisible();
    const newRow = page.locator("li", { hasText: body });
    await expect(newRow.getByText(/^Overdue/)).toBeVisible();

    await page.reload();
    await expect(page.getByText(body, { exact: true })).toBeVisible();

    const row = page.locator("li", { hasText: body });
    await row.getByRole("checkbox").check();
    await expect(row.getByRole("checkbox")).toBeChecked();
    await page.getByRole("link", { name: /^Done/ }).click();
    await expect(page.getByText(body, { exact: true })).toBeVisible();

    const doneRow = page.locator("li", { hasText: body });
    await doneRow.getByRole("button", { name: `Edit ${body}` }).click();
    const edited = `${body} edited`;
    await page.getByLabel("Item text").fill(edited);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(edited, { exact: true })).toBeVisible();

    const editedRow = page.locator("li", { hasText: edited });
    await editedRow.getByRole("button", { name: `Delete ${edited}` }).click();
    await expect(page.getByText(edited, { exact: true })).toHaveCount(0);
  });
});

test.describe("list lifecycle", () => {
  test("a new user can sign up, create, rename and delete a list", async ({
    page,
  }) => {
    const email = `e2e-${Date.now()}@example.com`;
    const listName = `E2E list ${Date.now()}`;
    const renamed = `${listName} renamed`;

    await page.goto("/register");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("E2ePassword!2026");
    await page.getByLabel("Confirm password").fill("E2ePassword!2026");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/lists$/);

    await page.getByLabel("New list name").fill(listName);
    await page.getByRole("button", { name: "Create list" }).click();
    await expect(page).toHaveURL(/\/lists\/[0-9a-f-]+$/);
    await expect(page.getByRole("heading", { name: listName })).toBeVisible();

    await page.getByRole("button", { name: "List actions" }).click();
    await page.getByRole("menuitem", { name: "Rename list" }).click();
    await page.getByLabel("List name").fill(renamed);
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(page.getByRole("heading", { name: renamed })).toBeVisible();

    await page.getByRole("button", { name: "List actions" }).click();
    await page.getByRole("menuitem", { name: "Delete list" }).click();
    await expect(
      page.getByRole("heading", { name: `Delete “${renamed}”?` }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Delete permanently" }).click();
    await expect(page).toHaveURL(/\/lists$/);
    await expect(page.getByText(renamed)).toHaveCount(0);
  });

  test("filters and clear completed only remove finished items", async ({
    page,
  }) => {
    const email = `filters-${Date.now()}@example.com`;
    await page.goto("/register");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("E2ePassword!2026");
    await page.getByLabel("Confirm password").fill("E2ePassword!2026");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/lists$/);

    await page.getByLabel("New list name").fill("Filter test");
    await page.getByRole("button", { name: "Create list" }).click();
    await expect(page).toHaveURL(/\/lists\/[0-9a-f-]+$/);

    await page.getByLabel("New item").fill("Keep me open");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Keep me open", { exact: true })).toBeVisible();

    await page.getByLabel("New item").fill("Finish me");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Finish me", { exact: true })).toBeVisible();

    const finishRow = page.locator("li", { hasText: "Finish me" });
    await finishRow.getByRole("checkbox").check();

    await page.getByRole("link", { name: /^Done/ }).click();
    await expect(page.getByText("Finish me", { exact: true })).toBeVisible();
    await expect(page.getByText("Keep me open", { exact: true })).toHaveCount(
      0,
    );

    await page.getByRole("button", { name: "Clear completed" }).click();
    await expect(page.getByText("Finish me", { exact: true })).toHaveCount(0);

    await page.getByRole("link", { name: /^All \d+$/ }).click();
    await expect(page.getByText("Keep me open", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "List actions" }).click();
    await page.getByRole("menuitem", { name: "Delete list" }).click();
    await page.getByRole("button", { name: "Delete permanently" }).click();
    await expect(page).toHaveURL(/\/lists$/);
  });
});

test.describe("data isolation and sharing", () => {
  test("a second user cannot open another user's list, but sees a shared list", async ({
    browser,
  }) => {
    const demoContext = await browser.newContext();
    const demoPage = await demoContext.newPage();
    await login(demoPage, demoEmail, demoPassword);
    await demoPage.goto("/lists");

    const launchHref = await demoPage
      .locator('a[href^="/lists/"]')
      .filter({ hasText: "Launch week" })
      .getAttribute("href");
    expect(launchHref).toBeTruthy();

    await expect(demoPage.getByText("Team offsite")).toBeVisible();

    const friendContext = await browser.newContext();
    const friendPage = await friendContext.newPage();
    await login(friendPage, partnerEmail, partnerPassword);
    await friendPage.goto("/lists");
    await expect(friendPage.getByText("Team offsite")).toBeVisible();

    await friendPage.goto(launchHref!);
    await expect(
      friendPage.getByRole("heading", {
        name: "This page isn't on any list.",
      }),
    ).toBeVisible();

    await friendPage.goto("/lists");
    const ownedHref = await friendPage
      .locator('a[href^="/lists/"]')
      .filter({ hasText: "Team offsite" })
      .getAttribute("href");
    expect(ownedHref).toBeTruthy();
    await friendPage.goto(ownedHref!);
    await friendPage.getByRole("button", { name: "List actions" }).click();
    await friendPage.getByRole("menuitem", { name: "Share list" }).click();
    await expect(friendPage.getByText(demoEmail)).toBeVisible();

    const inviteEmail = `invite-${Date.now()}@example.com`;
    await friendPage.getByLabel("Email address").fill(inviteEmail);
    await friendPage.getByRole("button", { name: "Invite" }).click();
    const shareDialog = friendPage.getByRole("dialog");
    const inviteRow = shareDialog.locator("li", { hasText: inviteEmail });
    await expect(inviteRow).toBeVisible();
    await inviteRow.getByRole("button", { name: "Remove" }).click();
    await expect(inviteRow).toHaveCount(0);

    await demoContext.close();
    await friendContext.close();
  });
});
