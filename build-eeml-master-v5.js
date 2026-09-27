const fs = require("fs");

const INPUT = "EEML-2024.txt";
const OUTPUT = "eeml-2024-medicines-v4.json";

const lines = fs.readFileSync(INPUT, "utf8").split(/\r?\n/);

let category = "";
let subcategory = "";
let current = null;

const records = [];

/*
 * Dosage-form keywords appearing in EEML.
 * We locate these in the original line instead of relying
 * on one fixed column because PDF text extraction shifts
 * columns on some pages.
 */
const dosageKeywords = [
  "Injection",
  "Powder for injection",
  "Powder for Injection",
  "Powder for oral",
  "Powder for Oral",
  "Tablet",
  "Capsule",
  "Tablet/capsule",
  "Tablet/Capsule",
  "Suspension",
  "Syrup",
  "Drops",
  "Drop",
  "Solution",
  "Oral solution",
  "Oral suspension",
  "Oral liquid",
  "Oral powder",
  "Suppository",
  "Cream",
  "Ointment",
  "Gel",
  "Lotion",
  "Eye drop",
  "Eye drops",
  "Eye Suspension",
  "Ear drop",
  "Ear drops",
  "Transdermal",
  "Patch",
  "Patches",
  "Infusion",
  "Intravenous infusion",
  "Concentrate",
  "Granules",
  "Sachet",
  "Implant",
  "Vaginal",
  "Rectal",
  "Nasal",
  "Inhalation",
  "Nebuliser",
  "Mouthwash",
  "Lozenge",
  "Dental",
  "Paint",
  "Shampoo",
  "Spray"
];

const dosageRegex = new RegExp(
  "(?:" +
    dosageKeywords
      .sort((a, b) => b.length - a.length)
      .map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|") +
  ")\\b",
  "i"
);

function clean(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .trim();
}

function removeStars(s) {
  return clean(s.replace(/\*/g, ""));
}

function extractAware(name) {
  const m = name.match(/\((Access|Watch|Reserve)\)\s*$/i);

  if (!m) {
    return {
      name: removeStars(name),
      aware: ""
    };
  }

  return {
    name: removeStars(
      name.replace(/\((Access|Watch|Reserve)\)\s*$/i, "")
    ),
    aware: m[1]
  };
}

function isNoise(line) {
  const t = clean(line);

  if (!t) return true;

  if (/^Document No\./i.test(t)) return true;
  if (/^Version No\./i.test(t)) return true;
  if (/^Ethiopian Essential Medicines List$/i.test(t)) return true;
  if (/^S\.\s*No/i.test(t)) return true;
  if (/^Generic name/i.test(t)) return true;
  if (/^Dosage Form and Strength/i.test(t)) return true;

  // Page-header lines sometimes become:
  // 1 Document No...
  // 8 Document No...
  if (/^\d+\s+Document No\./i.test(t)) return true;

  // Some extracted page headers contain both columns.
  if (
    /Document No\.\s*EFDA\/GDL\/067/i.test(t) &&
    /Version No\.\s*007/i.test(t)
  ) {
    return true;
  }

  return false;
}

function findDosageStart(text) {
  const m = text.match(dosageRegex);
  return m ? m.index : -1;
}

function addCurrent() {
  if (!current) return;

  let genericName = clean(current.genericName);
  let dosage = clean(current.dosageFormStrength);
  let aware = current.aware || "";

  // Remove PDF footnote text.
  dosage = dosage
    .replace(/\*\s+Other PPIs can be used as alternatives.*$/i, "")
    .replace(/\s+for the mass drug administration programs\.?$/i, "")
    .replace(/\s+be used as an alternative\.?$/i, "")
    .trim();

  // Fix common PDF extraction artifact.
  genericName = genericName
    .replace(/^Simethicone\s+Oral$/i, "Simethicone")
    .trim();

  const parsed = extractAware(genericName);

  genericName = parsed.name;
  if (!aware && parsed.aware) aware = parsed.aware;

  // Sometimes AWaRe is at the end of dosage text.
  const dosageAware = dosage.match(
    /\((Access|Watch|Reserve)\)\s*$/i
  );

  if (!aware && dosageAware) {
    aware = dosageAware[1];
    dosage = dosage.replace(
      /\((Access|Watch|Reserve)\)\s*$/i,
      ""
    ).trim();
  }

  // Occasionally the name itself contains an inline AWaRe.
  const inlineAware = genericName.match(
    /\((Access|Watch|Reserve)\)/i
  );

  if (!aware && inlineAware) {
    aware = inlineAware[1];
    genericName = genericName
      .replace(/\((Access|Watch|Reserve)\)/gi, "")
      .trim();
  }

  if (!genericName) {
    current = null;
    return;
  }

  // Reject obvious page-header corruption.
  if (
    /Document No\.|Version No\.|Generic name|Dosage Form/i.test(
      genericName
    )
  ) {
    current = null;
    return;
  }

  records.push({
    genericName,
    aware,
    category: clean(current.category),
    subcategory: clean(current.subcategory),
    dosageFormStrength: dosage,
    source: "EEML 2024"
  });

  current = null;
}

