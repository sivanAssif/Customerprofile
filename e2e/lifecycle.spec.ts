import { test, expect } from "@playwright/test";
import { getStage } from "../src/lib/lifecycle.config";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "pm@galor.com");
  await page.fill('input[name="password"]', "travel");
  await page.click('button[type="submit"]');
  await expect(page.getByRole("heading", { name: "לקוחות" })).toBeVisible();
}

test("מנהל פרויקט משלים צעדים ומאשר מעבר שלב הכנה → פיתוח", async ({ page }) => {
  await login(page);

  // יצירת לקוח ייעודי לבדיקה (אידמפוטנטי)
  await page.getByRole("button", { name: "+ לקוח חדש" }).click();
  const name = "E2E מחזור חיים " + Date.now();
  await page.fill('input[name="name"]', name);
  await page.getByRole("button", { name: "צור פרופיל" }).click();

  // עברנו לעמוד הפרופיל
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await page.getByRole("link", { name: "מחזור חיים" }).click();

  // בתחילה השער חסום
  await expect(page.getByText("תנאי השער טרם הושלמו")).toBeVisible();

  // סימון כל הצעדים הנדרשים של שלב ההכנה כ"הושלם"
  const prep = getStage("prep")!;
  for (const step of prep.steps.filter((s) => s.required)) {
    const row = page.getByTestId(`step-${step.key}`);
    await row.getByRole("button", { name: "הושלם", exact: true }).click();
  }

  // כעת השער פתוח וכפתור האישור מופיע
  const approve = page.getByRole("button", { name: "אשר מעבר לשלב הבא" });
  await expect(approve).toBeVisible();
  await approve.click();

  // הכותרת מציגה כעת את שלב הפיתוח כשלב הנוכחי
  await expect(page.getByText("פיתוח, בדיקות ותיעדוף").first()).toBeVisible();
  await expect(page.getByText("שלב נוכחי").first()).toBeVisible();
});
