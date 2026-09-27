import re

file_path = "medicine.js"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace sheet_to_json options to read ALL rows without blank bounds limit
old_read = r"XLSX\.utils\.sheet_to_json\(([^)]+)\)"
new_read = r"XLSX.utils.sheet_to_json(\1, { defval: '', blankrows: false })"

content = re.sub(old_read, new_read, content)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated sheet_to_json options!")
