import json, os, sys
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
rows = json.load(open(sys.argv[1], encoding='utf-8'))
out = sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
inbox = set(os.listdir(os.path.join(here, '..', 'inbox')))
shop_meta = json.load(open(os.path.join(here, 'shop_meta.json'), encoding='utf-8'))
tools_meta = json.load(open(os.path.join(here, 'tools_meta.json'), encoding='utf-8'))
# keep what the user filled in the previous file (status, own notes)
prev = {}
if os.path.exists(out):
    try:
        old = load_workbook(out)['Danh sách ảnh']
        hdr = [c.value for c in old[1]]
        ci, ni = hdr.index('Trạng thái'), hdr.index('Ghi chú của bạn')
        for r in old.iter_rows(min_row=2, values_only=True):
            if r[0]: prev[r[0]] = (r[ci], r[ni])
    except Exception as e:
        print('previous file not read:', e)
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
 ('• Trang "Dụng cụ": 14 dụng cụ làm sạch / sửa chữa, kèm chỗ dùng trong game và hướng đặt bắt buộc. Trạng thái ở đó tự lấy từ trang "Danh sách ảnh" (sửa trạng thái ở trang này).', False),
 ('• Trang "Cửa tiệm": 68 ảnh cho mặt tiền tiệm ở màn home và màn nâng cấp tiệm (nền trời, tường, cửa cuốn, biển hiệu, vật trang trí, UI nâng cấp, icon 22 nâng cấp), kèm màn hình, nâng cấp liên quan và thứ được thay. Trạng thái tự lấy từ trang "Danh sách ảnh".', False),
 ('• Ảnh đã có trong reskin/inbox được tự đánh dấu "Xong" mỗi lần Claude tạo lại file.', False),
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
    st, note = prev.get(r[0], (None, None))
    # a file already in the inbox is done; otherwise what the user had set
    r = list(r); r[2] = 'Xong' if r[0] in inbox else (st or r[2])
    d.append(r + [note])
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

# --- Dụng cụ: every tool the player holds, where it is used and which way it must face
k = wb.create_sheet('Dụng cụ')
k.append(['Tên file', 'Dụng cụ', 'Trạng thái', 'Dùng ở đâu trong game', 'Hướng đặt (để ghép đúng điểm làm việc)', 'Hiện trạng trong game', 'Ảnh đính kèm cho ChatGPT', 'Prompt (dán vào ChatGPT)', 'Vị trí lưu file', 'Kích thước'])
tool_rows = [r for r in rows[1:] if r[0].startswith('tool_')]
for i, r in enumerate(tool_rows, start=2):
    m = tools_meta.get(r[0], ['', '', '', ''])
    # the status is read from "Danh sách ảnh" (change it there): one source, no drift
    k.append([r[0], m[0], f"=INDEX('Danh sách ảnh'!$C$2:$C${n},MATCH(A{i},'Danh sách ảnh'!$A$2:$A${n},0))", m[1], m[2], m[3], r[3], r[4], r[5], r[6]])
kn = len(tool_rows) + 1
for col, w in zip('ABCDEFGHIJ', [24, 18, 12, 40, 40, 18, 46, 90, 52, 12]): k.column_dimensions[col].width = w
for cc in k[1]:
    cc.font = Font(name=F, bold=True); cc.fill = hdr_fill
    cc.alignment = Alignment(vertical='center', wrap_text=True)
for row in k.iter_rows(min_row=2, max_row=kn):
    for cc in row:
        cc.font = Font(name=F, bold=(cc.column in (1, 2)), size=10)
        cc.alignment = Alignment(wrap_text=cc.column in (4, 5, 7, 8, 9), vertical='top')
        cc.border = Border(bottom=thin)
    k.row_dimensions[row[0].row].height = 150
for val, col in [('Xong', 'C8EFC8'), ('Đang làm', 'CFE3FA'), ('Cần sửa', 'F8C9C4')]:
    k.conditional_formatting.add(f'C2:C{kn}', FormulaRule(formula=[f'$C2="{val}"'], fill=PatternFill('solid', fgColor=col)))
for val, col in [('Đã gắn', 'C8EFC8'), ('Có ảnh, chưa gắn', 'FFF1B8'), ('Đang vẽ bằng code', 'F3E2D0')]:
    k.conditional_formatting.add(f'F2:F{kn}', FormulaRule(formula=[f'$F2="{val}"'], fill=PatternFill('solid', fgColor=col)))
k.freeze_panes = 'C2'
k.auto_filter.ref = f'A1:J{kn}'

# --- Cửa tiệm: the storefront (home) and the renovation screen
s = wb.create_sheet('Cửa tiệm')
s.append(['Tên file', 'Hạng mục', 'Trạng thái', 'Ưu tiên', 'Màn hình', 'Nâng cấp liên quan', 'Thay cho gì trong game', 'Ảnh đính kèm cho ChatGPT', 'Prompt (dán vào ChatGPT)', 'Vị trí lưu file', 'Kích thước', 'Nền trong suốt'])
shop_rows = [r for r in rows[1:] if r[0] in shop_meta]
for i, r in enumerate(shop_rows, start=2):
    m = shop_meta[r[0]]
    s.append([r[0], m[3], f"=INDEX('Danh sách ảnh'!$C$2:$C${n},MATCH(A{i},'Danh sách ảnh'!$A$2:$A${n},0))", r[1], m[4], m[5], m[6], r[3], r[4], r[5], r[6], r[7]])
sn = len(shop_rows) + 1
for col, w in zip('ABCDEFGHIJKL', [26, 26, 12, 8, 16, 22, 36, 46, 90, 52, 12, 10]): s.column_dimensions[col].width = w
for cc in s[1]:
    cc.font = Font(name=F, bold=True); cc.fill = hdr_fill
    cc.alignment = Alignment(vertical='center', wrap_text=True)
for row in s.iter_rows(min_row=2, max_row=sn):
    for cc in row:
        cc.font = Font(name=F, bold=(cc.column in (1, 2)), size=10)
        cc.alignment = Alignment(wrap_text=cc.column in (2, 5, 6, 7, 8, 9, 10), vertical='top')
        cc.border = Border(bottom=thin)
    s.row_dimensions[row[0].row].height = 150
for val, col in [('Xong', 'C8EFC8'), ('Đang làm', 'CFE3FA'), ('Cần sửa', 'F8C9C4')]:
    s.conditional_formatting.add(f'C2:C{sn}', FormulaRule(formula=[f'$C2="{val}"'], fill=PatternFill('solid', fgColor=col)))
for val, col in [('P2', 'FFF1B8'), ('P3', 'D6F2EE')]:
    s.conditional_formatting.add(f'D2:D{sn}', FormulaRule(formula=[f'$D2="{val}"'], fill=PatternFill('solid', fgColor=col)))
s.freeze_panes = 'C2'
s.auto_filter.ref = f'A1:L{sn}'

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
order = ['Hướng dẫn', 'Tổng quan', 'Danh sách ảnh', 'Dụng cụ', 'Cửa tiệm']
wb._sheets = [wb[nm] for nm in order]
wb.active = 2
wb.save(out)
print('saved', out, n - 1, 'rows')
