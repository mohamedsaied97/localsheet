# 📊 LocalSheet — Local-First Spreadsheet Auditor

**LocalSheet** is a 100% client-side web application for spreadsheet auditing, reconciliation, entity lifecycle tracing, and smart multi-column matching. Built to replace complex Excel workflows (`VLOOKUP`, `XLOOKUP`, `Power Query`) with a fast, zero-friction interface—**no sign-in required, and your files never leave your device**.

🔗 **Live Demo:** [https://localsheet-eight.vercel.app](https://localsheet-eight.vercel.app)

---

## ✨ Key Features

### 1. Reconcile & Diff
- Compare two spreadsheets (`File A` vs. `File B`) with flexible key and value column mapping.
- Automatic whitespace trimming, case-insensitive key matching, and numeric formatting normalization (`1,500` = `1500`).
- Detects duplicate keys, missing records (`Only in A` / `Only in B`), and exact numeric differences.
- Exports a structured 3-sheet Excel report (`Summary`, `Discrepancies`, `All_Results`).

### 2. Entity Trace & Timeline
- Reconstruct the complete chronological lifecycle of any asset, serial number, or order from a single movement log.
- Handles mixed date formats (Excel serial dates, `DD/MM/YYYY`, ISO timestamps) and automatically sorts events chronologically.
- Interactive Master-Detail view with status filters, instant search, and a visual vertical timeline.
- Exports `Summary`, `Latest_Status`, and `Full_Timeline` sheets.

### 3. Smart Match & Enrich
- Link base orders (e.g., ERP dispatch plans) to lookup transactions (e.g., WMS records) using **multi-column composite keys** (e.g., Branch + Item).
- **1-to-1 Non-Repeating Consumption:** Each lookup transaction is consumed once to prevent duplicate assignments.
- **2-Pass Split Quantity Matching (1-to-Many):** Automatically combines multiple split transactions whose quantities sum to the exact order quantity (e.g., `25 + 15 = 40`).
- Optional chronological date rules (match only transactions on or after the plan date).
- Exports a 4-sheet Excel workbook (`Summary`, `Enriched_Orders`, `Unmatched_Orders`, `Unused_WMS`).

### 4. Smart Import Engine (Mini Power Query)
- **Auto-Unmerge:** Automatically fills merged cells so headers and values aren't lost.
- **2D Table Detection:** Detects any number of tables per sheet—both stacked vertically and placed side-by-side horizontally—with Excel range coordinates (e.g., `A1:Y12`).
- **Multi-Sheet & Multi-Table Append:** Stack all sheets or multiple selected tables into a single unified dataset with `_Source_Sheet` and `_Source_Table` columns.
- **Custom Header Row & 2-Row Merged Headers:** Click any row to set it as the header or combine parent/child header rows.

### 5. Seamless UX & Built-in Sample Data
- **Persistent Workspace:** Switching between tabs keeps all uploaded files, mappings, and results intact until you clear them.
- **One-Click Sample Data:** Test all 3 modes immediately using built-in global sample datasets.

---

## 🔒 Privacy & Performance
- **100% Client-Side:** All parsing, matching, and Excel generation happen locally in your browser using `ArrayBuffer` and SheetJS. Zero backend, zero accounts, zero file uploads.
- **Built for Scale:** Uses `Map`-based $O(N)$ indexing and paginated tables to handle tens of thousands of rows smoothly.

---

## 🛠️ Tech Stack
- **Frontend:** React + Vite
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Spreadsheet Engine:** SheetJS (`xlsx`)

---

## 🚀 Run Locally

```bash
# 1. Clone the repository
git clone [https://github.com/mohamedsaied97/localsheet.git](https://github.com/mohamedsaied97/localsheet.git)
cd localsheet

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev

# 4. Build for production
npm run build