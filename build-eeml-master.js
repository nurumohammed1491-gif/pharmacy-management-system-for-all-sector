const fs = require("fs");

const input = "EEML-2024.txt";
const output = "eeml-2024-medicines.json";

const lines = fs.readFileSync(input, "utf8").split(/\r?\n/);

const medicines = [];

let category = "";
let subcategory = "";
let current = null;

function clean(s) {
  return s
    .replace(/\s+/g, " ")
    .replace(/[ \t]+$/g, "")
    .trim();
}

function saveCurrent() {
  if (!current) return;

  current.dosageFormStrength = clean(
    current.dosageFormStrength || ""
  );

  if (current.genericName && current.dosageFormStrength) {
    medicines.push(current);
  }

  current = null;
}

/*
 * Only parse the actual medicine-list section.
 * Contents/index pages are before this range.
 */
for (let i = 567; i < Math.min(lines.length, 2562); i++) {
  const raw = lines[i];
  const line = clean(raw);

  if (!line) continue;

  // Main therapeutic classification
  const main = line.match(/^([A-Z]{2})\.000\.\s*(.+)$/);
  if (main) {
    saveCurrent();
    category = clean(main[2]);
    subcategory = "";
    continue;
  }

  // Sub-classification, e.g. AI.101. Penicillins
  const sub = line.match(
    /^([A-Z]{2})\.(\d{3})\.?\s*(.+)$/
  );

  if (
    sub &&
    !/^\d+\s+/.test(line) &&
    !/^\d+\s+[A-Za-z]/.test(line)
  ) {
    saveCurrent();
    subcategory = clean(sub[3]);
    continue;
  }

  /*
   * Medicine row:
   * 1 Amoxicillin (Access) Capsule ...
   * 2 Ceftriaxone (Watch) Injection ...
   *
   * The dosage information may continue on following lines.
   */
  const medicine = line.match(
    /^(\d+)\s+(.+?)(?:\s+\((Access|Watch|Reserve)\))?\s+(.+)$/
  );

  if (medicine) {
    saveCurrent();

    let genericName = clean(medicine[2]);
    let aware = medicine[3] || "";

    // Some names contain classification in parentheses
    // and the regex may leave it inside the generic name.
    const awareInName = genericName.match(
      /\s+\((Access|Watch|Reserve)\)\s*$/i
    );

    if (!aware && awareInName) {
      aware = awareInName[1];
      genericName = genericName.replace(
        /\s+\((Access|Watch|Reserve)\)\s*$/i,
        ""
      );
    }

    current = {
      genericName,
      aware,
      category,
      subcategory,
      dosageFormStrength: clean(medicine[4]),
      source: "Ethiopian Essential Medicines List",
      edition: "Seventh Edition",
      year: 2024,
      documentNo: "EFDA/GDL/067",
      versionNo: "007"
    };

    continue;
  }

  /*
   * Continuation lines belonging to the current medicine.
   * Ignore document headers/footers.
   */
  if (
    current &&
    !/^Document No\./i.test(line) &&
    !/^Version No\./i.test(line) &&
    !/^Ethiopian Essential Medicines List$/i.test(line) &&
    !/^S\.\s*No/i.test(line)
  ) {
    // Ignore footnote-only lines
    if (!/^\*/.test(line)) {
      current.dosageFormStrength += " " + line;
    }
  }
}

saveCurrent();

/*
 * Remove obvious duplicates caused by PDF page formatting.
 */
const unique = [];
const seen = new Set();

for (const item of medicines) {
  const key = [
    item.genericName.toLowerCase(),
    item.aware.toLowerCase(),
    item.category.toLowerCase(),
    item.subcategory.toLowerCase(),
    item.dosageFormStrength.toLowerCase()
  ].join("|");

  if (!seen.has(key)) {
    seen.add(key);
    unique.push(item);
  }
}

fs.writeFileSync(
  output,
  JSON.stringify(unique, null, 2),
  "utf8"
);

console.log("======================================");
console.log("EEML MASTER LIST CREATED");
console.log("======================================");
console.log("Input :", input);
console.log("Output:", output);
console.log("Raw records   :", medicines.length);
console.log("Unique records:", unique.length);
console.log("======================================");

console.log("\nFIRST 20 RECORDS:\n");

unique.slice(0, 20).forEach((m, i) => {
  console.log(
    `${i + 1}. ${m.genericName} | ${m.aware || "-"} | ${m.dosageFormStrength}`
  );
});
