file_path = "medicine.js"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. unitPrice እና totalPrice ንባብን ማስተካከል (ወደ ጽሩ ቁጥር እንዲቀየር)
old_price_block = """      unitPrice:
        unitPriceIndex >= 0
          ? excelNumber(data[unitPriceIndex])
          : "",
      totalPrice:
        totalPriceIndex >= 0
          ? excelNumber(data[totalPriceIndex])
          : "","""

new_price_block = """      unitPrice:
        unitPriceIndex >= 0 && data[unitPriceIndex] !== undefined && data[unitPriceIndex] !== ""
          ? Number(String(data[unitPriceIndex]).replace(/[^0-9.]/g, "")) || 0
          : 0,
      totalPrice:
        totalPriceIndex >= 0 && data[totalPriceIndex] !== undefined && data[totalPriceIndex] !== ""
          ? Number(String(data[totalPriceIndex]).replace(/[^0-9.]/g, "")) || 0
          : 0,"""

if old_price_block in content:
    content = content.replace(old_price_block, new_price_block)
else:
    # Pattern matching in case of minor whitespace differences
    import re
    content = re.sub(
        r'unitPrice:\s*unitPriceIndex\s*>=\s*0\s*\?\s*excelNumber\(data\[unitPriceIndex\]\)\s*:\s*"",\s*totalPrice:\s*totalPriceIndex\s*>=\s*0\s*\?\s*excelNumber\(data\[totalPriceIndex\]\)\s*:\s*""',
        new_price_block,
        content
    )

# 2. totalPrice ባዶ ከሆነ በራስ-ሰር unitPrice * quantity እንዲሰላ ማድረግ
push_target = "excelMedicineRows.push(row);"
push_replacement = """if ((!row.totalPrice || row.totalPrice === 0) && row.unitPrice && row.quantity) {
        row.totalPrice = row.unitPrice * row.quantity;
      }
      excelMedicineRows.push(row);"""

if push_target in content and "row.totalPrice = row.unitPrice * row.quantity;" not in content:
    content = content.replace(push_target, push_replacement)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("SUCCESS: Final fix applied successfully!")
