import { test, expect } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "pm@galor.com");
  await page.fill('input[name="password"]', "travel");
  await page.click('button[type="submit"]');
  await expect(page.getByRole("heading", { name: "לקוחות" })).toBeVisible();
}

test("מידע ממפת התהליכים מופיע אוטומטית במסמך המעבר (החיבור נוהל 1→2)", async ({ page }) => {
  await login(page);

  await page.getByRole("button", { name: "+ לקוח חדש" }).click();
  const name = "E2E מעבר " + Date.now();
  await page.fill('input[name="name"]', name);
  await page.getByRole("button", { name: "צור פרופיל" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();

  // מילוי GDS במפת התהליכים
  await page.getByRole("link", { name: "מפת תהליכים" }).click();
  const gdsRow = page.getByTestId("field-gds");
  await gdsRow.getByRole("combobox").selectOption("both");
  await gdsRow.getByRole("button", { name: "מאושר", exact: true }).click();
  await expect(gdsRow.getByText("נשמר ✓")).toBeVisible();

  // מעבר לטאב מעבר לתמיכה — הערך מופיע אוטומטית
  await page.getByRole("link", { name: "מעבר לתמיכה" }).click();
  const docSection = page.getByText("מיפוי התהליכים ב-TB", { exact: false }).locator("..").locator("..");
  await expect(docSection.getByText("שניהם")).toBeVisible();
});

test("חתימת מעבר חסומה עד שמולאו התנאים", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: "+ לקוח חדש" }).click();
  const name = "E2E חתימה " + Date.now();
  await page.fill('input[name="name"]', name);
  await page.getByRole("button", { name: "צור פרופיל" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();

  await page.getByRole("link", { name: "מעבר לתמיכה" }).click();
  await expect(page.getByText("יש להשלים את תנאי המעבר לפני חתימה")).toBeVisible();
});
