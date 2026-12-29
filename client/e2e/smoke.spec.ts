import { test, expect } from "@playwright/test";

test("register, create a folder, upload and log out", async ({ page }) => {
  const id = "e2e" + Date.now();
  await page.goto("http://localhost:3000/register", { waitUntil: "networkidle" });
  await page.getByLabel("Full name").fill("E2E Test");
  await page.getByLabel("Username").fill(id);
  await page.getByLabel("Email").fill(id + "@test.local");
  await page.getByLabel("Password", { exact: true }).fill("TestPass123!");
  await page.getByLabel("Confirm password", { exact: true }).fill("TestPass123!");
  const answer = page.waitForResponse((r) => r.url().includes("/auth/register") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Create account" }).click();
  console.log("Register status:", (await answer).status());
  await expect(page).toHaveURL(/dashboard/);

  await page.getByRole("link", { name: "My Drive" }).click();
  page.once("dialog", (dialog) => dialog.accept("Test folder"));
  await page.getByRole("button", { name: "New folder" }).click();
  await expect(page.getByRole("button", { name: "Test folder", exact: true })).toBeVisible();

  await page.locator('input[type="file"]').first().setInputFiles({ name: "hello.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByRole("button", { name: "hello.txt" })).toBeVisible();

  await page.getByRole("button", { name: "Profile menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/login/);
});