function parseMedicineStart(line) {
  const m = line.match(/^\s*(\d+)\s{2,}(.+)$/);
  if (!m) return null;

  const number = Number(m[1]);
  const rest = m[2];

  // Never interpret PDF page headers as medicines.
  if (
    /Document No\.|Version No\.|Generic name|Dosage Form and Strength/i.test(
      rest
    )
  ) {
    return null;
  }

  const dosageIndex = findDosageStart(rest);

  if (dosageIndex >= 0) {
    return {
      number,
      genericName: clean(rest.slice(0, dosageIndex)),
      dosage: clean(rest.slice(dosageIndex))
    };
  }

  /*
   * No dosage keyword on this line.
   * This is normally a wrapped generic-name line such as:
   *
   * 2    Amoxicillin + Clavulanic
   *      acid (Access) ...
   *
   * We treat the complete text as generic for now and
   * continuation processing will refine it.
   */
  return {
    number,
    genericName: clean(rest),
    dosage: ""
  };
}

for (let i = 567; i < Math.min(lines.length, 2562); i++) {
  const line = lines[i];
  const trimmed = clean(line);

  if (isNoise(line)) continue;

  // Main category
  const categoryMatch = trimmed.match(
    /^([A-Z]{2})\.000\.?\s*(.+)$/
  );

  if (categoryMatch) {
    addCurrent();
    category = clean(categoryMatch[2]);
    subcategory = "";
    continue;
  }

  // Subcategory
  const subMatch = trimmed.match(
    /^([A-Z]{2})\.(?!000)(\d{3})\.?\s*(.+)$/
  );

  if (subMatch) {
    addCurrent();
    subcategory = clean(subMatch[3]);
    continue;
  }

  const medicine = parseMedicineStart(line);

  if (medicine) {
    addCurrent();

    current = {
      number: medicine.number,
      genericName: medicine.genericName,
      dosageFormStrength: medicine.dosage,
      aware: "",
      category,
      subcategory
    };

    const parsed = extractAware(current.genericName);

    current.genericName = parsed.name;
    current.aware = parsed.aware;

    continue;
  }

  if (!current) continue;

  // Skip footnotes.
  if (/^\s*\*/.test(line)) continue;

  /*
   * For continuation lines, first look for a dosage keyword.
   * Example:
   *
   *      Meropenem + Vaborbactam
   *      Powder for injection: 1g + 1g in vial
   *
   * or:
   *
   *      Hyoscine (Scopolamine)
   *      butyl bromide
   *      Tablet: 10mg
   */

  const dosageIndex = findDosageStart(line);

  if (dosageIndex >= 0) {
    const left = clean(line.slice(0, dosageIndex));
    const right = clean(line.slice(dosageIndex));

    if (left) {
      current.genericName += " " + left;
    }

    if (right) {
      current.dosageFormStrength +=
        (current.dosageFormStrength ? " " : "") + right;
    }
  } else {
    /*
     * If the line has meaningful text but no dosage keyword,
     * determine whether it is generic-name continuation or
     * dosage continuation.
     *
     * Lines aligned far to the right are normally dosage
     * continuations.
     */
    const leadingSpaces =
      (line.match(/^\s*/) || [""])[0].length;

    const text = clean(line);

    if (!text) continue;

    if (leadingSpaces >= 30 && current.dosageFormStrength) {
      current.dosageFormStrength += " " + text;
    } else if (leadingSpaces < 30) {
      current.genericName += " " + removeStars(text);
    } else {
      current.dosageFormStrength += " " + text;
    }
  }

  // Extract AWaRe from accumulated generic name.
  const awareName = current.genericName.match(
    /\((Access|Watch|Reserve)\)/i
  );

  if (awareName) {
    current.aware = awareName[1];
    current.genericName =
      current.genericName
        .replace(/\((Access|Watch|Reserve)\)/gi, "")
        .trim();
  }
}

addCurrent();

// Remove exact duplicates.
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
console.log("EEML 2024 MASTER LIST V4");
console.log("========================================");
console.log("Raw records:    ", records.length);
console.log("Unique records: ", unique.length);
console.log("Output:         ", OUTPUT);
console.log("========================================");

console.log("\nFIRST 10 RECORDS:");
console.log(JSON.stringify(unique.slice(0, 10), null, 2));
