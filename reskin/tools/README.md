# Tạo lại bảng reskin

Chạy từ thư mục `restory/reskin` (sau khi sửa prompt trong `RESKIN_GUIDE.md`):

```
node tools/gencsv.mjs RESKIN_GUIDE.md manifest.json tools/_rows.csv
node tools/addcols.mjs tools/_rows.json tools/_rows2.json
python tools/mkxlsx.py tools/_rows2.json Restory_Reskin_Tracker.xlsx
copy tools\_rows2.csv reskin_tracker.csv
```

`genmanifest.mjs` chỉ dùng khi đổi danh sách file (nó ghi đè `manifest.json`, kể cả cờ alpha của ảnh `_ref`).
