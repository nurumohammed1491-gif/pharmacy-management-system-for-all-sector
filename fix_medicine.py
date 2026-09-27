import re

file_path = "medicine.js"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add unitPrice and totalPrice candidates to headerCandidates if missing
old_candidates = """      expiry: [
        "Expiry Date",                             "Expiry",
        "Expiration Date",                         "Expiration"                             ]
    };"""

new_candidates = """      expiry: [
        "Expiry Date",                             "Expiry",
        "Expiration Date",                         "Expiration"                             ],
      unitPrice: [
        "Unit Price", "UnitPrice", "Unit_Price", "Price", "Cost", "Unit Cost"
      ],
      totalPrice: [
        "Total Price", "TotalPrice", "Total_Price", "Total Cost", "Total"
      ]
    };"""

if "unitPrice:" not in content:
    content = content.replace(old_candidates, new_candidates)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Fix applied successfully to medicine.js!")
