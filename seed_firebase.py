import firebase_admin
from firebase_admin import credentials, firestore
import openpyxl

# 1. Firebase Service Account ዝግጅት
cred = credentials.Certificate('serviceAccountKey.json')
firebase_admin.initialize_app(cred)
db = firestore.client()

# 2. የ Excel ፋይሉን ማንበብ
wb = openpyxl.load_workbook('Medicine_Inventory_Formatted_All262.xlsx', data_only=True)
ws = wb.active

batch = db.batch()
count = 0

for row in ws.iter_rows(min_row=5, max_row=266, values_only=True):
    if row[1]:  # Medicine Name ካለ
        doc_ref = db.collection('medicines').document()
        data = {
            'name': str(row[1]).strip(),
            'batchNumber': str(row[2]).strip() if row[2] else "",
            'quantity': int(row[3]) if row[3] is not None else 0,
            'dosageForm': str(row[4]).strip() if row[4] else "",
            'strength': str(row[5]).strip() if row[5] else "",
            'unit': str(row[6]).strip() if row[6] else "",
            'expiryDate': str(row[7]).strip() if row[7] else "",
            'unitPrice': float(row[8]) if row[8] is not None else 0.0,
            'totalPrice': float(row[9]) if row[9] is not None else 0.0
        }
        batch.set(doc_ref, data)
        count += 1

# ወደ Firestore Save ማድረግ
batch.commit()
print(f"🎉 በተሳካ ሁኔታ {count} መድኃኒቶች ወደ Firebase Firestore ገብተዋል!")
