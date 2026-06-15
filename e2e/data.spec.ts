import { test, expect } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.fill('input[name="email"]', "pm@galor.com");
  await page.fill('input[name="password"]', "travel");
  await page.click('button[type="submit"]');
  await expect(page.getByRole("heading", { name: "לקוחות" })).toBeVisible();
}

test("הוספת איש קשר בטאב הנתונים", async ({ page }) => {
  await login(page);

  await page.getByRole("button", { name: "+ לקוח חדש" }).click();
  const name = "E2E נתונים " + Date.now();
  await page.fill('input[name="name"]', name);
  await page.getByRole("button", { name: "צור פרופיל" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();

  await page.getByRole("link", { name: "נתונים", exact: true }).click();

  const contacts = page.locator('[data-section="contacts"]');
  await contacts.getByRole("button", { name: "+ איש קשר" }).click();
  await contacts.locator('[name="name"]').fill("דנה כהן");
  await contacts.locator('[name="role"]').fill("סמנכ\"לית תפעול");
  await contacts.getByRole("button", { name: "הוסף", exact: true }).click();

  await expect(contacts.getByText("דנה כהן")).toBeVisible();
});
