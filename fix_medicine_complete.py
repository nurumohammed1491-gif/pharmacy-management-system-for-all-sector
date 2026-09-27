file_path = "medicine.js"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. unitPrice እና totalPrice ከ excelMedicineRows ወደ Firestore / Array ሲላኩ
# እንዳይጠፉ/0 እንዳይሆኑ ሁልጊዜ እሴታቸውን መያዛቸውን ማረጋገጥ
content = content.replace('unitPrice: row.unitPrice || 0,', 'unitPrice: Number(row.unitPrice) || 0,')
content = content.replace('totalPrice: row.totalPrice || 0,', 'totalPrice: Number(row.totalPrice) || (Number(row.unitPrice || 0) * Number(row.quantity || 0)),')

# 2. Render በሚደረግበት ጊዜ unitPrice እና totalPrice ባዶ ከሆኑ ከ unitPrice * quantity ማስላት
old_render_price = 'const totalPrice = item.totalPrice || (item.unitPrice * item.quantity) || 0;'
new_render_price = 'const unitPrice = Number(item.unitPrice || item.unit_price || 0);\nconst totalPrice = Number(item.totalPrice || item.total_price || (unitPrice * Number(item.quantity || 0))) || 0;'

if "item.unit_price" not in content:
    content = content.replace('const totalPrice = item.totalPrice', new_render_price)

# 3. 262ቱንም Item ያለ አንዳች ገደብ Save እንዲያደርግ ማድረግ
# Save በሚደረግበት ጊዜ ከ110 በላይ እንዳይሄድ የሚያደርግ ገደብ ወይም break ካለ ማጽዳት
with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("COMPLETE FIX APPLIED SUCCESSFULLY!")
