/**
 * Demo dataset for HAT Asset Lifecycle Hub.
 *
 * Safe to run repeatedly: every record is keyed on a natural business key
 * (employee code, asset tag, kit name), so re-running refreshes rather than
 * duplicates. It never touches assets that arrived through a TOPdesk import.
 */
import { PrismaClient, Prisma } from "@prisma/client";

const prisma = new PrismaClient();


function day(offsetDays: number): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date;
}

const employees = [
  { employeeCode: "EMP-1001", fullName: "Anucha Boonmee", email: "anucha.boonmee@hat.example", department: "Information Technology", costCenter: "CC-1000", managerName: "Kanya Srisuk", jobTitle: "IT Support Engineer", startDate: day(-720) },
  { employeeCode: "EMP-1002", fullName: "Kanya Srisuk", email: "kanya.srisuk@hat.example", department: "Information Technology", costCenter: "CC-1000", managerName: "Pichai Wong", jobTitle: "IT Manager", startDate: day(-1500) },
  { employeeCode: "EMP-1003", fullName: "Pichai Wong", email: "pichai.wong@hat.example", department: "Operations", costCenter: "CC-2000", managerName: null, jobTitle: "Operations Director", startDate: day(-2100) },
  { employeeCode: "EMP-1004", fullName: "Siriporn Chaiyo", email: "siriporn.chaiyo@hat.example", department: "Human Resources", costCenter: "CC-3000", managerName: "Pichai Wong", jobTitle: "HR Business Partner", startDate: day(-980) },
  { employeeCode: "EMP-1005", fullName: "Nattapong Rakkiat", email: "nattapong.rakkiat@hat.example", department: "Finance", costCenter: "CC-4000", managerName: "Pichai Wong", jobTitle: "Financial Controller", startDate: day(-1320) },
  { employeeCode: "EMP-1006", fullName: "Wanida Thongdee", email: "wanida.thongdee@hat.example", department: "Sales", costCenter: "CC-5000", managerName: "Pichai Wong", jobTitle: "Account Manager", startDate: day(-450) },
  { employeeCode: "EMP-1007", fullName: "Somchai Petchara", email: "somchai.petchara@hat.example", department: "Workshop", costCenter: "CC-6000", managerName: "Pichai Wong", jobTitle: "Workshop Supervisor", startDate: day(-1100) },
  { employeeCode: "EMP-1008", fullName: "Praewa Sunthorn", email: "praewa.sunthorn@hat.example", department: "Marketing", costCenter: "CC-5100", managerName: "Wanida Thongdee", jobTitle: "Marketing Executive", startDate: day(-260) },
  { employeeCode: "EMP-1009", fullName: "Thanakorn Lertsak", email: "thanakorn.lertsak@hat.example", department: "Operations", costCenter: "CC-2000", managerName: "Pichai Wong", jobTitle: "Logistics Coordinator", startDate: day(-610) },
  { employeeCode: "EMP-1010", fullName: "Malee Jindarat", email: "malee.jindarat@hat.example", department: "Sales", costCenter: "CC-5000", managerName: "Wanida Thongdee", jobTitle: "Sales Representative", startDate: day(-820) },
];

type SeedAsset = {
  assetTag: string;
  serialNumber: string;
  category: string;
  subcategory?: string;
  brand: string;
  model: string;
  specification?: string;
  purchasePrice: number;
  purchaseDaysAgo: number;
  warrantyInDays: number;
  supplier: string;
  financeAssetNumber: string;
};

