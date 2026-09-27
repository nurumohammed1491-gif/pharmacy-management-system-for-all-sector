file_path = "medicine.js"

with open(file_path, "r", encoding="utf-8") as f:
    lines = f.readlines()

new_lines = []
i = 0
updated_count = 0

replacement_code = """    excelMedicineRows = [];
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
    }
"""

while i < len(lines):
    line = lines[i]
    if "excelMedicineRows = [];" in line:
        updated_count += 1
        new_lines.append(replacement_code)
        # Skip original lines until return excelMedicineRows;
        while i < len(lines) and "return excelMedicineRows;" not in lines[i]:
            i += 1
        if i < len(lines):
            new_lines.append(lines[i]) # Include 'return excelMedicineRows;'
            i += 1
    else:
        new_lines.append(line)
        i += 1

with open(file_path, "w", encoding="utf-8") as f:
    f.writelines(new_lines)

print(f"SUCCESS: Replaced {updated_count} loop block(s) in medicine.js!")
