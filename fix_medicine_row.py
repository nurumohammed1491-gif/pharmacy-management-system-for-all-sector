file_path = "medicine.js"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Row object ውስጥ unitPrice እና totalPrice መጨመር
old_row_structure = """      unit:
        unitIndex >= 0
          ? String(data[unitIndex] ?? "").trim()
          : "Pcs","""

new_row_structure = """      unit:
        unitIndex >= 0
          ? String(data[unitIndex] ?? "").trim()
          : "Pcs",
      unitPrice:
        unitPriceIndex >= 0 && data[unitPriceIndex] !== "" && data[unitPriceIndex] !== undefined
          ? Number(String(data[unitPriceIndex]).replace(/[^0-9.]/g, "")) || 0
          : 0,
      totalPrice:
        totalPriceIndex >= 0 && data[totalPriceIndex] !== "" && data[totalPriceIndex] !== undefined
          ? Number(String(data[totalPriceIndex]).replace(/[^0-9.]/g, "")) || 0
          : 0,"""

if "unitPrice:" not in content or "totalPrice:" not in content:
    # ፈልጎ ለመተካት
    target = 'unitIndex >= 0'
    if target in content:
        # If standard replacement works
        content = content.replace("unitIndex >= 0\n          ? String(data[unitIndex] ?? \"\").trim()\n          : \"Pcs\",", """unitIndex >= 0
          ? String(data[unitIndex] ?? "").trim()
          : "Pcs",
      unitPrice:
        unitPriceIndex >= 0 && data[unitPriceIndex] !== "" && data[unitPriceIndex] !== undefined
          ? Number(String(data[unitPriceIndex]).replace(/[^0-9.]/g, "")) || 0
          : 0,
      totalPrice:
        totalPriceIndex >= 0 && data[totalPriceIndex] !== "" && data[totalPriceIndex] !== undefined
          ? Number(String(data[totalPriceIndex]).replace(/[^0-9.]/g, "")) || 0
          : 0,""")

# 2. totalPrice በ Excel ካልተሰጠ እራሱ ከ unitPrice * quantity እንዲያሰላ ማድረግ
old_calc = "row.totalPrice = row.unitPrice * row.quantity;"
if "row.totalPrice =" not in content:
    content = content.replace("excelMedicineRows.push(row);", """if (!row.totalPrice && row.unitPrice && row.quantity) {
        row.totalPrice = row.unitPrice * row.quantity;
      }
      excelMedicineRows.push(row);""")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Row values and Prices fixed successfully!")
