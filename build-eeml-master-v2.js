const fs = require("fs");

const INPUT = "EEML-2024.txt";
const OUTPUT = "eeml-2024-medicines-v2.json";

// From the PDF -layout output:
// Generic name occupies the left side.
// Dosage Form and Strength starts around column 35.
const DOSAGE_COL = 35;

const lines = fs.readFileSync(INPUT, "utf8").split(/\r?\n/);

let category = "";
let subcategory = "";
let current = null;
const records = [];

function clean(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
}

function extractAware(name) {
  const m = name.match(/\((Access|Watch|Reserve)\)\s*$/i);

  if (!m) {
    return {
      name: clean(name.replace(/\*/g, "")),
      aware: ""
    };
  }

  return {
    name: clean(
      name
        .replace(/\((Access|Watch|Reserve)\)\s*$/i, "")
        .replace(/\*/g, "")
    ),
    aware: m[1]
  };
}

function addCurrent() {
  if (!current) return;

  const parsed = extractAware(current.genericName);

  let aware = current.aware || parsed.aware || "";

  // Sometimes AWaRe appears on a wrapped line after the medicine name.
  if (!aware) {
    const m = current.dosageFormStrength.match(
      /\((Access|Watch|Reserve)\)\s*$/i
    );

    if (m) {
      aware = m[1];
      current.dosageFormStrength =
        current.dosageFormStrength
          .replace(/\((Access|Watch|Reserve)\)\s*$/i, "")
          .trim();
    }
  }

  const genericName = clean(parsed.name);

  if (!genericName) {
    current = null;
    return;
  }

  const dosageFormStrength = clean(current.dosageFormStrength);

  records.push({
    genericName,
    aware,
    category: clean(current.category),
    subcategory: clean(current.subcategory),
    dosageFormStrength,
    source: "EEML 2024"
  });

  current = null;
}

function isPageNoise(trimmed) {
  if (!trimmed) return true;

  return (
    /^Document No\./i.test(trimmed) ||
    /^Version No\./i.test(trimmed) ||
    /^Ethiopian Essential Medicines List$/i.test(trimmed) ||
    /^S\.\s*No/i.test(trimmed) ||
    /^Generic name/i.test(trimmed) ||
    /^Dosage Form and Strength/i.test(trimmed) ||
    /^\d+\s*$/.test(trimmed)
  );
}

for (let i = 567; i < Math.min(lines.length, 2562); i++) {
  const line = lines[i];
  const trimmed = line.trim();

  if (isPageNoise(trimmed)) continue;

  // Category, e.g.
  // GI.000.Gastrointestinal Medicine
  // AI.000.Anti-infectives
  const categoryMatch = trimmed.match(
    /^([A-Z]{2})\.000\.?\s*(.+?)(?=\s+[A-Z]{2}\.\d{3}\.?|$)/
  );

  if (categoryMatch) {
    addCurrent();
    category = clean(categoryMatch[2]);
    subcategory = "";
    continue;
  }

  // Subcategory, e.g.
  // AI.101. Penicillins
  // PM.100 Non-opioid and Non-steroidal Anti-inflammatory Medicines
  const subMatch = trimmed.match(
    /^([A-Z]{2})\.(?!000)(\d{3})\.?\s*(.+)$/
  );

  if (subMatch) {
    addCurrent();
    subcategory = clean(subMatch[3]);
    continue;
  }

  // Medicine start:
  // 1    Amoxicillin (Access)           Capsule...
  // 2    Amoxicillin + Clavulanic
  //      acid (Access)                  potassium...
  const medicineStart = line.match(/^\s*(\d+)\s{2,}/);

  if (medicineStart) {
    addCurrent();

    const left = line.slice(0, DOSAGE_COL);
    const right = line.slice(DOSAGE_COL);

    current = {
      number: Number(medicineStart[1]),
      genericName: clean(left.replace(/^\s*\d+\s*/, "")),
      dosageFormStrength: clean(right),
      aware: "",
      category,
      subcategory
    };

    const parsed = extractAware(current.genericName);

    if (parsed.aware) {
      current.aware = parsed.aware;
      current.genericName = parsed.name;
    }

    // Handle unusual case where AWaRe is on dosage side.
    const awareRight = current.dosageFormStrength.match(
      /\((Access|Watch|Reserve)\)/i
    );

    if (awareRight) {
      current.aware = awareRight[1];
      current.dosageFormStrength =
        current.dosageFormStrength
          .replace(/\((Access|Watch|Reserve)\)/gi, "")
          .trim();
    }

    continue;
  }

  if (!current) continue;

  // Ignore PDF footnotes such as:
  // * Aluminum hydroxide + Magnesium hydroxide...
  // * Other PPIs can be used as alternatives
  if (/^\*/.test(trimmed)) continue;

  const left = line.slice(0, DOSAGE_COL);
  const right = line.slice(DOSAGE_COL);

  const leftText = clean(left);
  const rightText = clean(right);

  // Wrapped generic-name continuation.
  // Example:
  //      Magnesium hydroxide
  //      + Sodium alginate +
  //      Simethicone*
  if (leftText) {
    current.genericName += " " + leftText.replace(/\*/g, "");
  }

  // Wrapped dosage continuation.
  if (rightText) {
    current.dosageFormStrength += " " + rightText;
  }

  // AWaRe may appear on a wrapped generic-name line.
  const aware = current.genericName.match(
    /\((Access|Watch|Reserve)\)/i
  );

  if (aware) {
    current.aware = aware[1];
    current.genericName =
      current.genericName
        .replace(/\((Access|Watch|Reserve)\)/gi, "")
        .trim();
  }

  // AWaRe may appear at the end of dosage information.
  const awareDosage = current.dosageFormStrength.match(
    /\((Access|Watch|Reserve)\)\s*$/i
  );

  if (awareDosage) {
    current.aware = awareDosage[1];
    current.dosageFormStrength =
      current.dosageFormStrength
        .replace(/\((Access|Watch|Reserve\))\s*$/i, "")
        .trim();
  }
}

addCurrent();

// Remove exact duplicate records.
const unique = [];
const seen = new Set();

for (const item of records) {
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
  OUTPUT,
  JSON.stringify(unique, null, 2),
  "utf8"
);

console.log("========================================");
console.log("EEML 2024 MASTER LIST V2");
console.log("========================================");
console.log("Raw records:    ", records.length);
console.log("Unique records: ", unique.length);
console.log("Output:         ", OUTPUT);
console.log("========================================");

console.log("\nFIRST 10 RECORDS:");
console.log(JSON.stringify(unique.slice(0, 10), null, 2));
