import json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
rows = json.load(open(sys.argv[1], encoding='utf-8'))
out = sys.argv[2]
F = 'Arial'
hdr_fill = PatternFill('solid', fgColor='FBD9B0')
thin = Side(style='thin', color='D9CBB8')
wb = Workbook()

# --- Hướng dẫn
g = wb.active; g.title = 'Hướng dẫn'
lines = [
 ('Restory: Chill Repair Shop — danh sách ảnh reskin', True),
 ('', False),
 ('Cách dùng', True),
 ('1. Mở trang "Danh sách ảnh". Làm theo thứ tự ưu tiên P1 → P2 → P3. Nên làm thử đủ 5 ảnh P1 của Kai + bg_street_noon.png trước.', False),
 ('2. Đính kèm vào ChatGPT các ảnh ở cột "Ảnh đính kèm cho ChatGPT" (nếu có), rồi copy NGUYÊN ô "Prompt" dán vào. Prompt đã có sẵn kích thước chính xác (1024x1536, 1024x1024 hoặc 1536x1024) và yêu cầu nền trong suốt.', False),
 ('3. Mỗi nhân vật dùng 1 cuộc chat riêng: làm ảnh _ref trước, các trạng thái sau gửi trong cùng chat (hoặc upload lại ảnh _ref).', False),
 ('4. Tải ảnh PNG về, lưu đúng đường dẫn ở cột "Vị trí lưu file" (thư mục restory/reskin/inbox/, tên chữ thường).', False),
 ('   Ảnh đính kèm có 2 loại: ảnh chụp game cũ trong reskin/_ref/ (chỉ để chỉ bố cục) và ảnh bạn đã làm trước trong reskin/inbox/ (để giữ đồng nhất). Cột "Ghi chú" ghi rõ ảnh nào phải làm trước.', False),
 ('5. Đổi cột "Trạng thái" (chọn từ danh sách): Chưa làm / Đang làm / Cần sửa / Xong. Trang "Tổng quan" tự đếm tiến độ.', False),
 ('6. Báo Claude: Claude chạy node reskin/check.mjs để kiểm tra tên, kích thước, nền trong suốt rồi thay vào game.', False),
 ('', False),
 ('Lưu ý', True),
 ('• Cột bạn sửa: chỉ "Trạng thái" và "Ghi chú của bạn". Các cột khác là thông tin cố định.', False),
 ('• Nếu ChatGPT vẽ nền ca-rô giả hoặc nền trắng: yêu cầu lại nền magenta đặc #FF00FF, Claude sẽ tự tách nền.', False),
 ('• Ảnh nhân vật: cắt ngang eo đúng mép dưới, đầu cách mép trên ~5%, mọi trạng thái cùng khoảng cách camera.', False),
 ('• Chi tiết đầy đủ: restory/reskin/RESKIN_GUIDE.md', False),
]
for i, (t, b) in enumerate(lines, 1):
    c = g.cell(row=i, column=1, value=t)
    c.font = Font(name=F, bold=b, size=14 if i == 1 else 11)
    c.alignment = Alignment(wrap_text=True, vertical='top')
g.column_dimensions['A'].width = 120

# --- Danh sách ảnh
d = wb.create_sheet('Danh sách ảnh')
head = rows[0] + ['Ghi chú của bạn']
d.append(head)
for r in rows[1:]:
    d.append(r + [None])
n = len(rows)  # last data row index = n
widths = [26, 8, 12, 48, 90, 52, 12, 10, 11, 28, 40, 30]
for i, w in enumerate(widths):
    d.column_dimensions[chr(65 + i)].width = w
for c in d[1]:
    c.font = Font(name=F, bold=True); c.fill = hdr_fill
    c.alignment = Alignment(vertical='center', wrap_text=True)
for row in d.iter_rows(min_row=2, max_row=n):
    for c in row:
        c.font = Font(name=F, bold=(c.column == 1), size=10)
        c.alignment = Alignment(wrap_text=c.column in (4, 5, 6, 10, 11, 12), vertical='top')
        c.border = Border(bottom=thin)
    d.row_dimensions[row[0].row].height = 150
input_fill = PatternFill('solid', fgColor='FFF6D6')
for rr in range(2, n + 1):
    d.cell(row=rr, column=3).fill = input_fill
    d.cell(row=rr, column=12).fill = input_fill
dv = DataValidation(type='list', formula1='"Chưa làm,Đang làm,Cần sửa,Xong"', allow_blank=False)
dv.add(f'C2:C{n}'); d.add_data_validation(dv)
for val, col in [('Xong', 'C8EFC8'), ('Đang làm', 'CFE3FA'), ('Cần sửa', 'F8C9C4')]:
    d.conditional_formatting.add(f'C2:C{n}', FormulaRule(formula=[f'$C2="{val}"'], fill=PatternFill('solid', fgColor=col)))
for val, col in [('P1', 'FFD8A8'), ('P2', 'FFF1B8'), ('P3', 'D6F2EE')]:
    d.conditional_formatting.add(f'B2:B{n}', FormulaRule(formula=[f'$B2="{val}"'], fill=PatternFill('solid', fgColor=col)))
d.freeze_panes = 'B2'
d.auto_filter.ref = f'A1:L{n}'

# --- Tổng quan
t = wb.create_sheet('Tổng quan')
t.append(['Ưu tiên', 'Tổng', 'Xong', 'Đang làm', 'Cần sửa', 'Chưa làm', '% xong'])
L = "'Danh sách ảnh'"
for i, p in enumerate(['P1', 'P2', 'P3'], start=2):
    t.append([p, f'=COUNTIF({L}!$B$2:$B${n},A{i})'] +
             [f'=COUNTIFS({L}!$B$2:$B${n},$A{i},{L}!$C$2:$C${n},{col}$1)' for col in 'CDEF'] +
             [f'=IF(B{i}=0,0,C{i}/B{i})'])
t.append(['Tổng'] + [f'=SUM({c}2:{c}4)' for c in 'BCDEF'] + ['=IF(B5=0,0,C5/B5)'])
t.append([])
t.append(['Số liệu tự tính từ cột Trạng thái của trang "Danh sách ảnh".'])
for row in t.iter_rows(min_row=1, max_row=7):
    for c in row:
        c.font = Font(name=F, bold=(c.row in (1, 5)))
for c in t[1]: c.fill = hdr_fill
for r in range(2, 6): t.cell(row=r, column=7).number_format = '0%'
for c in t[5]: c.border = Border(top=Side(style='thin'))
for col, w in zip('ABCDEFG', [12, 8, 8, 11, 10, 11, 9]): t.column_dimensions[col].width = w
wb.move_sheet('Tổng quan', offset=-1)
wb.active = 1
wb.save(out)
print('saved', out, n - 1, 'rows')