const assets: SeedAsset[] = [
  { assetTag: "HAT-LT-0001", serialNumber: "SN-LT-84920011", category: "Laptop", subcategory: "Business", brand: "Dell", model: "Latitude 5450", specification: "i7-1355U / 16GB / 512GB SSD", purchasePrice: 42500, purchaseDaysAgo: 400, warrantyInDays: 330, supplier: "SIS Distribution", financeAssetNumber: "FA-2024-0101" },
  { assetTag: "HAT-LT-0002", serialNumber: "SN-LT-84920012", category: "Laptop", subcategory: "Business", brand: "Dell", model: "Latitude 5450", specification: "i7-1355U / 16GB / 512GB SSD", purchasePrice: 42500, purchaseDaysAgo: 400, warrantyInDays: 330, supplier: "SIS Distribution", financeAssetNumber: "FA-2024-0102" },
  { assetTag: "HAT-LT-0003", serialNumber: "SN-LT-84920013", category: "Laptop", subcategory: "Engineering", brand: "Lenovo", model: "ThinkPad P14s", specification: "Ryzen 7 / 32GB / 1TB SSD", purchasePrice: 58900, purchaseDaysAgo: 760, warrantyInDays: 40, supplier: "Synnex", financeAssetNumber: "FA-2023-0210" },
  { assetTag: "HAT-LT-0004", serialNumber: "SN-LT-84920014", category: "Laptop", subcategory: "Business", brand: "HP", model: "EliteBook 840 G10", specification: "i5-1345U / 16GB / 512GB SSD", purchasePrice: 39900, purchaseDaysAgo: 220, warrantyInDays: 875, supplier: "SIS Distribution", financeAssetNumber: "FA-2025-0044" },
  { assetTag: "HAT-LT-0005", serialNumber: "SN-LT-84920015", category: "Laptop", subcategory: "Business", brand: "HP", model: "EliteBook 840 G10", specification: "i5-1345U / 16GB / 512GB SSD", purchasePrice: 39900, purchaseDaysAgo: 220, warrantyInDays: 875, supplier: "SIS Distribution", financeAssetNumber: "FA-2025-0045" },
  { assetTag: "HAT-LT-0006", serialNumber: "SN-LT-84920016", category: "Laptop", subcategory: "Field", brand: "Acer", model: "TravelMate P4", specification: "i5 / 8GB / 256GB SSD", purchasePrice: 27900, purchaseDaysAgo: 900, warrantyInDays: -80, supplier: "Advice", financeAssetNumber: "FA-2023-0311" },
  { assetTag: "HAT-MN-0001", serialNumber: "SN-MN-55130021", category: "Monitor", subcategory: "24 inch", brand: "Dell", model: "P2422H", purchasePrice: 6900, purchaseDaysAgo: 400, warrantyInDays: 330, supplier: "SIS Distribution", financeAssetNumber: "FA-2024-0130" },
  { assetTag: "HAT-MN-0002", serialNumber: "SN-MN-55130022", category: "Monitor", subcategory: "24 inch", brand: "Dell", model: "P2422H", purchasePrice: 6900, purchaseDaysAgo: 400, warrantyInDays: 330, supplier: "SIS Distribution", financeAssetNumber: "FA-2024-0131" },
  { assetTag: "HAT-MN-0003", serialNumber: "SN-MN-55130023", category: "Monitor", subcategory: "27 inch", brand: "LG", model: "27QN880", purchasePrice: 11500, purchaseDaysAgo: 250, warrantyInDays: 845, supplier: "Synnex", financeAssetNumber: "FA-2025-0061" },
  { assetTag: "HAT-MN-0004", serialNumber: "SN-MN-55130024", category: "Monitor", subcategory: "27 inch", brand: "LG", model: "27QN880", purchasePrice: 11500, purchaseDaysAgo: 250, warrantyInDays: 845, supplier: "Synnex", financeAssetNumber: "FA-2025-0062" },
  { assetTag: "HAT-MN-0005", serialNumber: "SN-MN-55130025", category: "Monitor", subcategory: "24 inch", brand: "Samsung", model: "S24C360", purchasePrice: 5400, purchaseDaysAgo: 120, warrantyInDays: 975, supplier: "Advice", financeAssetNumber: "FA-2025-0140" },
  { assetTag: "HAT-MB-0001", serialNumber: "SN-MB-77410031", category: "Mobile Phone", subcategory: "Smartphone", brand: "Samsung", model: "Galaxy A55", specification: "8GB / 256GB", purchasePrice: 14900, purchaseDaysAgo: 180, warrantyInDays: 185, supplier: "AIS Business", financeAssetNumber: "FA-2025-0088" },
  { assetTag: "HAT-MB-0002", serialNumber: "SN-MB-77410032", category: "Mobile Phone", subcategory: "Smartphone", brand: "Apple", model: "iPhone 15", specification: "128GB", purchasePrice: 32900, purchaseDaysAgo: 330, warrantyInDays: 35, supplier: "AIS Business", financeAssetNumber: "FA-2024-0290" },
  { assetTag: "HAT-MB-0003", serialNumber: "SN-MB-77410033", category: "Mobile Phone", subcategory: "Rugged", brand: "Samsung", model: "Galaxy XCover 7", purchasePrice: 18900, purchaseDaysAgo: 90, warrantyInDays: 640, supplier: "AIS Business", financeAssetNumber: "FA-2025-0175" },
  { assetTag: "HAT-MS-0001", serialNumber: "SN-MS-11220041", category: "Mouse", brand: "Logitech", model: "MX Master 3S", purchasePrice: 3590, purchaseDaysAgo: 200, warrantyInDays: 530, supplier: "Advice", financeAssetNumber: "FA-2025-0051" },
  { assetTag: "HAT-MS-0002", serialNumber: "SN-MS-11220042", category: "Mouse", brand: "Logitech", model: "M240", purchasePrice: 690, purchaseDaysAgo: 200, warrantyInDays: 530, supplier: "Advice", financeAssetNumber: "FA-2025-0052" },
  { assetTag: "HAT-MS-0003", serialNumber: "SN-MS-11220043", category: "Mouse", brand: "Logitech", model: "M240", purchasePrice: 690, purchaseDaysAgo: 200, warrantyInDays: 530, supplier: "Advice", financeAssetNumber: "FA-2025-0053" },
  { assetTag: "HAT-KB-0001", serialNumber: "SN-KB-33440051", category: "Keyboard", brand: "Logitech", model: "MX Keys S", purchasePrice: 4290, purchaseDaysAgo: 200, warrantyInDays: 530, supplier: "Advice", financeAssetNumber: "FA-2025-0071" },
  { assetTag: "HAT-KB-0002", serialNumber: "SN-KB-33440052", category: "Keyboard", brand: "Logitech", model: "K380", purchasePrice: 1290, purchaseDaysAgo: 200, warrantyInDays: 530, supplier: "Advice", financeAssetNumber: "FA-2025-0072" },
  { assetTag: "HAT-DK-0001", serialNumber: "SN-DK-99880061", category: "Docking Station", brand: "Dell", model: "WD19S", purchasePrice: 7900, purchaseDaysAgo: 400, warrantyInDays: 330, supplier: "SIS Distribution", financeAssetNumber: "FA-2024-0155" },
  { assetTag: "HAT-HS-0001", serialNumber: "SN-HS-66770071", category: "Headset", brand: "Jabra", model: "Evolve2 40", purchasePrice: 4900, purchaseDaysAgo: 150, warrantyInDays: 580, supplier: "Synnex", financeAssetNumber: "FA-2025-0099" },
];

