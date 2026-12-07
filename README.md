# Pencatatan Keuangan

A personal finance tracker in Indonesian Rupiah. Record income and spending by hand or from a receipt photo, set a monthly budget for each category, and see each month at a glance.

## Tech Stack

- **Next.js 16** (App Router, Server Components, Server Actions) with **React 19**
- **TypeScript** and **Bun** (package manager, runtime and test runner)
- **PostgreSQL 17** with **Drizzle ORM**
- **Tailwind CSS 4** and **shadcn/ui**
- **Tesseract OCR**, **poppler** and **sharp** for reading receipts
- **Docker Compose** runs the app and the database together

## Features

- **Monthly dashboard**: pick a month to see:
  - income, spending and balance
  - budget vs. spending chart
  - progress toward each category's target
- **Transactions**: add, edit and delete income or spending. Deleting asks for confirmation. The table loads more rows on demand.
- **Categories**: spending is Makanan, Transportasi, Belanja, Tagihan, Hiburan, Kesehatan, Perjalanan and Lainnya; income is Gaji and Lainnya.
- **Category targets**: set a monthly spending limit for each category. Categories over their limit are shown in red with how much they went over.
- **Receipt upload**: upload a receipt image or PDF. The app reads it and fills in a transaction for you to check before saving.

## OCR

Receipts are read on the server, inside the Docker image, by Tesseract. No cloud service or AI model is used.

1. **Upload**: the browser streams the file to `POST /api/struk`. The route accepts JPG, PNG and PDF and rejects requests from other origins. PDFs are converted to images with `pdftoppm`.
2. **Preprocess**: sharp makes several versions of the image: the raw image, a grayscale version (rotated, resized to 2000 px, normalized), and a contrast-enhanced (CLAHE) version.
3. **Read**: Tesseract (`ind+eng`) runs four passes over these versions with different page layouts. Progress streams back to the "Membaca Struk" screen.
4. **Parse**: a rule-based parser finds the total, date and merchant in each pass, then takes a vote. When the passes disagree on the amount, it is flagged for the user to check. The category is a guess based on the merchant.
5. **Review**: the "Periksa Struk" dialog shows the receipt next to the fields it read. Nothing is saved until the user confirms.
