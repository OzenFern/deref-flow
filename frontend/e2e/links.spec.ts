import { expect, test, type Page } from "@playwright/test";

const link = {
  id: "link-1",
  code: "abc1234",
  original_url: "https://example.com/some/path",
  is_active: true,
  expires_at: null,
};

/** Mocks the session and links API so dashboard specs run without a backend. */
async function mockApi(page: Page) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user_id: "00000000-0000-0000-0000-000000000001" }),
    }),
  );

  let active = link.is_active;
  const patches: unknown[] = [];

  await page.route("**/api/v1/links**", (route) => {
    const request = route.request();
    if (request.method() === "PATCH") {
      const body = request.postDataJSON() as { is_active?: boolean };
      patches.push(body);
      if (body.is_active !== undefined) active = body.is_active;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ...link, is_active: active }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{ ...link, is_active: active }]),
    });
  });

  return { patches };
}

test("dashboard content fits narrow screens", async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/dashboard");

  await expect(page.getByRole("heading", { name: "Links" })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    )
    .toBe(true);
});

test("edit dialog can disable and re-enable a link", async ({ page }) => {
  const { patches } = await mockApi(page);
  await page.goto("/dashboard");

  await expect(page.getByText("Active").first()).toBeVisible();

  await page.getByRole("button", { name: "Edit /abc1234" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Edit link" })).toBeVisible();

  const activeToggle = dialog.getByLabel("Link is active");
  await expect(activeToggle).toBeChecked();

  // Disable the link.
  await activeToggle.uncheck();
  await dialog.getByRole("button", { name: "Save changes" }).click();

  await expect.poll(() => patches.length).toBe(1);
  expect(patches[0]).toMatchObject({ is_active: false });

  // The disabled link collapses under the toggle.
  const toggle = page.getByRole("button", { name: /Disabled links \(1\)/ });
  await expect(toggle).toBeVisible();
  await expect(page.getByText("Disabled", { exact: true })).toHaveCount(0);
  await toggle.click();
  await expect(page.getByText("Disabled").first()).toBeVisible();

  // Re-enable it.
  await page.getByRole("button", { name: "Edit /abc1234" }).click();
  const reopened = page.getByRole("dialog");
  await reopened.getByLabel("Link is active").check();
  await reopened.getByRole("button", { name: "Save changes" }).click();

  await expect.poll(() => patches.length).toBe(2);
  expect(patches[1]).toMatchObject({ is_active: true });
  await expect(page.getByText("Active").first()).toBeVisible();
});

test("disabled links start collapsed and expand on toggle", async ({ page }) => {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user_id: "00000000-0000-0000-0000-000000000001" }),
    }),
  );
  await page.route("**/api/v1/links**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{ ...link, is_active: false }]),
    }),
  );

  await page.goto("/dashboard");

  await expect(page.getByText("No active links.")).toBeVisible();
  const toggle = page.getByRole("button", { name: /Disabled links \(1\)/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("button", { name: "Edit /abc1234" })).toHaveCount(0);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Edit /abc1234" })).toBeVisible();
});

test("create dialog does not offer the active toggle", async ({ page }) => {
  await mockApi(page);
  await page.goto("/dashboard");

  await page.getByRole("button", { name: "New link" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "New link" })).toBeVisible();
  await expect(dialog.getByLabel("Link is active")).toHaveCount(0);
});