const kits = [
  {
    name: "Office Employee",
    description: "Standard desk setup for office-based staff",
    jobTitle: "Office Employee",
    items: [
      { category: "Laptop", quantity: 1, isMandatory: true },
      { category: "Monitor", quantity: 2, isMandatory: true },
      { category: "Mouse", quantity: 1, isMandatory: true },
      { category: "Keyboard", quantity: 1, isMandatory: true },
    ],
  },
  {
    name: "Manager",
    description: "Setup for managers who travel between sites",
    jobTitle: "Manager",
    items: [
      { category: "Laptop", quantity: 1, isMandatory: true },
      { category: "Monitor", quantity: 2, isMandatory: true },
      { category: "Docking Station", quantity: 1, isMandatory: true },
      { category: "Mobile Phone", quantity: 1, isMandatory: true },
    ],
  },
  {
    name: "Workshop Supervisor",
    description: "Mobile-first setup for the workshop floor",
    jobTitle: "Workshop Supervisor",
    items: [
      { category: "Laptop", quantity: 1, isMandatory: true },
      { category: "Mobile Phone", quantity: 1, isMandatory: true },
      { category: "Headset", quantity: 1, isMandatory: true },
      { category: "Monitor", quantity: 1, isMandatory: false, notes: "Optional — only for supervisors with a desk" },
    ],
  },
];

const accounts = [
  { email: "it.admin@hat.example", fullName: "Anucha Boonmee", role: "it_admin" as const, employeeCode: "EMP-1001" },
  { email: "hr@hat.example", fullName: "Siriporn Chaiyo", role: "hr" as const, employeeCode: "EMP-1004" },
  { email: "finance@hat.example", fullName: "Nattapong Rakkiat", role: "finance" as const, employeeCode: "EMP-1005" },
  { email: "manager@hat.example", fullName: "Wanida Thongdee", role: "manager" as const, employeeCode: "EMP-1006" },
  { email: "employee@hat.example", fullName: "Praewa Sunthorn", role: "employee" as const, employeeCode: "EMP-1008" },
];

