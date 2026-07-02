import { test, expect } from "@playwright/test";

test.describe("Agent cockpit — fraud call flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/agent");
  });

  test("simulating a fraud call surfaces a high-risk gauge and recommended block", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /ready for the next caller/i })).toBeVisible();

    await page.getByRole("button", { name: /likely fraud/i }).click();

    // Ringing → answer
    const answer = page.getByRole("button", { name: /^answer$/i });
    await expect(answer).toBeVisible();
    await answer.click();

    // Risk meter reads a critical score and blocks the agent
    const meter = page.getByRole("meter");
    await expect(meter).toHaveAttribute("aria-valuenow", "88");
    await expect(meter).toHaveAccessibleName(/critical/i);
    await expect(page.getByText(/block & escalate now/i)).toBeVisible();
  });

  test("ending a high-risk call routes it to the fraud queue", async ({ page }) => {
    await page.getByRole("button", { name: /synthetic voice/i }).click();
    await page.getByRole("button", { name: /^answer$/i }).click();
    await page.getByRole("button", { name: /end call/i }).click();

    await page.getByRole("link", { name: /fraud queue/i }).click();
    await expect(page.getByText(/robert vance/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /confirm fraud/i })).toBeVisible();
  });

  test("a trusted call does not raise a fraud event", async ({ page }) => {
    await page.getByRole("button", { name: /trusted caller/i }).click();
    await page.getByRole("button", { name: /^answer$/i }).click();
    await page.getByRole("button", { name: /end call/i }).click();

    await page.getByRole("link", { name: /fraud queue/i }).click();
    await expect(page.getByRole("heading", { name: /queue is clear/i })).toBeVisible();
  });
});
