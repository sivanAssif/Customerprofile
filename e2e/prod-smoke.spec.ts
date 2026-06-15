import { test, expect } from "@playwright/test";

// בדיקת עשן לסביבה החיה (read-only). רצה רק כאשר PROD_BASE_URL מוגדר.
test.skip(!process.env.PROD_BASE_URL, "מריץ רק מול הסביבה החיה (PROD_BASE_URL)");

test("פרודקשן: התחברות, לוח לקוחות, וטעינת טאבי הפרופיל", async ({ page }) => {
  // הפניה למסך התחברות
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);

  // התחברות כמנהל פרויקט
  await page.fill('input[name="email"]', "pm@galor.com");
  await page.fill('input[name="password"]', "travel");
  await page.click('button[type="submit"]');

  await expect(page.getByRole("heading", { name: "לקוחות" })).toBeVisible();
  await expect(page.getByText("Magic Carpet Travel")).toBeVisible();

  // כניסה לפרופיל הלקוח (read-only)
  await page.getByText("Magic Carpet Travel").click();
  await expect(page.getByRole("heading", { name: "Magic Carpet Travel" })).toBeVisible();

  // מפת תהליכים נטענת מול ה-DB החי
  await page.getByRole("link", { name: "מפת תהליכים" }).click();
  await expect(page.getByRole("heading", { name: "מפת התהליכים ב-TravelBooster" })).toBeVisible();

  // מחזור חיים — שער המעבר מחושב מול הנתונים
  await page.getByRole("link", { name: "מחזור חיים" }).click();
  await expect(page.getByText("שער המעבר לשלב הבא").first()).toBeVisible();

  // מסמך המעבר נבנה אוטומטית מהפרופיל
  await page.getByRole("link", { name: "מעבר לתמיכה" }).click();
  await expect(page.getByText("מסמך מעבר לתמיכה").first()).toBeVisible();
});
