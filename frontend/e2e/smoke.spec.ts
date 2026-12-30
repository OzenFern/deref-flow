import { expect, test } from "@playwright/test";

test("landing page renders header, hero, and footer", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "DerefFlow home" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Long URLs, resolved in one hop.",
  );
  await expect(page.getByRole("link", { name: "Create a link" }).first()).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText("DerefFlow");
});

test("login page renders the auth form", async ({ page }) => {
  await page.goto("/auth/login");

  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Password" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Register" })).toBeVisible();
});

test("register page renders the confirm password field", async ({ page }) => {
  await page.goto("/auth/register");

  await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
  await expect(page.getByLabel("Confirm password")).toBeVisible();
  await expect(page.getByRole("button", { name: "Register" })).toBeVisible();
});

test("input text and caret are visible in light mode", async ({ page }) => {
  await page.goto("/auth/login");

  const email = page.getByLabel("Email");
  await email.fill("user@example.com");

  const styles = await email.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { color: cs.color, caretColor: cs.caretColor };
  });

  // Text and caret must be painted colors — not transparent or "auto".
  expect(styles.color).not.toBe("rgba(0, 0, 0, 0)");
  expect(styles.caretColor).not.toBe("rgba(0, 0, 0, 0)");
  expect(styles.caretColor).not.toBe("auto");
});

test("session failure shows an error banner with retry", async ({ page }) => {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ error: "boom" }),
    }),
  );

  await page.goto("/");

  const banner = page.getByRole("alert");
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("Couldn't verify your session");
  await expect(banner.getByRole("button", { name: "Retry" })).toBeVisible();
});
