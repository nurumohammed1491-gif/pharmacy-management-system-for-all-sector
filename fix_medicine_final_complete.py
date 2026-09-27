import re

file_path = "medicine.js"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Fix the sheet_to_json call if needed
content = content.replace("}, { defval: '', blankrows: false });", "});")

# Complete new logic to replace ALL loops in medicine.js for excel processing
new_loop = """    excelMedicineRows = [];
    for (let i = headerRowIndex + 1; i < rows.length; i++) {
      const data = rows[i];
      if (!data || data.length === 0) continue;

      const combinedMedicineName = String(data[medicineNameIndex] ?? "").trim();
      if (!combinedMedicineName) continue;

      let medicineName = combinedMedicineName;
      let parsedStrength = "";
      let parsedDosageForm = "";

      try {
        if (typeof parseCombinedExcelMedicineName === "function") {
          const parsedMedicine = parseCombinedExcelMedicineName(combinedMedicineName);
          medicineName = parsedMedicine.medicineName || combinedMedicineName;
          parsedStrength = parsedMedicine.strength || "";
          parsedDosageForm = parsedMedicine.dosageForm || "";
        }
      } catch (e) {
        medicineName = combinedMedicineName;
      }

      const batchNumber = String(data[batchIndex] ?? "").trim();
      const rawQty = data[quantityIndex];
      const quantity = parseInt(rawQty) || 0;

      const dosageForm = (dosageFormIndex !== -1 && data[dosageFormIndex]) 
        ? String(data[dosageFormIndex]).trim() 
        : parsedDosageForm;

      const strength = (strengthIndex !== -1 && data[strengthIndex]) 
        ? String(data[strengthIndex]).trim() 
        : parsedStrength;

      const unit = (unitIndex !== -1 && data[unitIndex]) 
        ? String(data[unitIndex]).trim() 
        : "";

      const expiryDate = (expiryIndex !== -1 && data[expiryIndex]) 
        ? String(data[expiryIndex]).trim() 
        : "";

      let unitPrice = 0;
      if (unitPriceIndex !== -1 && data[unitPriceIndex] !== undefined) {
        unitPrice = parseFloat(String(data[unitPriceIndex]).replace(/[^0-9.]/g, '')) || 0;
      }

      let totalPrice = 0;
      if (totalPriceIndex !== -1 && data[totalPriceIndex] !== undefined) {
        totalPrice = parseFloat(String(data[totalPriceIndex]).replace(/[^0-9.]/g, '')) || 0;
      }

      if (totalPrice === 0 && unitPrice > 0 && quantity > 0) {
        totalPrice = unitPrice * quantity;
      }

      const remark = (remarkIndex !== -1 && data[remarkIndex]) 
        ? String(data[remarkIndex]).trim() 
        : "";

      excelMedicineRows.push({
        medicineName,
        batchNumber,
        quantity,
        dosageForm,
        strength,
        unit,
        expiryDate,
        unitPrice,
        totalPrice,
        unit_price: unitPrice,
        total_price: totalPrice,
        price: unitPrice,
        remark
      });
    }"""

# Replace the loop starting around line 3433
pattern_second_loop = r"excelMedicineRows\s*=\s*\[\];\s*for\s*\(\s*let\s+i\s*=\s*headerRowIndex\s*\+\s*1;\s*i\s*<\s*rows\.length;\s*i\+\+\s*\)\s*\{[\s\S]*?(?=return\s+excelMedicineRows;)"

if re.search(pattern_second_loop, content):
    content = re.sub(pattern_second_loop, new_loop + "\n\n    ", content)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("SUCCESS: Both loops updated in medicine.js!")
else:
    print("ERROR: Could not locate second loop pattern.")
