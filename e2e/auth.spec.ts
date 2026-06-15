import { test, expect } from "@playwright/test";

test("הפניית משתמש לא מחובר למסך התחברות", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
});

test("התחברות כמנהל פרויקט ומעבר ללוח הלקוחות", async ({ page }) => {
  await page.goto("/login");
  await page.fill('input[name="email"]', "pm@galor.com");
  await page.fill('input[name="password"]', "travel");
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL(/\/$|\/$/);
  await expect(page.getByRole("heading", { name: "לקוחות" })).toBeVisible();
  // הלקוח לדוגמה מה-seed
  await expect(page.getByText("Magic Carpet Travel")).toBeVisible();
  // שם המשתמש המחובר בסרגל העליון
  await expect(page.getByText("מנהל/ת פרויקט")).toBeVisible();
});

test("סיסמה שגויה מציגה שגיאה", async ({ page }) => {
  await page.goto("/login");
  await page.fill('input[name="email"]', "pm@galor.com");
  await page.fill('input[name="password"]', "wrong-password");
  await page.click('button[type="submit"]');
  await expect(page.getByText("אימייל או סיסמה שגויים")).toBeVisible();
});
