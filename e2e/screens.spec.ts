import { test } from "@playwright/test";

test.use({ viewport: { width: 1100, height: 950 } });

test("capture screenshots", async ({ page }) => {
  await page.goto("/login");
  await page.screenshot({ path: "screenshots/01-login.png" });

  await page.fill('input[name="email"]', "pm@galor.com");
  await page.fill('input[name="password"]', "travel");
  await page.click('button[type="submit"]');
  await page.getByRole("heading", { name: "לקוחות" }).waitFor();
  await page.screenshot({ path: "screenshots/02-dashboard.png", fullPage: true });

  await page.getByText("Magic Carpet Travel").click();
  await page.getByRole("heading", { name: "Magic Carpet Travel" }).waitFor();
  await page.screenshot({ path: "screenshots/03-overview.png", fullPage: true });

  await page.getByRole("link", { name: "מפת תהליכים" }).click();
  await page.getByRole("heading", { name: "מפת התהליכים ב-TravelBooster" }).waitFor();
  await page.screenshot({ path: "screenshots/04-process-map.png", fullPage: true });

  await page.getByRole("link", { name: "מחזור חיים" }).click();
  await page.getByText("שער המעבר לשלב הבא").first().waitFor();
  await page.screenshot({ path: "screenshots/05-lifecycle.png", fullPage: true });

  await page.getByRole("link", { name: "מעבר לתמיכה" }).click();
  await page.getByText("מסמך מעבר לתמיכה").first().waitFor();
  await page.screenshot({ path: "screenshots/06-handover.png", fullPage: true });
});
