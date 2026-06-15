import { test, expect } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "pm@galor.com");
  await page.fill('input[name="password"]', "travel");
  await page.click('button[type="submit"]');
  await expect(page.getByRole("heading", { name: "לקוחות" })).toBeVisible();
}

test("מילוי ואישור שדה במפת התהליכים מעדכן את המוכנות", async ({ page }) => {
  await login(page);

  // כניסה ללקוח הדמו
  await page.getByText("Magic Carpet Travel").click();
  await expect(page.getByRole("heading", { name: "Magic Carpet Travel" })).toBeVisible();

  // מעבר לטאב מפת תהליכים
  await page.getByRole("link", { name: "מפת תהליכים" }).click();
  await expect(page.getByRole("heading", { name: "מפת התהליכים ב-TravelBooster" })).toBeVisible();

  // שדה GDS: בחירת "שניהם" ואישור
  const gdsRow = page.getByTestId("field-gds");
  await gdsRow.getByRole("combobox").selectOption("both");
  await gdsRow.getByRole("button", { name: "מאושר", exact: true }).click();
  await expect(gdsRow.getByText("נשמר ✓")).toBeVisible();

  // חזרה לסקירה — GDS כבר לא ברשימת החסרים
  await page.getByRole("link", { name: "סקירה", exact: true }).click();
  await expect(page.getByText("מוכנות מפת התהליכים")).toBeVisible();
  await expect(page.getByText("ספק/י GDS")).toHaveCount(0);
});
