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

test("site navigation adapts across widths and right-aligns desktop actions", async ({ page }) => {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: "unauthorized" }),
    }),
  );
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");

  const primaryNav = page.getByRole("navigation", { name: "Primary" });
  const menuButton = page.getByRole("button", { name: "Toggle navigation" });
  await expect(menuButton).toBeVisible();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(primaryNav.getByRole("link", { name: "About" })).toBeHidden();

  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await expect(primaryNav.getByRole("link", { name: "About" })).toBeVisible();

  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 780 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      )
      .toBe(true);
  }

  await page.setViewportSize({ width: 1280, height: 780 });
  await expect(menuButton).toBeHidden();
  await expect(primaryNav.getByRole("link", { name: "About" })).toBeVisible();
  const aboutBounds = await primaryNav.getByRole("link", { name: "About" }).boundingBox();
  const loginBounds = await primaryNav.getByRole("link", { name: "Log in" }).boundingBox();
  const startedBounds = await primaryNav.getByRole("link", { name: "Get started" }).boundingBox();
  const navBounds = await primaryNav.boundingBox();
  const themeBounds = await page.getByRole("button", { name: "Switch to dark mode" }).boundingBox();
  if (!aboutBounds || !loginBounds || !startedBounds || !navBounds || !themeBounds) {
    throw new Error("Could not measure desktop header links");
  }
  expect(loginBounds.x).toBeGreaterThan(aboutBounds.x);
  expect(navBounds.x + navBounds.width - (startedBounds.x + startedBounds.width)).toBeLessThan(2);
  expect(startedBounds.x + startedBounds.width).toBeLessThan(themeBounds.x);
  await expect(
    page.getByRole("contentinfo").getByRole("navigation", { name: "Footer" }),
  ).toBeVisible();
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