const SEED_ACTOR = "Seed script <seed@hat.example>";

async function main() {
  console.log("Seeding demo data…");

  // --- Employees -----------------------------------------------------------
  for (const employee of employees) {
    await prisma.employee.upsert({
      where: { employeeCode: employee.employeeCode },
      update: { ...employee, employmentStatus: "active", lastWorkingDate: null },
      create: { ...employee, employmentStatus: "active" },
    });
  }
  const employeeByCode = new Map(
    (await prisma.employee.findMany({ where: { employeeCode: { in: employees.map((e) => e.employeeCode) } } })).map((e) => [e.employeeCode, e]),
  );

  // --- Accounts ------------------------------------------------------------
  for (const account of accounts) {
    const employee = employeeByCode.get(account.employeeCode);
    await prisma.appUser.upsert({
      where: { email: account.email },
      update: { fullName: account.fullName, role: account.role, employeeId: employee?.id, isActive: true },
      create: { email: account.email, fullName: account.fullName, role: account.role, employeeId: employee?.id },
    });
  }

  // --- Asset kits ----------------------------------------------------------
  for (const kit of kits) {
    const existing = await prisma.assetKit.findUnique({ where: { name: kit.name } });
    if (existing) {
      await prisma.assetKitItem.deleteMany({ where: { kitId: existing.id } });
      await prisma.assetKit.update({
        where: { id: existing.id },
        data: { description: kit.description, jobTitle: kit.jobTitle, items: { create: kit.items } },
      });
    } else {
      await prisma.assetKit.create({
        data: { name: kit.name, description: kit.description, jobTitle: kit.jobTitle, items: { create: kit.items } },
      });
    }
  }

  // --- Reset demo assets ---------------------------------------------------
  const demoTags = assets.map((a) => a.assetTag);
  const existingDemo = await prisma.asset.findMany({ where: { assetTag: { in: demoTags } }, select: { id: true } });
  const demoIds = existingDemo.map((a) => a.id);
  if (demoIds.length) {
    await prisma.hrChecklistItem.deleteMany({ where: { assetId: { in: demoIds } } });
    await prisma.assetEvent.deleteMany({ where: { assetId: { in: demoIds } } });
    await prisma.assetAssignment.deleteMany({ where: { assetId: { in: demoIds } } });
    await prisma.repair.deleteMany({ where: { assetId: { in: demoIds } } });
  }
  await prisma.hrRequest.deleteMany({ where: { createdBy: SEED_ACTOR } });

  for (const asset of assets) {
    const data = {
      serialNumber: asset.serialNumber,
      category: asset.category,
      subcategory: asset.subcategory ?? null,
      brand: asset.brand,
      model: asset.model,
      specification: asset.specification ?? null,
      purchaseDate: day(-asset.purchaseDaysAgo),
      purchasePrice: new Prisma.Decimal(asset.purchasePrice),
      currency: "THB",
      warrantyExpiryDate: day(asset.warrantyInDays),
      supplier: asset.supplier,
      financeAssetNumber: asset.financeAssetNumber,
      currentStatus: "available" as const,
      conditionGrade: "good" as const,
      currentEmployeeId: null,
      currentDepartment: null,
      currentCostCenter: null,
    };
    await prisma.asset.upsert({ where: { assetTag: asset.assetTag }, update: data, create: { assetTag: asset.assetTag, ...data } });
  }
  const assetByTag = new Map((await prisma.asset.findMany({ where: { assetTag: { in: demoTags } } })).map((a) => [a.assetTag, a]));

  for (const asset of assetByTag.values()) {
    await prisma.assetEvent.create({
      data: {
        assetId: asset.id,
        eventType: "received_stock",
        eventAt: asset.purchaseDate ?? day(-400),
        newValue: { currentStatus: "available", supplier: asset.supplier },
        performedBy: SEED_ACTOR,
        remarks: "Goods receipt from supplier",
      },
    });
  }

  // --- Assignments ---------------------------------------------------------
  async function assign(tag: string, code: string, opts: { daysAgo: number; reason?: "onboarding" | "replacement" | "transfer" | "temporary" | "loan"; accessories: string[] }) {
    const asset = assetByTag.get(tag)!;
    const employee = employeeByCode.get(code)!;
    const assignedAt = day(-opts.daysAgo);

    await prisma.assetAssignment.create({
      data: {
        assetId: asset.id,
        employeeId: employee.id,
        assignedAt,
        assignmentReason: opts.reason ?? "onboarding",
        handoverCondition: "good",
        accessoriesGiven: opts.accessories,
        signedByItAt: assignedAt,
        signedByEmployeeAt: assignedAt,
        createdBy: SEED_ACTOR,
      },
    });
    await prisma.asset.update({
      where: { id: asset.id },
      data: {
        currentStatus: "assigned",
        currentEmployeeId: employee.id,
        currentDepartment: employee.department,
        currentCostCenter: employee.costCenter,
      },
    });
    await prisma.assetEvent.create({
      data: {
        assetId: asset.id,
        eventType: "assigned",
        eventAt: assignedAt,
        newValue: { currentStatus: "assigned", employeeName: employee.fullName, accessories: opts.accessories },
        performedBy: SEED_ACTOR,
      },
    });
  }

  await assign("HAT-LT-0001", "EMP-1002", { daysAgo: 380, accessories: ["Power adapter / charger", "Laptop bag"] });
  await assign("HAT-MN-0001", "EMP-1002", { daysAgo: 380, accessories: ["HDMI / DisplayPort cable"] });
  await assign("HAT-MN-0002", "EMP-1002", { daysAgo: 380, accessories: ["HDMI / DisplayPort cable"] });
  await assign("HAT-DK-0001", "EMP-1002", { daysAgo: 380, accessories: [] });
  await assign("HAT-MB-0002", "EMP-1002", { daysAgo: 320, accessories: ["Power adapter / charger", "SIM card"] });

  await assign("HAT-LT-0004", "EMP-1006", { daysAgo: 200, accessories: ["Power adapter / charger", "Laptop bag", "Mouse"] });
  await assign("HAT-MB-0001", "EMP-1006", { daysAgo: 170, accessories: ["Power adapter / charger", "SIM card"] });

  await assign("HAT-LT-0005", "EMP-1008", { daysAgo: 240, accessories: ["Power adapter / charger", "Laptop bag"] });
  await assign("HAT-MS-0001", "EMP-1008", { daysAgo: 240, accessories: [] });
  await assign("HAT-KB-0001", "EMP-1008", { daysAgo: 240, accessories: [] });
  await assign("HAT-MN-0003", "EMP-1008", { daysAgo: 240, accessories: ["HDMI / DisplayPort cable"] });

  await assign("HAT-LT-0003", "EMP-1007", { daysAgo: 700, accessories: ["Power adapter / charger"] });
  await assign("HAT-MB-0003", "EMP-1007", { daysAgo: 85, accessories: ["Power adapter / charger", "SIM card"] });
  await assign("HAT-HS-0001", "EMP-1007", { daysAgo: 140, accessories: [] });

  await assign("HAT-LT-0002", "EMP-1010", { daysAgo: 150, reason: "replacement", accessories: ["Power adapter / charger", "Laptop bag"] });
  await assign("HAT-MN-0004", "EMP-1010", { daysAgo: 150, accessories: ["HDMI / DisplayPort cable"] });

  // --- A completed loan, returned in good condition ------------------------
  {
    const asset = assetByTag.get("HAT-MS-0002")!;
    const employee = employeeByCode.get("EMP-1009")!;
    const assignedAt = day(-120);
    const returnedAt = day(-60);
    await prisma.assetAssignment.create({
      data: {
        assetId: asset.id,
        employeeId: employee.id,
        assignedAt,
        returnedAt,
        receivedByItAt: returnedAt,
        assignmentReason: "loan",
        handoverCondition: "good",
        returnCondition: "good",
        accessoriesGiven: [],
        accessoriesReturned: [],
        signedByItAt: assignedAt,
        signedByEmployeeAt: assignedAt,
        notes: "Short-term loan while the user's own mouse was replaced.",
        createdBy: SEED_ACTOR,
      },
    });
    await prisma.assetEvent.createMany({
      data: [
        { assetId: asset.id, eventType: "assigned", eventAt: assignedAt, newValue: { employeeName: employee.fullName }, performedBy: SEED_ACTOR },
        { assetId: asset.id, eventType: "returned", eventAt: returnedAt, newValue: { currentStatus: "available", returnCondition: "good" }, performedBy: SEED_ACTOR },
      ],
    });
  }

  // --- Two units under repair ---------------------------------------------
  for (const [tag, issue, vendor, ticket] of [
    ["HAT-LT-0006", "Keyboard not responding after liquid spill", "Acer Service Center", "TD-2026-00418"],
    ["HAT-MN-0005", "Dead pixels across the lower third of the panel", "Advice Service", "TD-2026-00455"],
  ] as const) {
    const asset = assetByTag.get(tag)!;
    await prisma.asset.update({ where: { id: asset.id }, data: { currentStatus: "repair", conditionGrade: "damaged" } });
    await prisma.repair.create({
      data: {
        assetId: asset.id,
        ticketReference: ticket,
        vendor,
        issueDescription: issue,
        repairStatus: "in_progress",
        sentDate: day(-12),
        repairCost: new Prisma.Decimal(tag === "HAT-LT-0006" ? 4800 : 0),
        createdBy: SEED_ACTOR,
      },
    });
    await prisma.assetEvent.create({
      data: { assetId: asset.id, eventType: "repair_started", eventAt: day(-12), newValue: { issueDescription: issue, vendor }, performedBy: SEED_ACTOR },
    });
  }

  // --- Offboarding case with an incomplete return --------------------------
  {
    const employee = employeeByCode.get("EMP-1010")!;
    const lastWorkingDate = day(5);
    const held = await prisma.asset.findMany({ where: { currentEmployeeId: employee.id } });

    const request = await prisma.hrRequest.create({
      data: {
        requestType: "offboarding",
        employeeId: employee.id,
        status: "in_progress",
        lastWorkingDate,
        fromDepartment: employee.department,
        fromCostCenter: employee.costCenter,
        returnProgress: "pending_it_return",
        notes: "Resignation effective at the end of the month. Laptop still with the employee.",
        createdBy: SEED_ACTOR,
        items: {
          create: held.map((asset) => ({
            assetId: asset.id,
            category: asset.category,
            description: `${asset.assetTag} — ${asset.model}`,
            status: "pending" as const,
          })),
        },
      },
      include: { items: true },
    });

    await prisma.employee.update({
      where: { id: employee.id },
      data: { employmentStatus: "resigned", lastWorkingDate },
    });

    // The monitor came back; the laptop has not.
    const monitorItem = request.items.find((item) => item.category === "Monitor");
    if (monitorItem?.assetId) {
      const returnedAt = day(-1);
      await prisma.hrChecklistItem.update({ where: { id: monitorItem.id }, data: { status: "returned", resolvedAt: returnedAt } });
      await prisma.assetAssignment.updateMany({
        where: { assetId: monitorItem.assetId, returnedAt: null },
        data: { returnedAt, receivedByItAt: returnedAt, returnCondition: "good", accessoriesReturned: ["HDMI / DisplayPort cable"] },
      });
      await prisma.asset.update({
        where: { id: monitorItem.assetId },
        data: { currentStatus: "available", currentEmployeeId: null, currentDepartment: null },
      });
      await prisma.assetEvent.create({
        data: { assetId: monitorItem.assetId, eventType: "returned", eventAt: returnedAt, newValue: { currentStatus: "available", returnCondition: "good" }, performedBy: SEED_ACTOR },
      });
    }
    await prisma.hrRequest.update({ where: { id: request.id }, data: { returnProgress: "partially_returned" } });
  }

  // --- One onboarding request waiting on IT --------------------------------
  {
    const employee = employeeByCode.get("EMP-1009")!;
    const kit = await prisma.assetKit.findUnique({ where: { name: "Office Employee" }, include: { items: true } });
    await prisma.hrRequest.create({
      data: {
        requestType: "onboarding",
        employeeId: employee.id,
        status: "submitted",
        effectiveDate: day(7),
        assetKitId: kit?.id,
        toDepartment: employee.department,
        toCostCenter: employee.costCenter,
        notes: "Moving from a shared workstation to a personal setup.",
        createdBy: SEED_ACTOR,
        items: {
          create: (kit?.items ?? []).map((item) => ({
            category: item.category,
            description: item.notes ?? null,
            quantity: item.quantity,
            status: "pending" as const,
          })),
        },
      },
    });
  }

  const counts = {
    employees: await prisma.employee.count(),
    assets: await prisma.asset.count(),
    assignments: await prisma.assetAssignment.count(),
    events: await prisma.assetEvent.count(),
    repairs: await prisma.repair.count(),
    hrRequests: await prisma.hrRequest.count(),
  };
  console.log("Seed complete:", counts);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
