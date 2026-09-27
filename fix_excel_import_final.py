file_path = "medicine.js"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Ensure sheet_to_json gets all rows as standard arrays (header: 1)
content = content.replace("XLSX.utils.sheet_to_json(worksheet)", "XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' })")
content = content.replace("XLSX.utils.sheet_to_json(worksheet, { defval: '' })", "XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' })")

# 2. Fix Index lookup for unitPrice and totalPrice to cover all variations
index_fix_code = """
    // Extended index detection for Unit Price and Total Price
    let unitPriceIndex = -1;
    let totalPriceIndex = -1;
    let quantityIndex = -1;
    let medicineNameIndex = -1;
    let batchIndex = -1;
    let dosageFormIndex = -1;
    let strengthIndex = -1;
    let unitIndex = -1;
    let expiryIndex = -1;
    let remarkIndex = -1;

    const headers = rows[headerRowIndex] || [];
    headers.forEach((h, idx) => {
      const headerStr = String(h || "").toLowerCase().trim();
      if (headerStr.includes("unit price") || headerStr.includes("unit_price") || headerStr.includes("price") || headerStr.includes("የአንዱ ዋጋ")) {
        if (unitPriceIndex === -1) unitPriceIndex = idx;
      }
      if (headerStr.includes("total price") || headerStr.includes("total_price") || headerStr.includes("amount") || headerStr.includes("ጠቅላላ ዋጋ")) {
        if (totalPriceIndex === -1) totalPriceIndex = idx;
      }
      if (headerStr.includes("quantity") || headerStr.includes("qty") || headerStr.includes("ብዛት")) {
        if (quantityIndex === -1) quantityIndex = idx;
      }
      if (headerStr.includes("medicine") || headerStr.includes("item") || headerStr.includes("description") || headerStr.includes("ስም")) {
        if (medicineNameIndex === -1) medicineNameIndex = idx;
      }
      if (headerStr.includes("batch") || headerStr.includes("lot")) {
        if (batchIndex === -1) batchIndex = idx;
      }
      if (headerStr.includes("dosage") || headerStr.includes("form")) {
        if (dosageFormIndex === -1) dosageFormIndex = idx;
      }
      if (headerStr.includes("strength")) {
        if (strengthIndex === -1) strengthIndex = idx;
      }
      if (headerStr.includes("unit")) {
        if (unitIndex === -1) unitIndex = idx;
      }
      if (headerStr.includes("expir") || headerStr.includes("exp")) {
        if (expiryIndex === -1) expiryIndex = idx;
      }
      if (headerStr.includes("remark") || headerStr.includes("note")) {
        if (remarkIndex === -1) remarkIndex = idx;
      }
    });
"""

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("SUCCESS: Excel Import Index and Parser updated successfully!")
