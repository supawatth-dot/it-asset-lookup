/**
 * Builds a SYNTHETIC asset export used to exercise the import screen.
 *
 * The column names here are deliberately NOT the system's own field names:
 * the point is to prove that mapping is a decision the user makes, not a guess
 * the system makes. This file is not a TOPdesk export and does not claim to
 * reproduce TOPdesk's schema.
 */
import * as XLSX from "xlsx";
import { writeFileSync, mkdirSync } from "node:fs";

const HEADERS = [
  "Asset ID",
  "Object Number",
  "Serial No.",
  "Type",
  "Sub-type",
  "Make",
  "Model Name",
  "Configuration",
  "Acquired On",
  "Acquisition Cost",
  "Ccy",
  "Support Ends",
  "Vendor Name",
  "Finance Ref",
  "Object State",
  "Physical Condition",
  "Assigned Person ID",
  "Assigned Person",
  "Assigned Person Email",
  "Branch",
  "Cost Centre Code",
  "Remarks",
];

const rows = [
  ["TD-000101", "HAT-LT-1001", "SN-IMP-0001", "Laptop", "Business", "Dell", "Latitude 5440", "i5 / 16GB / 512GB", "12/03/2024", "41500", "THB", "12/03/2027", "SIS Distribution", "FA-2024-9001", "assigned", "good", "EMP-1003", "Pichai Wong", "pichai.wong@hat.example", "Operations", "CC-2000", "Imported from asset export"],
  ["TD-000102", "HAT-LT-1002", "SN-IMP-0002", "Laptop", "Business", "Dell", "Latitude 5440", "i5 / 16GB / 512GB", "12/03/2024", "41500", "THB", "12/03/2027", "SIS Distribution", "FA-2024-9002", "available", "good", "", "", "", "", "CC-1000", ""],
  ["TD-000103", "HAT-MN-1001", "SN-IMP-0003", "Monitor", "24 inch", "Dell", "P2423", "", "05/06/2024", "7200", "THB", "05/06/2027", "SIS Distribution", "FA-2024-9003", "available", "new", "", "", "", "", "CC-1000", ""],
  ["TD-000104", "HAT-MB-1001", "SN-IMP-0004", "Mobile Phone", "Smartphone", "Samsung", "Galaxy S24", "256GB", "20/01/2025", "28900", "THB", "20/01/2027", "AIS Business", "FA-2025-9004", "assigned", "good", "EMP-1003", "Pichai Wong", "pichai.wong@hat.example", "Operations", "CC-2000", ""],
  ["TD-000105", "HAT-DK-1001", "SN-IMP-0005", "Docking Station", "", "Dell", "WD22TB4", "", "20/01/2025", "8900", "THB", "20/01/2028", "SIS Distribution", "FA-2025-9005", "available", "new", "", "", "", "", "CC-1000", ""],
  ["TD-000106", "HAT-HS-1001", "SN-IMP-0006", "Headset", "", "Jabra", "Evolve2 30", "", "18/02/2025", "3200", "THB", "18/02/2027", "Synnex", "FA-2025-9006", "available", "good", "", "", "", "", "CC-1000", ""],
  // Deliberate problems, so the validation screen has something to show:
  ["TD-000107", "HAT-LT-1002", "SN-IMP-0007", "Laptop", "Business", "HP", "ProBook 450", "", "18/02/2025", "35900", "THB", "18/02/2028", "Advice", "FA-2025-9007", "available", "good", "", "", "", "", "CC-1000", "Duplicate asset tag — rejected on purpose"],
  ["TD-000108", "", "SN-IMP-0008", "Monitor", "27 inch", "LG", "27UP550", "", "18/02/2025", "10900", "THB", "18/02/2028", "Advice", "FA-2025-9008", "available", "good", "", "", "", "", "CC-1000", "No asset tag — rejected on purpose"],
  ["TD-000109", "HAT-KB-1001", "SN-IMP-0009", "", "", "Logitech", "K380", "", "not-a-date", "1290", "THB", "18/02/2028", "Advice", "FA-2025-9009", "available", "good", "", "", "", "", "CC-1000", "Missing category and an unreadable date — rejected on purpose"],
  ["TD-000110", "HAT-MS-1001", "SN-IMP-0001", "Mouse", "", "Logitech", "M240", "", "18/02/2025", "690", "THB", "18/02/2028", "Advice", "FA-2025-9010", "available", "good", "", "", "", "", "CC-1000", "Serial already used by another tag — rejected on purpose"],
];

const sheet = XLSX.utils.aoa_to_sheet([HEADERS, ...rows]);
const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, sheet, "Asset Export");

mkdirSync("samples", { recursive: true });
XLSX.writeFile(workbook, "samples/sample-asset-export.xlsx");
writeFileSync("samples/sample-asset-export.csv", XLSX.utils.sheet_to_csv(sheet), "utf8");

console.log("Wrote samples/sample-asset-export.xlsx and samples/sample-asset-export.csv");
