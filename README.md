# פרופיל לקוח · TravelBooster

מערכת לניהול **מחזור חיי לקוח סיטונאי** — מהקליטה (נוהל לקוח חדש) ועד המעבר לתמיכה השוטפת (נוהל מעבר לתמיכה), כרשומת "פרופיל לקוח" חיה אחת ב-DB.

במקום שלושה טפסים מנותקים: פרופיל אחד שצובר מידע לאורך הדרך, עם שלבים, שערי מעבר, אישורים מבוססי-תפקיד, ומסמך מעבר שמתמלא אוטומטית.

## יכולות
- **מפת תהליכים ב-TB** (טמפלייט מחודד): GDS, מערכות הפצה, מחירונים/אלוקציות, Special Deals, טיסות, קבוצות, הצעת מחיר, Pay by link, יכולות סליקה, פקודות יומן, דוחות ועוד — כל שדה עם סטטוס (ממתין/מאושר/לא רלוונטי) ובעל אחריות.
- **מנוע מחזור חיים**: 7 שלבים (הכנה → פיתוח/UAT → הדרכה → עלייה לאוויר → ייצוב → מעבר לתמיכה → תמיכה שוטפת), צעדים עם בעלי אחריות, ושערי מעבר עם אישור חתום ו-audit מלא.
- **מודולים תומכים**: אנשי קשר (כולל פוליטיקה ארגונית), מודולים, אינטגרציות, פיתוחים, תקלות, מאגר ידע, KPIs, פגישות.
- **מעבר לתמיכה**: תנאי מעבר (≥3 חודשים, עצמאות הלקוח, אין חוסמים), חתימת PM + תמיכה, ומסמך מעבר אוטומטי (כולל ייצוא PDF).
- עברית-first (RTL), הרשאות מבוססות-תפקיד (PM / מוצר / פיתוח / QA / תמיכה / CSM / הנהלה).

## סטאק
Next.js 16 (App Router) · React 19 · Tailwind v4 · Prisma 7 · PostgreSQL · jose (session).

## הרצה מקומית
DB מקומי הוא Postgres אמיתי דרך `embedded-postgres` (ללא Docker/התקנה).

```bash
npm install
npm run db:dev      # מפעיל Postgres מקומי על פורט 5433 — להשאיר פתוח בטרמינל נפרד
npm run db:migrate  # מחיל מיגרציות (פעם ראשונה)
npm run db:seed     # משתמשים לפי תפקיד + לקוח דמו
npm run dev         # http://localhost:3000
```

חשבונות הדגמה (סיסמה לכולם: `travel`): `pm@galor.com`, `product@galor.com`, `dev@galor.com`, `qa@galor.com`, `support@galor.com`, `csm@galor.com`.

## בדיקות
```bash
npm test                  # Unit (לוגיקת שלבים/שערים/מוכנות/הרשאות)
npm run test:integration  # Integration מול Postgres אמיתי (דורש db:dev רץ)
npm run test:e2e          # E2E בדפדפן (Playwright)
```

## פריסה ל-Vercel + Postgres מנוהל (Neon)
1. צרו DB ב-[Neon](https://neon.tech) (חינמי) והעתיקו את ה-connection string.
2. ב-Vercel הגדירו משתני סביבה:
   - `DATABASE_URL` = ה-connection string של Neon
   - `SESSION_SECRET` = מחרוזת אקראית ארוכה
   - `DEV_USER_PASSWORD` = (אופציונלי, ל-seed)
3. Vercel ירוץ `vercel-build` (`prisma generate && prisma migrate deploy && next build`) — המיגרציות יוחלו אוטומטית.
4. לאחר הפריסה הריצו פעם אחת seed מול ה-DB הענני (מקומית עם `DATABASE_URL` של Neon): `npm run db:seed`.

## מבנה
- `src/lib/lifecycle.config.ts` — **מקור האמת** של הנוהל (שלבים, צעדים, שערים, טמפלייט). חידוד הנוהל נעשה כאן.
- `src/lib/lifecycle.ts` — לוגיקה טהורה (שערים, מוכנות, חיבור הנהלים).
- `src/lib/*-ops.ts` — פעולות DB נבדקות.
- `src/lib/actions/*` — Server Actions (auth + הרשאות + revalidate).
- `prisma/schema.prisma` — מודל הנתונים.
