import re

file_path = "medicine.js"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add unitPrice and totalPrice to headerCandidates
old_candidates = """      strength: ["""
new_candidates = """      unitPrice: [
        "Unit Price",
        "UnitPrice",
        "Price",
        "Unit Cost",
        "Cost"
      ],
      totalPrice: [
        "Total Price",
        "TotalPrice",
        "Total Cost",
        "Total"
      ],
      strength: ["""

if 'unitPrice: [' not in content:
    content = content.replace(old_candidates, new_candidates)

# 2. Extract header indices for unitPrice and totalPrice
old_indices = """    const unitIndex = getHeaderIndex(headers, "unit");"""
new_indices = """    const unitIndex = getHeaderIndex(headers, "unit");
    const unitPriceIndex = getHeaderIndex(headers, "unitPrice");
    const totalPriceIndex = getHeaderIndex(headers, "totalPrice");"""

if 'unitPriceIndex' not in content:
    content = content.replace(old_indices, new_indices)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Headers and Indices updated successfully!")
