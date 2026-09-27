import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

# 262 የህክምና ቁሳቁሶች መረጃ
data = [(1, 'Diclofenac', '202310138', 12, 'Injection', '75/3 ml', '100', '2026-09-01', 372.98), (2, 'Tramadol', '25l56006', 2, 'Capsule', '50mg', '10x10', '2028-07-01', 280.0), (3, 'Diclofenac', '202310138', 17, 'Injection', '75/3ml', '100', '2026-09-01', 212.62), (4, 'Pcm', '025148b247', 5, 'Tablet', '500mg', '1000', '2028-07-01', 1068.35), (5, 'Pcm', 't2acj037', 4, 'Suppository', '125mg', '100', '2028-05-01', 536.5), (6, 'Diclofenac', '10hl022', 9, 'Suppository', '100mg', '100', '2026-12-01', 76.13), (7, 'Pcm', '2517683l007', 49, 'Syrup', '120 mg', 'bt', '2028-06-01', 43.31), (8, 'Blood', '241017', 2, 'Lancet', '', '100', '2029-09-01', 298.6), (9, 'Primaquine Phosphate', '123369', 10, 'Tablet', '7.5mg', '100', '2027-05-01', 196.8), (10, 'Implonol Next', '20150302', 52, '', '', 'EA', '2030-02-01', 106.89)] # እና ሌሎቹም...

wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Medicine Inventory"
ws.views.sheetView[0].showGridLines = True

# Headers
headers = ["ተ.ቁ\n(S.N)", "የመድኃኒቱ ስም\n(Medicine Name)", "የባች ቁጥር\n(Batch Number)", "ብዛት\n(Quantity)", "የመድኃኒት ቅርጽ\n(Dosage Form)", "ኃይል/መጠን\n(Strength)", "ዩኒት\n(Unit)", "የአገልግሎት ማብቂያ\n(Expiry Date)", "የአንዱ ዋጋ (ብር)\n(Unit Price)", "ጠቅላላ ዋጋ (ብር)\n(Total Price)"]

for col_num, h in enumerate(headers, 1):
    ws.cell(row=4, column=col_num, value=h)

# Write rows
for idx, item in enumerate(data, 5):
    sn, name, batch, qty, form, strg, unit, exp, uprice = item
    ws.cell(row=idx, column=1, value=sn)
    ws.cell(row=idx, column=2, value=name)
    ws.cell(row=idx, column=3, value=batch)
    ws.cell(row=idx, column=4, value=qty)
    ws.cell(row=idx, column=5, value=form)
    ws.cell(row=idx, column=6, value=strg)
    ws.cell(row=idx, column=7, value=unit)
    ws.cell(row=idx, column=8, value=exp)
    ws.cell(row=idx, column=9, value=uprice)
    ws.cell(row=idx, column=10, value=f"=D{idx}*I{idx}")

wb.save("Medicine_Inventory_Final.xlsx")
print("✅ ፋይሉ በተሳካ ሁኔታ ተፈጥሯል!")
