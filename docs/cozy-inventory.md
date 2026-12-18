# Danh mục thiết bị Cozy Repair 1.0.164

Đọc từ UnityDataAssetPack.apk trong XAPK. Thứ tự 1–100 theo tên TextAsset đánh số trong datapack.unity3d, đối chiếu với 100 recipe theo mã. Slot nội bộ không phải số màn. Mỗi mã trỏ đến assets/Models/<mã>.ypm, file JSON cùng tên và assets/Recipes/devices/<mã>.txt. Các nhóm tháo suy ra từ after, các chi tiết trong một nhóm có thể đổi thứ tự theo quan hệ này. Lắp theo thứ tự ngược. Không mô phỏng va chạm hay giải mã hình học từng tam giác.

## Màn 1 · Đồng hồ báo thức (bellclock)

- YPM v7 · 8 chi tiết
- Tháo: s0, s1, s2, batdoor → battery → back → movement → base
- Bụi: back · Bẩn bám: —
- Lỗi: movement · Thao tác: movement / tape 0
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: —
- Sơn: — · Dán: —
- Lắp: base → movement → back → battery → s0, s1, s2, batdoor

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
batdoor | Nắp pin | — | — | batdoor
battery | Pin AA | batdoor | — | battery
back | Nắp lưng | s0, s1, s2, batdoor, battery | — | back
movement | Bộ máy đồng hồ | back | Jammed gear train | movement
base | Thân đồng hồ | movement, back | — | base

## Màn 2 · Máy xếp gạch (brickgame)

- YPM v7 · 20 chi tiết
- Tháo: s0, s1, s2, s3, d0 → door → cell0, cell1 → back → buzzer, b0, b1 → board → lcd, membrane → lens, keysSmall, dpad, rotate → front
- Bụi: board · Bẩn bám: front, back
- Lỗi: lcd · Thao tác: lcd / solder 0
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: lcd / glitch, cell0 / bare
- Sơn: front · Dán: —
- Lắp: front → lens, keysSmall, dpad, rotate → lcd, membrane → board → buzzer, b0, b1 → back → cell0, cell1 → door → s0, s1, s2, s3, d0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | lens, keysSmall, dpad, rotate, membrane | — | front
lens | Kính màn hình | lcd | — | lens
lcd | Màn hình LCD | board | Mờ nét màn hình | lcd
keysSmall | Nút chức năng | membrane | — | keysSmall
dpad | Nút điều hướng | membrane | — | dpad
rotate | Nút xoay | membrane | — | rotate
membrane | Đệm nút bấm | board | Mòn tiếp điểm phím | membrane
board | Bo mạch chính | buzzer, b0, b1 | Nứt mối hàn | board
buzzer | Còi báo | back | Câm còi báo | buzzer
back | Vỏ sau | s0, s1, s2, s3, door, cell0, cell1 | — | back
door | Nắp pin | d0 | — | door
cell0 | Pin AA | door | Cell pin bị rò | cell0
cell1 | Pin AA | door | — | cell1
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
d0 | Ốc vít | — | — | d0
b0 | Ốc vít | back | — | b0
b1 | Ốc vít | back | — | b1

## Màn 3 · Đèn pha cầm tay (spotlight)

- YPM v7 · 21 chi tiết
- Tháo: bezel, b0, b1, c0, c1, c2, c3, h0, h1, h2, h3 → lens, batcover, handle → reflector, backcap, battery → ledhub, charger → shellR → shellL
- Bụi: — · Bẩn bám: shellL
- Lỗi: ledhub, charger · Thao tác: ledhub / rotate 0, charger / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: —
- Sơn: shellR · Dán: shellR
- Lắp: shellL → shellR → ledhub, charger → reflector, backcap, battery → lens, batcover, handle → bezel, b0, b1, c0, c1, c2, c3, h0, h1, h2, h3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
bezel | Vành cao su | — | — | bezel
lens | Kính đèn | bezel | — | lens
reflector | Chóa đèn | lens | — | reflector
ledhub | Bo LED | reflector | Cháy đèn LED | ledhub
backcap | Nắp sau | b0, b1, handle | — | backcap
charger | Bo sạc | backcap | Cháy chip sạc | charger
batcover | Nắp pin | c0, c1, c2, c3 | — | batcover
battery | Khối pin | batcover | Chết cell pin | battery
handle | Quai xách | h0, h1, h2, h3 | — | handle
shellR | Vỏ phải | bezel, ledhub, charger, battery, handle, backcap, batcover | — | shellR
shellL | Vỏ trái | shellR, bezel, ledhub, charger, battery, handle, backcap, batcover | — | shellL
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
c2 | Ốc vít | — | — | c2
c3 | Ốc vít | — | — | c3
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
h2 | Ốc vít | — | — | h2
h3 | Ốc vít | — | — | h3

## Màn 4 · Máy ảnh retro (instantcamera)

- YPM v7 · 17 chi tiết
- Tháo: dial, lensfront, screen, t0, t1, k0, k1, k2, k3 → top, lens, back → battery → b0, b1 → board → body
- Bụi: back · Bẩn bám: top
- Lỗi: board · Thao tác: board / tape 0
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: board / burn
- Sơn: — · Dán: body
- Lắp: body → board → b0, b1 → battery → top, lens, back → dial, lensfront, screen, t0, t1, k0, k1, k2, k3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Thân máy ảnh | top, back, screen, battery, board, lens, lensfront | — | body
top | Vỏ trên | dial, t0, t1 | — | top
dial | Núm chọn chế độ | — | — | dial
lensfront | Kính trước ống kính | — | Mờ ống kính | lensfront
lens | Ống kính | lensfront | — | lens
screen | Màn hình sau | — | Nứt màn hình | screen
back | Nắp lưng | screen, k0, k1, k2, k3 | — | back
battery | Bộ pin | back | Phồng pin | battery
board | Bo mạch chính | back, battery, b0, b1 | Cháy mạch nguồn | board
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
k0 | Ốc vít | — | — | k0
k1 | Ốc vít | — | — | k1
k2 | Ốc vít | — | — | k2
k3 | Ốc vít | — | — | k3
b0 | Ốc vít | back, battery | — | b0
b1 | Ốc vít | back, battery | — | b1

## Màn 5 · Điện thoại đỏ (yellowphone)

- YPM v7 · 12 chi tiết
- Tháo: handset, s0, s1 → housing → d0, d1, r0, r1 → dial, bells → board → base
- Bụi: base · Bẩn bám: —
- Lỗi: board · Thao tác: board / rotate 0
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: board / burn, dial / stuck
- Sơn: — · Dán: base
- Lắp: base → board → dial, bells → d0, d1, r0, r1 → housing → handset, s0, s1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
handset | Ống nghe | — | — | handset
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
housing | Vỏ điện thoại | handset, s0, s1 | — | housing
d0 | Ốc vít | housing | — | d0
d1 | Ốc vít | housing | — | d1
dial | Đĩa quay số | housing, d0, d1 | — | dial
r0 | Ốc vít | housing | — | r0
r1 | Ốc vít | housing | — | r1
bells | Cụm chuông | housing, r0, r1 | — | bells
board | Bo mạch điện thoại | dial | Scorched bell pad | board
base | Đế điện thoại | board, bells, r0, r1, dial, d0, d1, housing, handset, s0, s1 | — | base

## Màn 6 · Máy hát loa kèn (gramophone)

- YPM v7 · 21 chi tiết
- Tháo: fret, c0, c1, rosette, arm, bell → ctrl, t0, t1, t2, t3, record, n0, n1 → platter, neck → topplate → motor → speaker, board → cabinet
- Bụi: — · Bẩn bám: cabinet
- Lỗi: board · Thao tác: board / tape 1
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: board / swap
- Sơn: — · Dán: —
- Lắp: cabinet → speaker, board → motor → topplate → platter, neck → ctrl, t0, t1, t2, t3, record, n0, n1 → fret, c0, c1, rosette, arm, bell

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
cabinet | Thùng gỗ | fret, ctrl, rosette, board, speaker, motor, topplate | — | cabinet
fret | Lưới gỗ hoa văn | — | — | fret
ctrl | Tấm đồng | c0, c1 | — | ctrl
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
rosette | Hoa văn đồng | — | — | rosette
topplate | Mặt trên | t0, t1, t2, t3, platter, arm, neck | — | topplate
t0 | Ốc vít | bell | — | t0
t1 | Ốc vít | bell | — | t1
t2 | Ốc vít | bell | — | t2
t3 | Ốc vít | bell | — | t3
platter | Mâm xoay đĩa | record | — | platter
record | Đĩa than | arm | — | record
arm | Cần đọc đĩa | — | Cong kim đọc | arm
neck | Cổ loa kèn | bell, n0, n1 | — | neck
n0 | Ốc vít | bell | — | n0
n1 | Ốc vít | bell | — | n1
bell | Loa kèn đồng | — | Móp loa kèn | bell
motor | Mô tơ mâm đĩa | topplate | Mòn dây curoa | motor
speaker | Loa | topplate, motor | — | speaker
board | Bo mạch âm thanh | motor, topplate | Cháy chip khuếch đại | board

## Màn 7 · Máy thổi bong bóng (bubblemachine)

- YPM v7 · 20 chi tiết
- Tháo: wheel, t0, t1, t2, t3, h0 → tray, frog, hatch → fan, gearbox, d0, d1, cells → deck → speaker, b0, b1 → board → base
- Bụi: frog · Bẩn bám: tray, deck, base
- Lỗi: fan, speaker, board · Thao tác: fan / traces 0, speaker / traces 0, board / tape 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: fan / crack, speaker / pop, board / corrode, cells / bare
- Sơn: frog · Dán: frog
- Lắp: base → board → speaker, b0, b1 → deck → fan, gearbox, d0, d1, cells → tray, frog, hatch → wheel, t0, t1, t2, t3, h0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
wheel | Bánh xe thổi bóng | — | — | wheel
tray | Khay nước xà phòng | wheel | — | tray
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
t2 | Ốc vít | — | — | t2
t3 | Ốc vít | — | — | t2
frog | Vỏ hình ếch | t0, t1, t2, t3, wheel | — | frog
fan | Quạt thổi | frog | Nứt cánh quạt | fan
gearbox | Mô tơ bánh xoay | frog, wheel | Stalled gear motor | gearbox
d0 | Ốc vít | frog | — | d0
d1 | Ốc vít | frog | — | d1
deck | Đế mô tơ | fan, gearbox, d0, d1 | — | deck
speaker | Loa phát nhạc | deck | Crackling speaker | speaker
b0 | Ốc vít | deck | — | b0
b1 | Ốc vít | deck | — | b1
board | Bo mạch chính | deck, b0, b1 | Corroded power trace | board
h0 | Ốc vít | — | — | h0
hatch | Nắp pin | h0 | — | hatch
cells | Cặp pin AA | hatch | Pin bị chảy nước | cells
base | Đế hình ếch | frog, tray, deck, speaker, board, hatch, cells | — | base

## Màn 8 · Đài cassette (boombox)

- YPM v7 · 27 chi tiết
- Tháo: dial, antenna, bdoor, s0, s1, s2, s3, s4, s5, h0, h1 → handle, batt0, batt1, batt2, batt3, batt4, batt5 → back → keys, board, d0, d1 → spkL, spkR, deck → front
- Bụi: back · Bẩn bám: front
- Lỗi: board · Thao tác: board / tape 0
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: board / burn, antenna / corrode
- Sơn: front · Dán: front
- Lắp: front → spkL, spkR, deck → keys, board, d0, d1 → back → handle, batt0, batt1, batt2, batt3, batt4, batt5 → dial, antenna, bdoor, s0, s1, s2, s3, s4, s5, h0, h1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | spkL, spkR, deck, dial, keys, board | — | front
spkL | Loa | board | — | spkL
spkR | Loa | board | Rách màng loa | spkR
deck | Bộ chạy băng | d0, d1, board | Đứt dây curoa băng | deck
dial | Cửa sổ dò đài | — | — | dial
keys | Dãy nút bấm | back | Kẹt phím play | keys
handle | Quai xách | h0, h1 | — | handle
antenna | Ăng-ten kéo dài | — | Cong ăng-ten | antenna
back | Nắp lưng | s0, s1, s2, s3, s4, s5, bdoor, batt0, batt1, batt2, batt3, batt4, batt5, handle, antenna | — | back
bdoor | Nắp pin | — | — | bdoor
batt0 | Pin đại | bdoor | Cell pin bị rò | batt0
batt1 | Pin đại | bdoor | — | batt1
batt2 | Pin đại | bdoor | — | batt2
batt3 | Pin đại | bdoor | — | batt3
batt4 | Pin đại | bdoor | — | batt4
batt5 | Pin đại | bdoor | — | batt5
board | Bo mạch chính | back | Cháy mạch khuếch đại | board
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s3
s3 | Ốc vít | — | — | s3
s4 | Ốc vít | — | — | s4
s5 | Ốc vít | — | — | s5
h0 | Ốc vít | — | — | s0
h1 | Ốc vít | — | — | s0
d0 | Ốc vít | back | — | d0
d1 | Ốc vít | back | — | d1

## Màn 9 · Máy nướng bánh mì (toaster2)

- YPM v7 · 23 chi tiết
- Tháo: lever, dial, crumb, r0, r1, e0, e1, b0, f0, f1 → shell → reflector, guardF, guardB, board, cord → elemF, elemM, elemB → carriage → magnet → frame → base
- Bụi: guardB · Bẩn bám: reflector, elemB
- Lỗi: elemM, carriage, magnet · Thao tác: elemM / tape 0, carriage / traces 0, magnet / solder 0
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: elemM / burn, carriage / gunk, magnet / pop, board / joint
- Sơn: shell · Dán: —
- Lắp: base → frame → magnet → carriage → elemF, elemM, elemB → reflector, guardF, guardB, board, cord → shell → lever, dial, crumb, r0, r1, e0, e1, b0, f0, f1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
base | Đế máy | shell, crumb, frame, cord | — | base
shell | Thân máy nướng | lever, dial, r0, r1, e0, e1 | — | shell
lever | Cần gạt và viền | — | — | lever
dial | Bảng chỉnh nhiệt | — | — | dial
crumb | Khay hứng vụn | — | — | crumb
reflector | Tấm phản nhiệt | shell | — | reflector
elemF | Thanh nhiệt trước | reflector | Đứt dây điện trở | elemF
elemM | Thanh nhiệt giữa | guardF, guardB | Đứt thanh nhiệt | elemM
elemB | Thanh nhiệt sau | reflector | — | elemB
guardF | Khung chắn trước | shell | — | guardF
guardB | Khung chắn sau | shell | — | guardB
carriage | Giá nâng bánh | lever, guardF, guardB, elemF, elemM, reflector | Yếu lò xo giá nâng | carriage
magnet | Nam châm giữ | carriage | Hỏng cuộn nam châm | magnet
board | Bo hẹn giờ | shell, b0 | Lệch chip hẹn giờ | board
cord | Dây nguồn | shell | Lỏng cầu đấu dây nguồn | cord
frame | Khung thanh nhiệt | elemF, elemM, elemB, carriage, magnet, board, cord, reflector, guardF, guardB, f0, f1 | — | frame
r0 | Ốc vít | — | — | r0
r1 | Ốc vít | — | — | r1
e0 | Ốc vít | — | — | e1
e1 | Ốc vít | — | — | e1
b0 | Ốc vít | — | — | b0
f0 | Ốc vít | — | — | f0
f1 | Ốc vít | — | — | f1

## Màn 10 · Máy tính chơi game (gamingpc)

- YPM v7 · 25 chi tiết
- Tháo: k0, k1, p0, p1, sideglass → backpanel, psu, r0, r1, ram0, g0, g1, cables, bottomfans, frontglass → aio, gpu, sidefans → m0, m1, m2, m3, rearfan → mobo → chassis
- Bụi: aio, sidefans · Bẩn bám: backpanel, gpu
- Lỗi: psu, mobo · Thao tác: psu / tape 3, mobo / solder 3
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: mobo / gunk, cables / fray, psu / swap
- Sơn: backpanel · Dán: backpanel
- Lắp: chassis → mobo → m0, m1, m2, m3, rearfan → aio, gpu, sidefans → backpanel, psu, r0, r1, ram0, g0, g1, cables, bottomfans, frontglass → k0, k1, p0, p1, sideglass

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
chassis | Khung máy | sideglass, frontglass, backpanel, psu, mobo, aio, rearfan, sidefans, bottomfans, cables, gpu | — | chassis
backpanel | Tấm lưng | k0, k1 | — | backpanel
k0 | Ốc vặn tay | — | — | m0
k1 | Ốc vặn tay | — | — | m0
psu | Bộ nguồn | p0, p1 | Chết nguồn | psu
p0 | Ốc vít | — | — | m0
p1 | Ốc vít | — | — | m0
mobo | Bo mạch chủ | m0, m1, m2, m3, aio, ram0, gpu, cables, rearfan | Cong chân socket | mobo
m0 | Ốc vít | sideglass, aio, gpu, cables | — | m0
m1 | Ốc vít | sideglass, aio, gpu, cables | — | m1
m2 | Ốc vít | sideglass, aio, gpu, cables | — | m2
m3 | Ốc vít | sideglass, aio, gpu, cables | — | m3
aio | Bộ tản nhiệt nước | sideglass, r0, r1 | Hỏng bơm | aio
r0 | Ốc vít | sideglass | — | m0
r1 | Ốc vít | sideglass | — | m0
ram0 | Cặp thanh RAM | sideglass | Lỗi RAM | ram0
gpu | Card đồ họa | g0, g1, cables | Hỏng bơm | gpu
g0 | Ốc vít | sideglass | — | m0
g1 | Ốc vít | sideglass | — | m0
cables | Bộ dây nguồn | sideglass | — | cables
sidefans | Cụm quạt bên | sideglass, bottomfans | Kẹt quạt | sidefans
bottomfans | Dãy quạt đáy | sideglass | Kẹt quạt | bottomfans
rearfan | Quạt sau | sideglass, aio | — | rearfan
frontglass | Kính trước | sideglass | — | frontglass
sideglass | Kính hông | — | — | sideglass

## Màn 11 · Máy nuôi thú ảo (petegg)

- YPM v7 · 14 chi tiết
- Tháo: cell, s0, s1, s2, s3, d0, strap → front, door → back → buzzer → board → lcd, pad
- Bụi: strap · Bẩn bám: front, pad
- Lỗi: board · Thao tác: board / solder 1
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: board / burn
- Sơn: front · Dán: —
- Lắp: lcd, pad → board → buzzer → back → front, door → cell, s0, s1, s2, s3, d0, strap

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | strap | — | front
lcd | Màn hình LCD | board | — | lcd
pad | Đệm nút bấm | board | — | pad
board | Bo mạch chính | buzzer, cell | Cháy chip hẹn giờ | board
buzzer | Còi báo | back | Câm còi báo | buzzer
cell | Pin cúc áo | — | — | cell
back | Vỏ sau | s0, s1, s2, s3, door | — | back, stem
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
door | Nắp pin | d0 | — | door
d0 | Ốc vít | — | — | d0
strap | Dây móc khóa | — | — | strap

## Màn 12 · Máy sấy tóc (hairdryer)

- YPM v7 · 13 chi tiết
- Tháo: nozzle, cap, filter, s0, s1, s2, s3 → shellTop → heater, motor, board, cord → shellBot
- Bụi: shellBot · Bẩn bám: —
- Lỗi: heater · Thao tác: heater / solder 0
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: heater / burn, cord / fray
- Sơn: — · Dán: —
- Lắp: shellBot → heater, motor, board, cord → shellTop → nozzle, cap, filter, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
shellBot | Vỏ dưới | nozzle, heater, motor, board, cord | — | shellBot
shellTop | Vỏ trên | s0, s1, s2, s3, nozzle, filter | Nứt vỏ | shellTop
nozzle | Đầu thổi | — | — | nozzle
cap | Nắp sau | — | — | cap
filter | Lưới lọc gió | — | — | filter
heater | Thanh nhiệt | shellTop | Đứt dây nhiệt | heater
motor | Mô tơ | shellTop | Cháy động cơ | motor
board | Bo điều khiển | shellTop | Cháy tiếp điểm công tắc | board
cord | Dây nguồn | shellTop | — | cord
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s0
s3 | Ốc vít | — | — | s0

## Màn 13 · Tivi xanh ngọc (tealtv)

- YPM v7 · 17 chi tiết
- Tháo: antenna, panel, s0, s1, s2, s3 → back → yoke, c0, c1, u0 → chassis, tuner → speaker, tube → bezel → cabinet
- Bụi: cabinet, chassis · Bẩn bám: —
- Lỗi: chassis, tuner · Thao tác: chassis / traces 1, tuner / solder 0
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: tuner / pop, chassis / cut
- Sơn: cabinet · Dán: —
- Lắp: cabinet → bezel → speaker, tube → chassis, tuner → yoke, c0, c1, u0 → back → antenna, panel, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
cabinet | Vỏ tivi | bezel, antenna | — | cabinet
bezel | Viền trước | tube, tuner, speaker, panel | — | bezel
antenna | Ăng-ten kéo dài | — | — | antenna
panel | Bảng điều khiển | — | — | panel
back | Vỏ sau | s0, s1, s2, s3 | — | back
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
yoke | Cuộn lái tia | back | — | yoke
chassis | Bo mạch chính | back, c0, c1 | Đứt cầu chì | chassis
c0 | Ốc vít | back | — | c0
c1 | Ốc vít | back | — | c1
tuner | Bộ dò kênh | back, u0 | Hỏng bộ dò kênh | tuner
u0 | Ốc vít | back | — | u0
speaker | Loa | chassis | Rách màng loa | speaker
tube | Đèn hình | yoke, chassis | — | tube

## Màn 14 · Máy thổi lá (leafblower)

- YPM v7 · 26 chi tiết
- Tháo: tube, g0, g1, g2, i0, h0, h1, airfilter, m0, s0, s1, r0, r1, t0, t1 → grille, handle, muffler, starter, tank → impeller, shroud → plug → coil → engine → volute
- Bụi: — · Bẩn bám: shroud, volute
- Lỗi: coil · Thao tác: coil / solder 1
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: coil / crack, starter / tangle
- Sơn: — · Dán: shroud
- Lắp: volute → engine → coil → plug → impeller, shroud → grille, handle, muffler, starter, tank → tube, g0, g1, g2, i0, h0, h1, airfilter, m0, s0, s1, r0, r1, t0, t1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
tube | Ống thổi | — | — | tube
grille | Lưới hút gió | g0, g1, g2 | — | grille
g0 | Ốc vít | — | — | g0
g1 | Ốc vít | — | — | g1
g2 | Ốc vít | — | — | g2
impeller | Cánh bơm | grille, i0 | — | impeller
i0 | Đai ốc | — | — | g0
handle | Tay cầm | h0, h1 | — | handle
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
airfilter | Nắp lọc gió | — | — | airfilter
muffler | Ống giảm thanh | m0 | — | muffler
m0 | Ốc vít | — | — | m0
shroud | Vỏ động cơ | airfilter, muffler, handle, s0, s1 | — | shroud
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
plug | Bugi | shroud | Bugi bám muội | plug
starter | Bộ giật khởi động | r0, r1 | Snapped starter cord | starter
r0 | Ốc vít | — | — | r0
r1 | Ốc vít | — | — | r1
coil | Cuộn đánh lửa | plug | Cracked ignition coil | coil
engine | Động cơ | coil, plug, shroud, impeller | — | engine
tank | Bình xăng | t0, t1 | — | tank
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
volute | Vỏ quạt | tube, grille, impeller, handle, engine, tank | — | volute

## Màn 15 · Mèo robot (spacecatbot)

- YPM v7 · 20 chi tiết
- Tháo: armL, armR, v0, v1 → visor, c0, c1, c2 → eyes, chest, k0, k1 → keys, speaker, helmet → deck → joints → board → battery → back
- Bụi: — · Bẩn bám: deck, back
- Lỗi: eyes · Thao tác: eyes / rotate 2
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: eyes / pop, board / joint, keys / cut, battery / bare
- Sơn: — · Dán: helmet
- Lắp: back → battery → board → joints → deck → keys, speaker, helmet → eyes, chest, k0, k1 → visor, c0, c1, c2 → armL, armR, v0, v1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
armL | Tay trái | — | — | armL
armR | Tay phải | — | — | armR
visor | Kính mặt | v0, v1 | — | visor
v0 | Ốc vít | — | — | v0
v1 | Ốc vít | — | — | v1
eyes | Bo đèn mắt | visor | Hỏng đèn mắt | eyes
chest | Nắp ngực | armL, armR, c0, c1, c2 | — | chest
c0 | Ốc vít | armL, armR | — | c0
c1 | Ốc vít | armL, armR | — | c1
c2 | Ốc vít | armL, armR | — | c2
keys | Bo nút ngực | chest | — | keys
speaker | Loa | chest | — | speaker
helmet | Vỏ mũ | visor, k0, k1 | — | —, jet, —, —
deck | Khung bên trong | helmet, eyes, keys, speaker, chest | — | deck
k0 | Ốc vít | visor | — | k0
k1 | Ốc vít | visor | — | k1
joints | Thanh servo tay | deck, armL, armR | Mòn bánh răng servo tay | joints
board | Bo mạch chính | joints, deck | — | board
battery | Bộ pin | board | Phồng pin | —
back | Vỏ sau | battery, board, joints, chest, helmet | — | —, —

## Màn 16 · Bếp điện (elecstove)

- YPM v7 · 23 chi tiết
- Tháo: grille, vent, s0, s1, s2, s3 → top → coil, duct, cap, choke, rectifier, fuse, display, b0, b1 → bracket, fan, k0, k1 → sink → board → base
- Bụi: — · Bẩn bám: base, top, board
- Lỗi: — · Thao tác: —
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: display / leds
- Sơn: — · Dán: —
- Lắp: base → board → sink → bracket, fan, k0, k1 → coil, duct, cap, choke, rectifier, fuse, display, b0, b1 → top → grille, vent, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
base | Vỏ đáy | board, fan, grille, vent, display | — | base, cord
top | Mặt kính | s0, s1, s2, s3 | Nứt kính | top
coil | Cuộn dây từ | top | Cháy cuộn dây | coil, sensor
bracket | Giá cuộn dây | coil, b0, b1 | — | bracket
duct | Ống dẫn gió | top | — | duct
fan | Quạt làm mát | duct | Kẹt quạt | fan
sink | Bộ tản nhiệt | duct, k0, k1 | Nổ IGBT | sink
cap | Tụ điện | top | Phồng tụ | cap
choke | Cuộn lọc điện | top | Cháy cuộn lọc | choke
rectifier | Bộ chỉnh lưu | top | Chập cầu chỉnh lưu | rectifier
fuse | Cầu chì | top | Đứt cầu chì | fuse
display | Bo hiển thị | top | Liệt phím cảm ứng | display
board | Bo nguồn | bracket, sink, cap, choke, rectifier, fuse | Cháy chip điều khiển | board
grille | Lưới hút gió | — | — | grille
vent | Nắp thông gió sau | — | — | vent
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
b0 | Ốc vít | top | — | b0
b1 | Ốc vít | top | — | b1
k0 | Ốc vít | duct | — | k0
k1 | Ốc vít | duct | — | k1

## Màn 17 · Máy chữ màu kem (creamtypewriter)

- YPM v7 · 17 chi tiết
- Tháo: bail, spools → s2, s3, platen → carriage → s0, s1 → hood → s4, s5, keys, escape, drum, bell → typebars → body
- Bụi: carriage · Bẩn bám: hood, platen
- Lỗi: spools, keys · Thao tác: keys / rotate 2, spools / traces 2
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: —
- Sơn: — · Dán: —
- Lắp: body → typebars → s4, s5, keys, escape, drum, bell → hood → s0, s1 → carriage → s2, s3, platen → bail, spools

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Thân máy chữ | hood, keys, typebars, escape, drum, bell | — | body
hood | Nắp trên | carriage, spools, s0, s1, s2, s3 | — | hood
s0 | Ốc vít | carriage | — | s0
s1 | Ốc vít | carriage | — | s1
s2 | Ốc vít | spools | — | s2
s3 | Ốc vít | spools | — | s3
bail | Thanh giữ giấy | — | — | bail
platen | Trục cuốn giấy | bail | Chai cao su trục cuốn | platen
carriage | Bàn trượt | platen | — | carriage
spools | Cuộn ruy băng | — | Khô ruy băng | spools
typebars | Cụm cần gõ chữ | hood, s4, s5 | Kẹt cần chữ | typebars
s4 | Ốc vít | hood | — | s4
s5 | Ốc vít | hood | — | s5
keys | Bàn phím | hood | Chết LED | keys
escape | Bánh răng bước chữ | hood | — | escape
drum | Tang cuốn dây | hood | Đứt dây kéo | drum
bell | Chuông báo lề | hood | — | bell

## Màn 18 · Súng đồ chơi (toyblaster)

- YPM v7 · 20 chi tiết
- Tháo: clip, scope, drum, muzzle, hs0, hs1, s0, s1, s2, s3, s4, b0, b1 → pump, handle, shellR → spring → battery → cylinder → shellL
- Bụi: pump · Bẩn bám: handle, shellR, spring
- Lỗi: battery · Thao tác: battery / tape 2
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: battery / bare, board / leds
- Sơn: — · Dán: shellR
- Lắp: shellL → cylinder → battery → spring → pump, handle, shellR → clip, scope, drum, muzzle, hs0, hs1, s0, s1, s2, s3, s4, b0, b1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
clip | Băng đạn | — | — | clip
scope | Ống ngắm | — | — | scope
drum | Ổ xoay | — | — | drum
muzzle | Đầu nòng | — | — | muzzle
pump | Tay bơm | muzzle | — | pump
handle | Tay cầm | hs0, hs1 | — | handle
hs0 | Ốc vít | — | — | hs0
hs1 | Ốc vít | — | — | hs1
shellR | Vỏ phải | scope, clip, drum, muzzle, s0, s1, s2, s3, s4 | — | shellR
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
s4 | Ốc vít | — | — | s4
spring | Lò xo chính | shellR | — | spring
cylinder | Xi-lanh khí | shellR, spring, battery | — | cylinder
battery | Bộ pin | shellR, spring, b0, b1 | Gỉ tiếp điểm pin | battery, trigger, board
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
shellL | Vỏ trái | shellR, cylinder, battery, spring, handle, pump | — | shellL

## Màn 19 · Máy pha cà phê đỏ (redespresso)

- YPM v7 · 20 chi tiết
- Tháo: portafilter, cap, knob, wand, tray, p0, p1, s2, s3 → tank, panel → s0, s1 → shell → boiler, b0, b1 → board → pump → frame
- Bụi: tank · Bẩn bám: shell
- Lỗi: board · Thao tác: board / solder 1
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: board / burn, boiler / scale
- Sơn: — · Dán: shell
- Lắp: frame → pump → board → boiler, b0, b1 → shell → s0, s1 → tank, panel → portafilter, cap, knob, wand, tray, p0, p1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
frame | Khung sau | shell, board, pump, boiler | — | —
shell | Vỏ đỏ | portafilter, cap, tank, knob, wand, tray, panel, s0, s1, s2, s3 | — | shell, —
portafilter | Tay cầm pha | — | — | portafilter
cap | Nắp trên | — | — | cap
tank | Bình nước | cap | — | tank
knob | Núm xả hơi | — | — | knob
wand | Vòi đánh sữa | — | — | wand
tray | Khay hứng nước | — | — | tray
panel | Bảng điều khiển | p0, p1 | — | panel
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
s0 | Ốc vít | panel | — | s0
s1 | Ốc vít | panel | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
boiler | Nồi hơi | shell | Đóng cặn nồi hơi | boiler
board | Bo điều khiển | shell, b0, b1 | Cháy rơ-le | board
b0 | Ốc vít | shell | — | b0
b1 | Ốc vít | shell | — | b1
pump | Máy bơm nước | board | Kẹt bơm | pump

## Màn 20 · Tủ game mini (miniarcade)

- YPM v7 · 26 chi tiết
- Tháo: ball, buttons, m0, m1, b0, b1, b2, b3, c0, c1, d0, d1 → marquee, bezel, cpanel, coinDoor → mlight, grille, kick → speakers, tray → screen → board → sidePanel → frame → body
- Bụi: sidePanel, body · Bẩn bám: frame
- Lỗi: — · Thao tác: —
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: board / joint, joystick / cut, screen / glitch
- Sơn: — · Dán: —
- Lắp: body → frame → sidePanel → board → screen → speakers, tray → mlight, grille, kick → marquee, bezel, cpanel, coinDoor → ball, buttons, m0, m1, b0, b1, b2, b3, c0, c1, d0, d1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
ball | Núm cần điều khiển | — | — | ball
buttons | Cụm nút chơi | — | — | buttons
marquee | Bảng tên | m0, m1 | — | marquee
mlight | Đèn bảng tên | marquee | Chết đèn LED bảng tên | mlight, —
grille | Lưới loa | marquee | — | grille
speakers | Cặp loa | grille | — | speakers, —, —
bezel | Viền màn hình | b0, b1, b2, b3 | — | bezel
screen | Tấm màn hình | bezel, speakers | Chết màn hình | —
cpanel | Bảng điều khiển | ball, buttons, c0, c1 | — | cpanel, —, joystick
coinDoor | Cửa bỏ xu | d0, d1 | — | coinDoor
tray | Khay xu | coinDoor, kick | — | tray
kick | Tấm chân tủ | coinDoor | — | kick
board | Bo mạch game | screen, cpanel, marquee, mlight, grille, speakers, bezel, kick, tray | Nứt mối hàn | board, —, psu, —
sidePanel | Tấm trái | board, mlight, speakers, cpanel, tray | — | sidePanel
frame | Khung tủ | sidePanel, kick, grille, screen | — | frame
body | Tấm phải | frame | — | body
m0 | Ốc vít | — | — | m0
m1 | Ốc vít | — | — | m1
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
b2 | Ốc vít | — | — | b2
b3 | Ốc vít | — | — | b3
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
d0 | Ốc vít | — | — | d0
d1 | Ốc vít | — | — | d1

## Màn 21 · Bàn chải điện (toothbrush)

- YPM v7 · 8 chi tiết
- Tháo: cap, head, s0, s1 → back → motor, board → front
- Bụi: head · Bẩn bám: front, back
- Lỗi: motor, board · Thao tác: motor / traces 0, board / tape 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: board / leak, motor / relay
- Sơn: front · Dán: —
- Lắp: front → motor, board → back → cap, head, s0, s1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | motor, board | — | front
motor | Mô tơ rung | back, head | Kẹt động cơ | motor
board | Pin và bo mạch | back, cap | Chết cell pin | board
back | Vỏ sau | s0, s1, cap | — | back
cap | Nắp đáy | — | — | cap
head | Đầu bàn chải | — | Toè lông chải | head
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1

## Màn 22 · Máy lọc nước (rofilter)

- YPM v7 · 29 chi tiết
- Tháo: manifold, shutoff, post, tank, faucet, f0, f1, f2, f3, c0, c1, p0, p1, t0, t1, d0, d1 → h0, h1, h2, restrictor, transformer, drain → cap → element → mhousing → clips, clips_filterclip → frame
- Bụi: mhousing · Bẩn bám: frame, clips
- Lỗi: element, transformer · Thao tác: element / traces 0, transformer / traces 0
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: element / gunk, pump / gunk, transformer / bare
- Sơn: frame · Dán: —
- Lắp: frame → clips, clips_filterclip → mhousing → element → cap → h0, h1, h2, restrictor, transformer, drain → manifold, shutoff, post, tank, faucet, f0, f1, f2, f3, c0, c1, p0, p1, t0, t1, d0, d1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
frame | Giá treo tường | clips, transformer, h0, h1, h2, post, mhousing, manifold | — | —
h0 | Lõi lọc cặn | manifold | Tắc lõi lọc thô | h0, —
h1 | Lõi lọc than nén | manifold | — | h1, —
h2 | Lõi lọc than hạt | manifold | Nứt vỏ | h2, —
mhousing | Vỏ màng lọc | element, shutoff, cap | — | mhousing
element | Màng lọc RO | cap | Bẩn màng RO | element
cap | Nắp màng lọc | restrictor | — | cap
restrictor | Bộ hạn chế dòng | manifold | — | restrictor
manifold | Cụm ống nước | — | — | manifold
shutoff | Van khóa nước | — | Kẹt màng van | shutoff
post | Lõi lọc than sau | — | — | post
clips | Kẹp cốc lọc | mhousing, post, c0 | — | —
clips_filterclip | Kẹp cốc lọc | mhousing, post, c1 | — | —
transformer | Bơm tăng áp | t0, t1, manifold, p0, p1 | — | transformer, pump
tank | Bình áp | — | Xẹp hơi bình áp | —
faucet | Vòi nước uống | — | Vòi rỉ nước | —
drain | Kẹp ống xả | d0, d1 | — | —
f0 | Ốc vít | — | — | f0
f1 | Ốc vít | — | — | f1
f2 | Ốc vít | — | — | f2
f3 | Ốc vít | — | — | f3
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
d0 | Bu lông | — | — | d0
d1 | Bu lông | — | — | d1

## Màn 23 · Đĩa bay đồ chơi (ufotoy)

- YPM v7 · 15 chi tiết
- Tháo: dome, wheel, s0, s1, s2, s3, d0 → alien, door → cockpit, cells → top → rim → board → base
- Bụi: wheel · Bẩn bám: board, door, base
- Lỗi: cockpit, rim, board · Thao tác: cockpit / rotate 0, rim / rotate 0, board / tape 0
- Dây theo cấu hình: 6 · color
- Biến thể hỏng UDM: cockpit / pop, motor / burn, board / cut, rim / leds
- Sơn: top · Dán: —
- Lắp: base → board → rim → top → cockpit, cells → alien, door → dome, wheel, s0, s1, s2, s3, d0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
dome | Vòm kính | — | — | dome
alien | Phi công vũ trụ | dome | — | alien
cockpit | Đèn buồng lái | alien, dome | Bóng đèn vòm không sáng | cockpit
top | Vỏ trên | cockpit, s0, s1, s2, s3 | — | top
rim | Đèn viền | top | Đèn viền không sáng | rim
board | Bo đèn nhấp nháy | top, rim | Cháy động cơ | board, motor
door | Nắp pin | d0 | — | door
cells | Cặp pin AA | door | Gỉ tiếp điểm pin | cells
wheel | Bánh dẫn động | — | — | wheel
base | Đế đĩa bay | rim, board, cells, wheel, door | — | base
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
d0 | Ốc vít | — | — | d0

## Màn 24 · Máy chiếu mini (projector)

- YPM v7 · 14 chi tiết
- Tháo: focusring, s0, s1, s2, s3 → topcover, lens → dmd, fan, speaker → heatsink, psu → engine → housing
- Bụi: topcover · Bẩn bám: housing
- Lỗi: heatsink · Thao tác: heatsink / traces 1
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: board / corrode
- Sơn: — · Dán: housing
- Lắp: housing → engine → heatsink, psu → dmd, fan, speaker → topcover, lens → focusring, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
housing | Thân máy | engine, heatsink, psu | — | housing
engine | Bộ chiếu hình | dmd, lens, heatsink | — | engine
dmd | Chip tạo hình | topcover | Điểm ảnh kẹt | dmd
heatsink | Bo mạch chính | fan, topcover | Bo mạch bị gỉ | heatsink, board, led
fan | Quạt làm mát | topcover | Kẹt quạt | fan
psu | Bo nguồn | speaker | Nổ tụ | psu
speaker | Loa | topcover | — | speaker
topcover | Nắp trên | s0, s1, s2, s3 | — | topcover
lens | Ống kính chiếu | focusring | Xước ống kính | lens
focusring | Vòng ống kính | — | — | focusring
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3

## Màn 25 · Xe đua đồ chơi (toyracer)

- YPM v7 · 29 chi tiết
- Tháo: bs0, bs1, ws0, ws1, seat, ns0, ns1, ps0, ps1, pipes, axleF_frontwheel_2, axleF_frontwheel → wing, nose, podL, podR, chassis_batterycover → body, ss0, ss1, battery → splitter, axleR, bd0, bd1, speaker → board, motor → chassis
- Bụi: — · Bẩn bám: axleR
- Lỗi: board, motor · Thao tác: board / rotate 0, motor / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: battery / bare, board / tuner, motor / relay
- Sơn: body · Dán: body
- Lắp: chassis → board, motor → splitter, axleR, bd0, bd1, speaker → body, ss0, ss1, battery → wing, nose, podL, podR, chassis_batterycover → bs0, bs1, ws0, ws1, seat, ns0, ns1, ps0, ps1, pipes, axleF_frontwheel_2, axleF_frontwheel

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Vỏ thân xe | wing, seat | — | body
bs0 | Ốc vít | — | — | bs0
bs1 | Ốc vít | — | — | bs1
wing | Cánh gió sau | ws0, ws1 | — | wing
ws0 | Ốc vít | — | — | ws0
ws1 | Ốc vít | — | — | ws1
seat | Yên xe | — | — | seat
nose | Chóp mũi | ns0, ns1 | — | nose, lights
ns0 | Ốc vít | — | — | ns0
ns1 | Ốc vít | — | — | ns1
splitter | Cánh trước | ss0, ss1 | — | splitter
ss0 | Ốc vít | nose | — | ss0
ss1 | Ốc vít | nose | — | ss1
podL | Hông trái | ps0 | — | podL
podR | Hông phải | pipes, ps1 | — | podR
ps0 | Ốc vít | — | — | ps0
ps1 | Ốc vít | — | — | ps1
pipes | Ống pô | — | — | pipes
axleF_frontwheel_2 | Bánh trước | — | — | —
axleF_frontwheel | Bánh trước | — | — | —
axleR | Bánh sau | body | — | axleR
battery | Bộ pin | chassis_batterycover | — | battery
board | Bo thu sóng | body, seat, bd0, bd1 | Fried receiver board | board
bd0 | Ốc vít | body, seat | — | bd0
bd1 | Ốc vít | body, seat | — | bd1
speaker | Loa | body | Rách màng loa | speaker
motor | Mô tơ chính | body, axleR | Cháy cuộn dây mô-tơ | motor
chassis | Khung máy | body, seat, nose, splitter, podL, podR, axleR, battery, board, speaker, motor, axleF_frontwheel, axleF_frontwheel_2, chassis_batterycover | — | —
chassis_batterycover | Nắp pin | bs0, bs1 | — | —

## Màn 26 · Máy bấm tóc (y2kcrimper)

- YPM v7 · 20 chi tiết
- Tháo: cord, hingeCap, p0, p1, t0, t1, t2, t3 → panel → topArm → topHeater → topPlate → topFrame → botFrame → botPlate, spring, b0, b1 → botHeater → botArm
- Bụi: — · Bẩn bám: botPlate
- Lỗi: botHeater · Thao tác: botHeater / rotate 0
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: board / burn, cord / tangle
- Sơn: — · Dán: topArm
- Lắp: botArm → botHeater → botPlate, spring, b0, b1 → botFrame → topFrame → topPlate → topHeater → topArm → panel → cord, hingeCap, p0, p1, t0, t1, t2, t3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
cord | Dây nguồn xoay | — | — | cord
hingeCap | Nắp bản lề | — | — | hingeCap
panel | Dải điều khiển | p0, p1 | — | panel
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
topArm | Vỏ trên | t0, t1, t2, t3, panel | — | topArm
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
t2 | Ốc vít | — | — | t2
t3 | Ốc vít | — | — | t3
topHeater | Thanh nhiệt trên | topArm | — | topHeater
topPlate | Bản kẹp trên | topHeater, topArm | — | topPlate
topFrame | Lõi trên | topPlate, hingeCap | — | topFrame
botFrame | Lõi dưới | topFrame | — | botFrame
botPlate | Bản kẹp dưới | botFrame | — | botPlate
botHeater | Thanh nhiệt dưới | botPlate, botFrame, b0, b1 | Burnt thermostat circuit | botHeater, board
spring | Lò xo bản lề | botFrame | — | spring
b0 | Ốc vít | botFrame | — | b0
b1 | Ốc vít | botFrame | — | b1
botArm | Vỏ dưới | botHeater, spring, cord, hingeCap | — | botArm

## Màn 27 · Tai nghe không dây (earbuds)

- YPM v7 · 10 chi tiết
- Tháo: lid → budL, budR, s0, s1, s2, s3 → tray → board → base
- Bụi: budL, budR · Bẩn bám: base, tray
- Lỗi: board · Thao tác: board / tape 0
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: board / corrode, batt / bulge
- Sơn: base · Dán: lid
- Lắp: base → board → tray → budL, budR, s0, s1, s2, s3 → lid

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
base | Thân hộp sạc | board | — | base
board | Bo sạc | tray | Gỉ cổng USB-C | board, batt
tray | Khay tai nghe | s0, s1, s2, s3, budL, budR | — | tray
budL | Tai nghe trái | lid | Tắc lưới loa | budL
budR | Tai nghe phải | lid | Chết củ loa | budR
lid | Nắp hộp sạc | — | — | —, —
s0 | Ốc vít | lid | — | s0
s1 | Ốc vít | lid | — | s1
s2 | Ốc vít | lid | — | s2
s3 | Ốc vít | lid | — | s3

## Màn 28 · Đồng hồ ống (pixeltube)

- YPM v7 · 24 chi tiết
- Tháo: button, clipT, clipB, l0, l1, r0, r1, h0, h1, h2, h3 → capL, capR → back → controller, battery, usb, b0, b1 → frame → led, screens → bezel → tube
- Bụi: capL · Bẩn bám: capR, back, tube
- Lỗi: led, screens · Thao tác: led / rotate 0, screens / rotate 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: led / pop, usb / cut, screens / glitch
- Sơn: back · Dán: back
- Lắp: tube → bezel → led, screens → frame → controller, battery, usb, b0, b1 → back → capL, capR → button, clipT, clipB, l0, l1, r0, r1, h0, h1, h2, h3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
button | Nút chế độ | — | — | button
capL | Nắp đầu trái | l0, l1 | — | capL
capR | Nắp đầu phải | button, r0, r1 | — | capR
clipT | Kẹp trên | — | — | clipT
clipB | Kẹp dưới | — | — | clipB
back | Vỏ sau | capL, capR, clipT, clipB, h0, h1, h2, h3 | — | back
tube | Ống trong suốt | bezel, led, capL, capR | — | tube
bezel | Viền màn hình | screens | — | bezel
led | Dải đèn LED | frame | Dải LED mờ | led
screens | Dải màn hình | frame | Màn hình chết điểm ảnh | screens
controller | Bo điều khiển | back | Nứt mối hàn | controller, speaker
battery | Pin | back | Phồng pin | battery
usb | Cổng USB-C | back | Lỏng cổng USB | usb
frame | Khung bên trong | controller, battery, usb, b0, b1 | — | frame
l0 | Ốc vít | — | — | l0
l1 | Ốc vít | — | — | l1
r0 | Ốc vít | — | — | r0
r1 | Ốc vít | — | — | r1
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
h2 | Ốc vít | — | — | h2
h3 | Ốc vít | — | — | h3
b0 | Ốc vít | back | — | b0
b1 | Ốc vít | back | — | b1

## Màn 29 · Micro hồng (pinkmic)

- YPM v7 · 18 chi tiết
- Tháo: badge, knobs, knobs_echoknob, head, phone → capsule, clip, b0, b1, h0, h1, h2 → upperBlock, upperHandle → speaker, board, battery → lower
- Bụi: head · Bẩn bám: lower, upperHandle, phone
- Lỗi: board · Thao tác: board / tape 2
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: board / burn, battery / bare
- Sơn: — · Dán: upperBlock
- Lắp: lower → speaker, board, battery → upperBlock, upperHandle → capsule, clip, b0, b1, h0, h1, h2 → badge, knobs, knobs_echoknob, head, phone

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
lower | Vỏ dưới | upperBlock, upperHandle, speaker, board, battery, clip, capsule | — | lower
upperBlock | Nắp loa | b0, b1 | — | upperBlock
badge | Nắp huy hiệu | — | — | badge
upperHandle | Vỏ tay cầm | h0, h1, h2, knobs | — | upperHandle
knobs | Núm chỉnh vang | — | — | —
knobs_echoknob | Núm chỉnh vang | — | — | —
head | Đầu lưới micro | — | — | head
capsule | Đầu thu âm | head | Hỏng đầu thu | capsule
speaker | Loa | upperBlock | Rách màng loa | speaker
board | Bo khuếch đại | upperHandle | Cháy IC khuếch đại | board
battery | Viên pin | upperHandle | — | battery
clip | Kẹp điện thoại | phone | — | clip
phone | Điện thoại xem lời | — | — | phone
b0 | Ốc vít | badge | — | b0
b1 | Ốc vít | badge | — | b1
h0 | Ốc vít | knobs | — | h0
h1 | Ốc vít | knobs | — | h1
h2 | Ốc vít | knobs | — | h2

## Màn 30 · Robot cassette (tapebot)

- YPM v7 · 26 chi tiết
- Tháo: gun, p0, p1, p2, p3, k0, k1, k2, k3, door, display → panel, mixtape → battery, back → motor, board, ledboard, armG, armC, footL, footR, d0, d1 → deck → front
- Bụi: front · Bẩn bám: —
- Lỗi: board, ledboard · Thao tác: board / rotate 0, ledboard / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: board / burn, mixtape / tangle, ledboard / leds, motor / relay
- Sơn: — · Dán: back
- Lắp: front → deck → motor, board, ledboard, armG, armC, footL, footR, d0, d1 → battery, back → panel, mixtape → gun, p0, p1, p2, p3, k0, k1, k2, k3, door, display

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
gun | Súng băng keo | — | — | gun
panel | Nắp kiểm tra | p0, p1, p2, p3 | — | panel
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
p2 | Ốc vít | — | — | p2
p3 | Ốc vít | — | — | p3
battery | Bộ pin | panel | — | battery
back | Vỏ sau | k0, k1, k2, k3, panel, gun | — | back
k0 | Ốc vít | — | — | k0
k1 | Ốc vít | — | — | k1
k2 | Ốc vít | — | — | k2
k3 | Ốc vít | — | — | k3
motor | Mô tơ băng | back | Mòn chổi than mô-tơ | motor
board | Bo mạch chính | back, battery | Cháy chip nguồn | board
ledboard | Đèn mắt LED | back | Dead pixel rows | ledboard
armG | Tay băng keo | back, gun | — | armG
armC | Tay băng cassette | back | — | armC
footL | Giày trái | back | — | footL
footR | Giày phải | back | — | footR
door | Nắp khay băng | — | — | door
mixtape | Băng nhạc tổng hợp | door | — | mixtape
display | Màn hình mặt | — | — | display, —
deck | Bộ chạy băng | d0, d1, motor, mixtape | — | deck
d0 | Ốc vít | back | — | d0
d1 | Ốc vít | back | — | d1
front | Vỏ trước | door, display, ledboard, deck, motor, board, battery, back, armC, armG, footL, footR, gun, panel | — | front

## Màn 31 · Điều khiển TV (remote)

- YPM v7 · 10 chi tiết
- Tháo: cover, s0, s1, s2 → b0, b1, back → pcb → keypad → front
- Bụi: front · Bẩn bám: —
- Lỗi: pcb · Thao tác: pcb / tape 0
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: pcb / burn, keypad / stuck
- Sơn: — · Dán: —
- Lắp: front → keypad → pcb → b0, b1, back → cover, s0, s1, s2

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | keypad | — | front
keypad | Bàn phím cao su | pcb | — | keypad
pcb | Bo mạch | back | Cháy chip | pcb
b0 | Pin AA | cover | Chảy nước pin | b0
b1 | Pin AA | cover | — | b1
back | Vỏ sau | s0, s1, s2, cover | — | back
cover | Nắp pin | — | — | cover
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2

## Màn 32 · Máy game tay quay (crankhandheld)

- YPM v7 · 15 chi tiết
- Tháo: crank → s0, s1, s2, s3 → front → dpad, keys, screen, speaker → membrane → b0, b1 → board → back
- Bụi: screen, board · Bẩn bám: back
- Lỗi: board · Thao tác: board / tape 2
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: battery / bulge, keys / stuck
- Sơn: back · Dán: front
- Lắp: back → board → b0, b1 → membrane → dpad, keys, screen, speaker → front → s0, s1, s2, s3 → crank

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
crank | Tay quay | — | — | crank, dock
front | Vỏ trước | s0, s1, s2, s3 | — | front
dpad | Nút điều hướng | front | — | dpad
keys | Nút A/B | front | — | keys
screen | Màn hình LCD | front | Mờ dòng màn hình | screen
membrane | Đệm nút bấm | dpad, keys | Mòn tiếp điểm phím | membrane
speaker | Loa | front | — | speaker
board | Bo mạch chính | screen, speaker, crank, b0, b1, membrane | Phồng pin | board, battery
back | Vỏ sau | board | — | back
s0 | Ốc vít | crank | — | s0
s1 | Ốc vít | crank | — | s1
s2 | Ốc vít | crank | — | s2
s3 | Ốc vít | crank | — | s3
b0 | Ốc vít | membrane, crank | — | b0
b1 | Ốc vít | membrane, crank | — | b1

## Màn 33 · Flycam (drone)

- YPM v7 · 18 chi tiết
- Tháo: p0, p1, p2, p3, batt, s0, s1, s2, s3 → m0, m1, m2, m3, shell → fc, gimbal, gear → frame
- Bụi: m0, m2 · Bẩn bám: shell
- Lỗi: fc · Thao tác: fc / solder 2
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: fc / swap
- Sơn: shell · Dán: —
- Lắp: frame → fc, gimbal, gear → m0, m1, m2, m3, shell → p0, p1, p2, p3, batt, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
frame | Khung chữ X | fc, gimbal, gear, m0, m1, m2, m3 | — | frame
m0 | Mô tơ | p0 | Cháy cuộn dây | m0
m1 | Mô tơ | p1 | Cháy cuộn dây | m1
m2 | Mô tơ | p2 | — | m2
m3 | Mô tơ | p3 | — | m3
p0 | Cánh quạt | — | — | p0
p1 | Cánh quạt | — | — | p1
p2 | Cánh quạt | — | Mẻ cánh | p2
p3 | Cánh quạt | — | — | p3
fc | Bo điều khiển bay | shell | Bo mạch bị gỉ | fc
gimbal | Camera chống rung | shell | Xước ống kính | gimbal
gear | Càng hạ cánh | shell | — | gear
shell | Vỏ trên | s0, s1, s2, s3, batt | — | shell
batt | Pin máy bay | — | Phồng pin | batt
s0 | Bu lông | — | — | s0
s1 | Bu lông | — | — | s1
s2 | Bu lông | — | — | s2
s3 | Bu lông | — | — | s3

## Màn 34 · Đèn bão (stormlantern)

- YPM v7 · 15 chi tiết
- Tháo: tc0, tc1, dh0, dh1 → topcap, door → guard, frame, compass → globe, tk0, tk1 → burner → tank → base
- Bụi: base · Bẩn bám: guard, globe
- Lỗi: burner · Thao tác: burner / traces 0
- Dây theo cấu hình: 3 · symbol
- Biến thể hỏng UDM: burner / relay
- Sơn: base · Dán: —
- Lắp: base → tank → burner → globe, tk0, tk1 → guard, frame, compass → topcap, door → tc0, tc1, dh0, dh1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
topcap | Nắp trên | tc0, tc1 | — | topcap, bail
tc0 | Ốc vít | — | — | tc0
tc1 | Ốc vít | — | — | tc1
guard | Lồng thép | topcap | — | guard
globe | Bóng kính | topcap, guard | — | globe
burner | Đầu đốt | globe | Jammed wick wheel | burner
frame | Ống dẫn gió | topcap | — | frame
tank | Bình xăng | burner, frame, guard, tk0, tk1 | Xì mối hàn bình | tank, fillcap
tk0 | Ốc vít | guard | — | tk0
tk1 | Ốc vít | guard | — | tk1
door | Cửa đế | dh0, dh1 | Xì mối hàn bình | door
dh0 | Ốc vít | — | — | dh0
dh1 | Ốc vít | — | — | dh1
compass | La bàn | door | — | compass
base | Bình đế | tank, door, compass | — | base

## Màn 35 · Xe heo (pigkart)

- YPM v7 · 23 chi tiết
- Tháo: n4, n5, n6, n7, n0, n1, n2, n3, pilot, wingL, wingR, thrusters, snout → shellTop, wheelFL, wheelFR, wheelRL, wheelRR → board, motor → battery, steer → chassis
- Bụi: shellTop, thrusters · Bẩn bám: chassis
- Lỗi: snout · Thao tác: snout / rotate 2
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: board / burn, battery / bare, snout / leds
- Sơn: shellTop · Dán: —
- Lắp: chassis → battery, steer → board, motor → shellTop, wheelFL, wheelFR, wheelRL, wheelRR → n4, n5, n6, n7, n0, n1, n2, n3, pilot, wingL, wingR, thrusters, snout

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
chassis | Khung dưới | shellTop, battery, motor, steer, wheelFL, wheelFR, wheelRL, wheelRR, snout | — | chassis
shellTop | Vỏ trên | n4, n5, n6, n7, pilot, wingL, wingR, thrusters, snout | — | shellTop
n4 | Ốc vít | — | — | n4
n5 | Ốc vít | — | — | n5
n6 | Ốc vít | — | — | n6
n7 | Ốc vít | — | — | n7
n0 | Ốc vít | — | — | n4
n1 | Ốc vít | — | — | n4
n2 | Ốc vít | — | — | n4
n3 | Ốc vít | — | — | n4
wheelFL | Bánh trước trái | n0 | — | wheelFL
wheelFR | Bánh trước phải | n1 | — | wheelFR
wheelRL | Bánh sau trái | n2 | — | wheelRL
wheelRR | Bánh sau phải | n3 | — | wheelRR
pilot | Phi công đồ chơi | — | — | pilot
wingL | Cánh trái | — | — | wingL
wingR | Cánh phải | — | — | wingR
thrusters | Cụm ống phản lực | — | — | thrusters
snout | Đèn mũi | — | — | snout
board | Bo mạch xe | shellTop | Cháy mạch điều tốc | board
battery | Bộ pin | board | — | battery
motor | Mô tơ sau | shellTop | Cháy động cơ | motor
steer | Bộ lái | shellTop, board | — | steer

## Màn 36 · Máy tính cầm tay (calculator)

- YPM v7 · 15 chi tiết
- Tháo: plate, window, batt_battery, s0, s1, t0, t1 → batt, bottom → board → lcd, domes → numkeys, fnkeys → top
- Bụi: bottom · Bẩn bám: domes, board
- Lỗi: lcd, numkeys · Thao tác: lcd / rotate 0, numkeys / traces 0
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: lcd / glitch, numkeys / stuck
- Sơn: top · Dán: —
- Lắp: top → numkeys, fnkeys → lcd, domes → board → batt, bottom → plate, window, batt_battery, s0, s1, t0, t1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
top | Vỏ trên | plate, window, board, lcd, numkeys, fnkeys, domes | — | top
plate | Mặt kim loại | — | Cong mặt nhôm | plate
window | Ô hiển thị | — | Xước kính | window
lcd | Màn hình LCD | board | Mờ màn hình | lcd
numkeys | Phím số | domes | Kẹt phím | numkeys
fnkeys | Nút chức năng | domes | — | fnkeys
domes | Đệm nút bấm | board | Rách màng phím | domes
board | Bo mạch | batt, bottom | Gỉ tiếp điểm | board
batt | Khay pin | batt_battery | Rách màng phím | —
batt_battery | Pin | — | Rách màng phím | —
bottom | Vỏ dưới | s0, s1, t0, t1 | — | bottom
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1

## Màn 37 · Đàn điện tử mini (synth)

- YPM v7 · 23 chi tiết
- Tháo: tray, knob0, knob1, knob2, knob3, p0, p1, p2, p3, p4, p5 → panel → screen, speaker, k0, k1 → potboard, keybed → contacts, m0, m1 → mainboard → case
- Bụi: panel, screen · Bẩn bám: speaker, keybed, case
- Lỗi: potboard, mainboard · Thao tác: potboard / solder 0, mainboard / solder 0
- Dây theo cấu hình: 6 · color
- Biến thể hỏng UDM: potboard / corrode, mainboard / pop, contacts / cut
- Sơn: — · Dán: —
- Lắp: case → mainboard → contacts, m0, m1 → potboard, keybed → screen, speaker, k0, k1 → panel → tray, knob0, knob1, knob2, knob3, p0, p1, p2, p3, p4, p5

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
tray | Khay pin | — | — | tray
knob0 | Nắp núm vặn | — | — | knob0
knob1 | Nắp núm vặn | — | — | knob1
knob2 | Nắp núm vặn | — | — | knob2
knob3 | Nắp núm vặn | — | — | knob3
panel | Mặt trên | knob0, knob1, knob2, knob3, p0, p1, p2, p3, p4, p5 | — | panel
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
p2 | Ốc vít | — | — | p2
p3 | Ốc vít | — | — | p3
p4 | Ốc vít | — | — | p4
p5 | Ốc vít | — | — | p5
screen | Màn hình | panel | — | screen
speaker | Loa | panel | — | speaker
potboard | Bo núm chỉnh | panel, screen | — | potboard
keybed | Khung bàn phím | panel, k0, k1 | — | keybed
k0 | Ốc vít | panel | — | k0
k1 | Ốc vít | panel | — | k1
contacts | Bo phím | keybed | Dead key contacts | contacts
mainboard | Bo mạch chính | potboard, speaker, contacts, m0, m1 | Dead voice chip | mainboard
m0 | Ốc vít | potboard, speaker | — | m0
m1 | Ốc vít | potboard, speaker | — | m1
case | Vỏ hộp | tray, panel, screen, speaker, potboard, keybed, contacts, mainboard | — | case

## Màn 38 · Robot khối (cubebot)

- YPM v7 · 18 chi tiết
- Tháo: wheelL, wheelR, cap, p0, p1, p2, p3 → panel → led → speaker → board → battery, b0, b1 → bracket → motorL, motorR → shell
- Bụi: cap, panel · Bẩn bám: shell
- Lỗi: led, battery · Thao tác: led / rotate 2, battery / tape 2
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: battery / bulge, led / leds, motorR / relay
- Sơn: panel · Dán: panel
- Lắp: shell → motorL, motorR → bracket → battery, b0, b1 → board → speaker → led → panel → wheelL, wheelR, cap, p0, p1, p2, p3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
wheelL | Bánh xe trái | — | — | wheelL
wheelR | Bánh xe phải | — | — | wheelR
cap | Nắp nút trên | — | — | cap
panel | Mặt trước | p0, p1, p2, p3 | — | panel
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
p2 | Ốc vít | — | — | p2
p3 | Ốc vít | — | — | p3
led | Bảng đèn LED | panel | Chết điểm LED | led
speaker | Loa | panel, led | — | speaker
board | Bo mạch chính | led, speaker | — | board
battery | Bộ pin | board | Phồng pin | battery
bracket | Giá mô tơ | b0, b1, board | — | bracket
b0 | Ốc vít | board | — | b0
b1 | Ốc vít | board | — | b1
motorL | Mô tơ trái | bracket, wheelL | — | motorL
motorR | Mô tơ phải | bracket, wheelR | Kẹt động cơ bánh xe | motorR
shell | Vỏ khối vuông | cap, panel, led, speaker, board, battery, bracket, motorL, motorR, wheelL, wheelR | — | shell

## Màn 39 · Xe đạp tập (spinbike)

- YPM v7 · 27 chi tiết
- Tháo: wheelR, wheelL, knob, pinH, pinS, saddle, s0, s1, l0, l1, g0, g1, cb0, cb1, n1 → shroudR, shroudL, crankR, crankL, bars, post → guard, brake → pulley, n0 → flywheel → frame
- Bụi: shroudR, guard · Bẩn bám: pulley, bars
- Lỗi: flywheel, brake · Thao tác: flywheel / traces 0, brake / traces 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: flywheel / gunk, brake / gunk, knob / stuck
- Sơn: — · Dán: —
- Lắp: frame → flywheel → pulley, n0 → guard, brake → shroudR, shroudL, crankR, crankL, bars, post → wheelR, wheelL, knob, pinH, pinS, saddle, s0, s1, l0, l1, g0, g1, cb0, cb1, n1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
frame | Khung xe | shroudR, shroudL, guard, crankR, crankL, wheelR, wheelL, pulley, flywheel, brake, knob, bars, post, pinH, pinS | — | frame
shroudR | Ốp phải | s0, s1 | — | shroudR
shroudL | Ốp trái | l0, l1 | — | shroudL
guard | Chắn dây curoa | crankR, g0, g1 | — | guard
crankR | Bàn đạp phải | cb0 | Nứt thân bàn đạp | crankR
crankL | Bàn đạp trái | cb1 | — | crankL
wheelR | Bánh xe phải | — | — | wheelR
wheelL | Bánh xe trái | — | — | wheelL
pulley | Dây curoa | guard, crankR | Sờn dây curoa | pulley
flywheel | Bánh đà | shroudR, shroudL, pulley, brake, n0, n1 | Ồn bạc đạn bánh đà | flywheel
brake | Má phanh | shroudR, shroudL, knob | Mòn nỉ phanh | brake
knob | Núm chỉnh lực | — | Toét ren chỉnh lực | knob
pinH | Chốt ghi đông | — | — | pinH
bars | Ghi đông | pinH | — | bars
pinS | Chốt khóa yên | — | — | pinS
post | Cọc yên | saddle, pinS | — | post
saddle | Yên xe | — | — | saddle
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
l0 | Ốc vít | — | — | l0
l1 | Ốc vít | — | — | l1
g0 | Ốc vít | — | — | g0
g1 | Ốc vít | — | — | g1
cb0 | Bu lông | — | — | cb0
cb1 | Bu lông | — | — | cb1
n0 | Đai ốc | guard | — | n0
n1 | Đai ốc | — | — | n1

## Màn 40 · Tai nghe cyber (cyberhead)

- YPM v7 · 26 chi tiết
- Tháo: finL, finR, harness, pendant, plug, lensL, lensR, v0, v1, v2, v3, l0, l1, c0, c1 → lcd → visor → topboard, b0, b1 → battery → board → frame → cupL, cupR → headband
- Bụi: — · Bẩn bám: headband
- Lỗi: lcd, board · Thao tác: lcd / rotate 0, board / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: board / burn, topboard / joint, harness / tangle, lcd / glitch
- Sơn: visor · Dán: visor
- Lắp: headband → cupL, cupR → frame → board → battery → topboard, b0, b1 → visor → lcd → finL, finR, harness, pendant, plug, lensL, lensR, v0, v1, v2, v3, l0, l1, c0, c1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
finL | Vây trái | — | — | finL
finR | Vây phải | — | — | finR
harness | Ống bọc cáp | — | — | harness
pendant | Điều khiển trên dây | — | — | pendant
plug | Đầu cắm có nhãn | — | — | plug
lensL | Thấu kính trái | — | — | lensL
lensR | Thấu kính phải | — | — | lensR
lcd | Cụm màn hình | l0, l1 | Dead screen panel | lcd
visor | Mặt camera | lensL, lensR, lcd, v0, v1, v2, v3 | — | visor
topboard | Bo cảm biến | visor | — | topboard
battery | Bộ pin | visor, topboard | — | battery
board | Bo mạch chính | visor, battery, topboard, b0, b1 | Cháy mạch ổn áp | board
frame | Khay sau | board, battery, topboard, harness, pendant, c0, c1 | — | frame
cupL | Chụp tai trái | frame, harness, finL | — | cupL
cupR | Chụp tai phải | frame, harness, finR, plug | Cháy củ loa | cupR
headband | Quai đầu | cupL, cupR | — | headband
v0 | Ốc vít | — | — | v0
v1 | Ốc vít | — | — | v1
v2 | Ốc vít | — | — | v2
v3 | Ốc vít | — | — | v3
l0 | Ốc vít | — | — | l0
l1 | Ốc vít | — | — | l1
b0 | Ốc vít | visor | — | b0
b1 | Ốc vít | visor | — | b1
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1

## Màn 41 · Điện thoại (smartphone)

- YPM v7 · 15 chi tiết
- Tháo: display, back → cam, coil, speaker, taptic, s0, s1, s2, s3 → shield, batt, usb → board → frame
- Bụi: display, back · Bẩn bám: frame, shield
- Lỗi: board, usb · Thao tác: board / solder 0, usb / traces 0
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: board / corrode, usb / cut
- Sơn: frame · Dán: —
- Lắp: frame → board → shield, batt, usb → cam, coil, speaker, taptic, s0, s1, s2, s3 → display, back

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
frame | Khung nhôm | display, board, batt, speaker, taptic, usb | — | frame
display | Màn hình OLED | — | Nứt màn hình | display
board | Bo mạch chính | shield, cam | Bo mạch bị gỉ | board
cam | Cụm camera | back | — | cam
shield | Tấm chắn nhiễu | s0, s1, s2, s3 | — | shield
coil | Cuộn dây sạc | back | Cháy cuộn dây | coil
batt | Pin | coil | Phồng pin | batt
speaker | Loa | back | — | speaker
taptic | Mô tơ rung | back | Chết động cơ | taptic
usb | Cổng USB-C | speaker, taptic | Lỏng cổng | usb
back | Kính lưng | — | Vỡ lưng | back
s0 | Ốc vít | back | — | s0
s1 | Ốc vít | back | — | s1
s2 | Ốc vít | back | — | s2
s3 | Ốc vít | back | — | s3

## Màn 42 · Máy ghi băng cối (reelrecorder)

- YPM v7 · 24 chi tiết
- Tháo: reelL, reelR, cover, d0, d1, d2, d3, keys, knobs, knobs_brassknob, p0, p1 → h0, h1, panel → heads → deck → idler, a0, a1, speaker → motor, amp → case
- Bụi: reelL, reelR, keys · Bẩn bám: —
- Lỗi: — · Thao tác: —
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: amp / relay
- Sơn: — · Dán: case
- Lắp: case → motor, amp → idler, a0, a1, speaker → deck → heads → h0, h1, panel → reelL, reelR, cover, d0, d1, d2, d3, keys, knobs, knobs_brassknob, p0, p1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
case | Hộp gỗ | deck, panel, motor, idler, amp, speaker | — | case
reelL | Cuộn băng | — | — | reelL
reelR | Cuộn băng | — | — | reelR
cover | Nắp đầu từ | — | — | cover
heads | Cụm đầu từ | cover, h0, h1 | Worn tape head | heads
h0 | Ốc vít | cover | — | h0
h1 | Ốc vít | cover | — | h1
deck | Mặt máy | reelL, reelR, cover, heads, d0, d1, d2, d3 | — | deck
d0 | Ốc vít | — | — | d0
d1 | Ốc vít | — | — | d1
d2 | Ốc vít | — | — | d2
d3 | Ốc vít | — | — | d3
keys | Dãy nút bấm | — | — | keys
knobs | Núm đồng | — | — | —
knobs_brassknob | Núm đồng | — | — | —
panel | Bảng phím | keys, knobs, p0, p1 | — | panel
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
idler | Bánh đệm | deck | — | idler
motor | Mô tơ chính | deck, idler | Seized motor bearing | motor
amp | Bộ khuếch đại đèn | deck, a0, a1 | Dead valve | amp
a0 | Ốc vít | deck | — | a0
a1 | Ốc vít | deck | — | a1
speaker | Loa | deck | — | speaker

## Màn 43 · Kính VR hồng (pinkvr)

- YPM v7 · 21 chi tiết
- Tháo: batL, batR, foam, h0, h1 → ctrlL, ctrlR, strap, c0, c1, c2, c3 → cover → fan, battery, b0, b1 → board → display → lenses → housing
- Bụi: housing · Bẩn bám: —
- Lỗi: display · Thao tác: display / rotate 1
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: ctrlR / cut, display / glitch
- Sơn: — · Dán: —
- Lắp: housing → lenses → display → board → fan, battery, b0, b1 → cover → ctrlL, ctrlR, strap, c0, c1, c2, c3 → batL, batR, foam, h0, h1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
ctrlL | Tay cầm trái | batL | — | ctrlL
batL | Pin trái | — | — | batL
ctrlR | Tay cầm phải | batR | Kẹt cần analog | ctrlR
batR | Pin phải | — | — | batR
strap | Quai đeo đầu | h0, h1 | — | strap
cover | Nắp trước | c0, c1, c2, c3, strap | — | cover
board | Bo mạch chính | cover, b0, b1 | Cháy chip xử lý | board
fan | Quạt làm mát | cover | Kẹt quạt làm mát | fan
battery | Pin | cover | — | battery
display | Tấm màn hình | board, fan, battery | Hỏng tấm màn hình | display
lenses | Cặp thấu kính | display | — | lenses
foam | Đệm mặt | — | — | foam
housing | Vỏ kính | lenses, foam, strap, display, board | — | housing
c0 | Ốc vít | foam | — | c0
c1 | Ốc vít | foam | — | c1
c2 | Ốc vít | foam | — | c2
c3 | Ốc vít | foam | — | c3
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
b0 | Ốc vít | cover | — | b0
b1 | Ốc vít | cover | — | b1

## Màn 44 · Máy bắn bi (pinball)

- YPM v7 · 26 chi tiết
- Tháo: l0, l1, plunger, display, k0, k1 → lockbar, backbox → glass → ball, flipL, flipR, bump0, bump1, bump2, f0, f1, f2, f3 → playfield → coils, b0, b1, battery → board → body
- Bụi: flipR · Bẩn bám: playfield, battery, body
- Lỗi: coils, board · Thao tác: coils / solder 0, board / tape 0
- Dây theo cấu hình: 6 · color
- Biến thể hỏng UDM: board / burn, coils / tangle
- Sơn: body · Dán: —
- Lắp: body → board → coils, b0, b1, battery → playfield → ball, flipL, flipR, bump0, bump1, bump2, f0, f1, f2, f3 → glass → lockbar, backbox → l0, l1, plunger, display, k0, k1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
lockbar | Thanh khóa | l0, l1 | — | lockbar
l0 | Ốc vít | — | — | l0
l1 | Ốc vít | — | — | l1
glass | Kính bàn chơi | lockbar | — | glass
plunger | Cần bắn bi | — | — | plunger
display | Bảng điểm | — | Dead score digits | display
backbox | Hộp sau | display, k0, k1 | — | backbox
k0 | Ốc vít | — | — | k0
k1 | Ốc vít | — | — | k1
ball | Bi thép | glass | — | ball
flipL | Cần gạt trái | glass | — | flipL
flipR | Cần gạt phải | glass | — | flipR
bump0 | Nấm bật | glass | — | bump0
bump1 | Nấm bật | glass | — | bump1
bump2 | Nấm bật | glass | — | bump2
playfield | Bàn chơi | glass, ball, flipL, flipR, bump0, bump1, bump2, plunger, f0, f1, f2, f3 | — | playfield
f0 | Ốc vít | glass | — | f0
f1 | Ốc vít | glass | — | f1
f2 | Ốc vít | glass | — | f2
f3 | Ốc vít | glass | — | f3
coils | Cuộn cần gạt | playfield | Weak flipper coil | coils
board | Bo mạch chính | playfield, b0, b1 | Burnt game chip | board
b0 | Ốc vít | playfield | — | b0
b1 | Ốc vít | playfield | — | b1
battery | Hộp pin | playfield | — | battery
body | Thân tủ | backbox, playfield, coils, board, battery, lockbar, plunger | — | body

## Màn 45 · Động cơ máy cày (tractorengine)

- YPM v7 · 23 chi tiết
- Tháo: cleaner, v0, v1, v2, v3, dist, fan, filter, s0, s1, m0, m1, m2 → cover, manifold, belt, starter → head, dynamo, flywheel, m3 → block → skid
- Bụi: — · Bẩn bám: cover, manifold, skid
- Lỗi: dist · Thao tác: dist / traces 0
- Dây theo cấu hình: 3 · symbol
- Biến thể hỏng UDM: dynamo / joint, dist / bare, starter / relay
- Sơn: cover · Dán: —
- Lắp: skid → block → head, dynamo, flywheel, m3 → cover, manifold, belt, starter → cleaner, v0, v1, v2, v3, dist, fan, filter, s0, s1, m0, m1, m2

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
cleaner | Lọc gió | — | — | cleaner
v0 | Ốc vít | — | — | —
v1 | Ốc vít | — | — | —
v2 | Ốc vít | — | — | —
v3 | Ốc vít | — | — | —
cover | Nắp dàn cò | cleaner, v0, v1, v2, v3 | — | cover
dist | Bộ chia điện | — | Frayed plug leads | dist
manifold | Bộ hòa xăng gió | cleaner | — | manifold
head | Nắp xi-lanh | cover, dist, manifold | — | head
fan | Quạt làm mát | — | — | fan
belt | Dây curoa quạt | fan | — | belt
dynamo | Máy phát điện | belt | Dead dynamo winding | dynamo
filter | Lọc dầu | — | — | filter
s0 | Bu lông | — | — | s0
s1 | Bu lông | — | — | s1
starter | Mô tơ khởi động | s0, s1 | Burnt starter winding | starter
flywheel | Bánh đà | starter | — | flywheel
m0 | Bu lông | — | — | m0
m1 | Bu lông | — | — | m1
m2 | Bu lông | — | — | m2
m3 | Bu lông | starter | — | m3
block | Thân động cơ | head, manifold, fan, belt, dynamo, filter, starter, flywheel, dist, m0, m1, m2, m3 | — | block
skid | Đế gỗ | block | — | skid

## Màn 46 · Bàn là hơi nước (steamiron)

- YPM v7 · 20 chi tiết
- Tháo: buttons, dial, c0, c1 → heelcover, h0 → h1 → handle → pump → tank → b0, b1 → body → heatshield → s0, s1, t0 → steamcover, thermostat → soleplate
- Bụi: — · Bẩn bám: soleplate, body
- Lỗi: thermostat · Thao tác: thermostat / traces 2
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: thermostat / gunk, cord / tangle
- Sơn: body · Dán: body
- Lắp: soleplate → steamcover, thermostat → s0, s1, t0 → heatshield → body → b0, b1 → tank → pump → handle → h1 → heelcover, h0 → buttons, dial, c0, c1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
soleplate | Mặt đế bàn ủi | heatshield, steamcover, thermostat | Đứt mâm nhiệt | soleplate
steamcover | Nắp buồng hơi | heatshield, s0, s1 | Tắc buồng hơi | steamcover
thermostat | Bộ chỉnh nhiệt | heatshield, t0 | Dính tiếp điểm điều nhiệt | thermostat
heatshield | Tấm chắn nhiệt | body | — | heatshield
body | Vỏ thân máy | tank, dial, handle, b0, b1, heelcover | — | body
tank | Bình nước | handle, pump | Nứt bình nước | tank, fillcap, anticalc
handle | Tay cầm | buttons, heelcover, h0, h1 | — | handle
buttons | Nút phun hơi | — | — | buttons
pump | Bơm phun sương | handle | Mòn phớt bơm | pump
dial | Núm chỉnh nhiệt | — | — | dial
heelcover | Nắp gót | c0, c1 | — | heelcover, cord
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
h0 | Ốc vít | buttons | — | h0
h1 | Ốc vít | heelcover | — | h1
b0 | Ốc vít | tank | — | b0
b1 | Ốc vít | tank | — | b1
s0 | Ốc vít | heatshield | — | s0
s1 | Ốc vít | heatshield | — | s1
t0 | Ốc vít | heatshield | — | t0

## Màn 47 · Robot khủng long (dinorobot)

- YPM v7 · 24 chi tiết
- Tháo: tail, jaw, legL, legR, s0, s1, s2, s3, s4, s5, h0 → side, hatch → eyes, speaker, soundboard, g0, g1, cell0, cell1 → jawmotor, gearbox, body_batterybox → body
- Bụi: side · Bẩn bám: speaker, soundboard, body
- Lỗi: eyes, jawmotor, gearbox · Thao tác: eyes / rotate 0, jawmotor / traces 0, gearbox / traces 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: gearbox / gunk, eyes / leds, jawmotor / relay
- Sơn: side · Dán: side
- Lắp: body → jawmotor, gearbox, body_batterybox → eyes, speaker, soundboard, g0, g1, cell0, cell1 → side, hatch → tail, jaw, legL, legR, s0, s1, s2, s3, s4, s5, h0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
tail | Đốt đuôi | — | — | tail
jaw | Hàm | — | — | jaw
legL | Chân trái | — | — | legL
legR | Chân phải | — | — | legR
side | Nửa thân trái | legL, tail, jaw, s0, s1, s2, s3, s4, s5 | — | side
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
s4 | Ốc vít | — | — | s4
s5 | Ốc vít | — | — | s5
eyes | Bo đèn mắt | side | Dead LED eye | eyes
jawmotor | Mô tơ hàm | side, jaw, eyes | Stuck jaw motor | jawmotor
speaker | Loa | side | — | speaker
soundboard | Bo âm thanh | side | Crackling sound chip | soundboard
gearbox | Hộp số chân | side, legR, g0, g1 | Stripped leg gear | gearbox
g0 | Ốc vít | side | — | g0
g1 | Ốc vít | side | — | g1
hatch | Nắp pin | h0 | — | hatch
h0 | Ốc vít | — | — | h0
cell0 | Pin trung | hatch | — | cell0
cell1 | Pin trung | hatch | — | cell1
body | Nửa thân phải | side, eyes, jawmotor, speaker, soundboard, gearbox, hatch, cell0, cell1, legR, jaw, tail, body_batterybox | — | —
body_batterybox | Hộp pin | cell0, cell1, side, soundboard | — | —

## Màn 48 · Bàn DJ (djcontroller)

- YPM v7 · 26 chi tiết
- Tháo: jogL, jogR, fader0, fader1, xfader, m0, m1, m2, m3, p0, p1, p2, p3, p4, p5 → mixer → panel, faderboard → padsL, padsR, encL, encR, a0, a1 → audio → case
- Bụi: panel · Bẩn bám: padsL, encL, case
- Lỗi: encR, audio · Thao tác: encR / solder 0, audio / solder 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: encR / gunk, faderboard / cut, audio / swap
- Sơn: panel · Dán: panel
- Lắp: case → audio → padsL, padsR, encL, encR, a0, a1 → panel, faderboard → mixer → jogL, jogR, fader0, fader1, xfader, m0, m1, m2, m3, p0, p1, p2, p3, p4, p5

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
jogL | Mâm xoay A | — | — | jogL
jogR | Mâm xoay B | — | — | jogR
fader0 | Nắp cần gạt | — | — | fader0
fader1 | Nắp cần gạt | — | — | fader1
xfader | Nắp cần gạt trộn | — | — | xfader
mixer | Mặt bàn trộn | fader0, fader1, xfader, m0, m1, m2, m3 | — | mixer
m0 | Ốc vít | — | — | m0
m1 | Ốc vít | — | — | m1
m2 | Ốc vít | — | — | m2
m3 | Ốc vít | — | — | m3
panel | Mặt trên | jogL, jogR, mixer, p0, p1, p2, p3, p4, p5 | — | panel
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
p2 | Ốc vít | — | — | p2
p3 | Ốc vít | — | — | p3
p4 | Ốc vít | — | — | p4
p5 | Ốc vít | — | — | p5
padsL | Bo nút A | panel | — | padsL
padsR | Bo nút B | panel | — | padsR
encL | Cảm biến mâm A | panel, jogL | — | encL
encR | Cảm biến mâm B | panel, jogR | — | encR
faderboard | Bo cần gạt | mixer | Scratchy fader | faderboard
audio | Bo âm thanh | faderboard, mixer, a0, a1 | Crackling audio out | audio
a0 | Ốc vít | faderboard, panel | — | a0
a1 | Ốc vít | faderboard, panel | — | a1
case | Vỏ hộp | panel, padsL, padsR, encL, encR, faderboard, audio, mixer | — | case

## Màn 49 · Tai nghe mèo (kittyheadset)

- YPM v7 · 20 chi tiết
- Tháo: earL, earR, mic, cushL, cushR → cL0, cL1, cR0, cR1, y0, y1 → coverL, coverR → cupR, cable → cupR_speakerdrive, board → drvL → cupL → band
- Bụi: cushL · Bẩn bám: cupL
- Lỗi: earL, cable · Thao tác: earL / rotate 2, cable / traces 2
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: cable / tangle, earL / leds
- Sơn: — · Dán: coverL
- Lắp: band → cupL → drvL → cupR_speakerdrive, board → cupR, cable → coverL, coverR → cL0, cL1, cR0, cR1, y0, y1 → earL, earR, mic, cushL, cushR

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
earL | Tai mèo trái | — | Đèn tai mèo không sáng | earL
earR | Tai mèo phải | — | — | earR
mic | Micro cần | — | Lỏng chân cắm mic | mic
coverL | Nắp tai trái | cL0, cL1 | — | coverL
drvL | Củ loa | coverL, board | Cháy củ loa | drvL
cushL | Đệm tai | — | — | cushL
cupL | Chụp tai trái | cushL, coverL, drvL, y0, board, cable, mic | — | cupL
coverR | Nắp tai phải | cR0, cR1 | — | coverR
cushR | Đệm tai | — | — | cushR
cupR | Chụp tai phải | cushR, coverR, y1 | — | —
cupR_speakerdrive | Củ loa | cupR | — | —
board | Bo âm thanh | coverL, cable | — | board
cable | Dây tai nghe | coverL, mic | Sờn lõi dây cáp | cable
band | Vòng đội đầu | earL, earR, cupL, cupR | — | band
cL0 | Ốc vít | cushL | — | cL0
cL1 | Ốc vít | cushL | — | cL1
cR0 | Ốc vít | cushR | — | cR0
cR1 | Ốc vít | cushR | — | cR1
y0 | Ốc vít | cushL | — | y0
y1 | Ốc vít | cushR | — | y1

## Màn 50 · Robot tivi (tvbot)

- YPM v7 · 30 chi tiết
- Tháo: b0, b1, b2, b3, thruster, h0, h1, c0, c1, k0, k1, fin, a0, a1, pod, pod2, antenna → back, hood, controls, handle, arm, arm2 → glass, fan, harness, cell → crt, board → body
- Bụi: board · Bẩn bám: body, back, glass
- Lỗi: crt, cell · Thao tác: cell / tape 3, crt / solder 3
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: crt / glitch, cell / leak, board / joint, harness / fray, fan / relay
- Sơn: body · Dán: body
- Lắp: body → crt, board → glass, fan, harness, cell → back, hood, controls, handle, arm, arm2 → b0, b1, b2, b3, thruster, h0, h1, c0, c1, k0, k1, fin, a0, a1, pod, pod2, antenna

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Vỏ đầu | back, thruster, hood, glass, crt, controls, handle, fin, antenna, arm, arm2, fan, harness, cell, board, pod, pod2 | — | body
back | Nắp lưng | thruster, b0, b1, b2, b3 | — | back
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
b2 | Ốc vít | — | — | b0
b3 | Ốc vít | — | — | b0
thruster | Ống phản lực | — | — | thruster
hood | Mái che màn hình | h0, h1 | — | hood
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
glass | Kính màn hình | hood | — | glass
crt | Đèn hình | glass | Yếu đèn hình | crt
controls | Dải điều khiển | c0, c1 | — | controls
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
handle | Quai xách | k0, k1 | — | handle
k0 | Bu lông | — | — | k0
k1 | Bu lông | — | — | k1
fin | Vây trên | — | — | fin
arm | Tay gắp | a0 | — | arm
arm2 | Tay tua vít | a1 | — | arm2
a0 | Bu lông | — | — | a0
a1 | Bu lông | — | — | a1
fan | Trống tua-bin | arm | — | fan
harness | Bó dây điện | arm2 | — | harness
cell | Pin nguồn | back | Dead power cell | cell
board | Bo điều khiển | back, cell | — | board
pod | Ống phản lực trái | — | — | pod
pod2 | Ống phản lực phải | — | — | pod2
antenna | Ăng-ten tai thỏ | — | — | antenna

## Màn 51 · Nồi cơm điện (ricecooker)

- YPM v7 · 17 chi tiết
- Tháo: s0, s1, s2, s3, paddle, vent → bplate, lid → board, panel, inlid → pot → h0, h1, h2 → heater → body
- Bụi: bplate · Bẩn bám: lid, inlid
- Lỗi: pot, heater · Thao tác: pot / traces 0, heater / tape 0
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: pot / scratch, heater / burn
- Sơn: body · Dán: —
- Lắp: body → heater → h0, h1, h2 → pot → board, panel, inlid → bplate, lid → s0, s1, s2, s3, paddle, vent

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Thân ngoài | bplate, board, panel, heater, pot, paddle, lid | — | —
bplate | Tấm đáy | s0, s1, s2, s3 | — | bplate
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
board | Bo nguồn | bplate | Đứt cầu chì | board
panel | Bảng điều khiển | lid | Chết màn hình | panel
paddle | Muôi xới cơm | — | — | paddle
vent | Nắp thoát hơi | — | — | vent
lid | Nắp nồi | vent | — | lid, —
inlid | Nắp trong | lid | — | inlid
pot | Lòng nồi | inlid | — | pot
h0 | Ốc vít | pot | — | h0
h1 | Ốc vít | pot | — | h1
h2 | Ốc vít | pot | — | h2
heater | Mâm nhiệt | h0, h1, h2, pot | — | heater

## Màn 52 · Máy quay chống rung (pocketgimbal)

- YPM v7 · 15 chi tiết
- Tháo: screen, head, k0, k1, k2, k3 → back, arm → pan, battery, usb → b0, b1 → board → body
- Bụi: back · Bẩn bám: body, arm
- Lỗi: board · Thao tác: board / rotate 0
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: board / burn, battery / bare, arm / relay
- Sơn: — · Dán: —
- Lắp: body → board → b0, b1 → pan, battery, usb → back, arm → screen, head, k0, k1, k2, k3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Vỏ thân máy | back, screen, battery, board, usb, pan | — | body
back | Nắp tay cầm | k0, k1, k2, k3 | — | back
screen | Màn hình cảm ứng | — | — | screen
head | Đầu camera | — | Xước kính ống kính | head
arm | Tay chống rung | head | Rung động cơ gimbal | arm
pan | Đế xoay | arm | — | pan
battery | Pin | back | Phồng pin | battery
board | Bo mạch chính | back, battery, usb, b0, b1 | Cháy chip nguồn | board
usb | Bo cổng USB-C | back | — | usb
k0 | Ốc vít | — | — | k0
k1 | Ốc vít | — | — | k1
k2 | Ốc vít | — | — | k2
k3 | Ốc vít | — | — | k3
b0 | Ốc vít | back, battery | — | b0
b1 | Ốc vít | back, battery | — | b1

## Màn 53 · Biển đèn chữ (marqueesign)

- YPM v7 · 22 chi tiết
- Tháo: pf0, pf1, star, bs0, bs1, bs2, bs3, fs0, fs1, ws0, ws1, stand → pframe, back, box → panel, flasher → board → railL, railR, crestrail → frame
- Bụi: — · Bẩn bám: frame, railR
- Lỗi: railL · Thao tác: railL / rotate 2
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: box / swap, railL / leds
- Sơn: — · Dán: frame
- Lắp: frame → railL, railR, crestrail → board → panel, flasher → pframe, back, box → pf0, pf1, star, bs0, bs1, bs2, bs3, fs0, fs1, ws0, ws1, stand

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
frame | Khung biển | panel, railL, railR, crestrail, star, board, flasher, box | — | frame
pframe | Khung bảng | pf0, pf1 | — | pframe
pf0 | Ốc vít | — | — | pf0
pf1 | Ốc vít | — | — | pf1
panel | Bảng chữ | pframe | — | panel
railL | Cụm đèn trái | board | Dead bulb sockets | railL
railR | Cụm đèn phải | board | — | railR
crestrail | Cụm đèn đỉnh | board | — | crestrail
star | Ngôi sao vàng | — | — | star
back | Nắp lưng | bs0, bs1, bs2, bs3 | — | back
bs0 | Ốc vít | — | — | bs0
bs1 | Ốc vít | — | — | bs1
bs2 | Ốc vít | — | — | bs2
bs3 | Ốc vít | — | — | bs3
flasher | Bộ nháy đèn | back, fs0, fs1 | Stuck flasher relay | flasher
fs0 | Ốc vít | — | — | fs0
fs1 | Ốc vít | — | — | fs1
board | Bo dây điện | back, flasher, ws0, ws1 | Burnt wiring trace | board
ws0 | Ốc vít | — | — | ws0
ws1 | Ốc vít | — | — | ws1
box | Hộp nối dây | stand | Frayed power lead | box
stand | Chân đế | — | — | stand

## Màn 54 · Bàn phím cơ (keyboard)

- YPM v7 · 18 chi tiết
- Tháo: frame_knob, capsFn, capsAlpha, capsMod, space, s0, s1, s2, s3, s4, s5 → frame, capsMod_bottomkeysri → plate → pcb → foam, usb → case
- Bụi: pcb · Bẩn bám: case, foam
- Lỗi: usb · Thao tác: usb / solder 2
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: usb / fray, pcb / cut
- Sơn: — · Dán: case
- Lắp: case → foam, usb → pcb → plate → frame, capsMod_bottomkeysri → frame_knob, capsFn, capsAlpha, capsMod, space, s0, s1, s2, s3, s4, s5

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
case | Vỏ dưới | pcb, foam, usb, frame | — | case
foam | Mút lót vỏ | pcb | — | foam
usb | Bo cổng USB-C | pcb | Lỏng cổng USB-C | usb
pcb | Bo mạch chính | plate | Gỉ tiếp điểm | pcb
frame | Khung trên | s0, s1, s2, s3, s4, s5, capsFn, capsAlpha, capsMod, space, frame_knob | — | —
frame_knob | Núm xoay | — | — | —
plate | Tấm giữ nút | frame | Phím bị dội | plate
capsFn | Nút chức năng | — | — | capsFn
capsAlpha | Bộ phím chính | — | — | capsAlpha
capsMod | Hàng phím dưới trái | — | — | —
capsMod_bottomkeysri | Hàng phím dưới phải | capsMod | Phím bị dội | —
space | Phím cách | — | — | space
s0 | Bu lông | — | — | s0
s1 | Bu lông | — | — | s1
s2 | Bu lông | — | — | s2
s3 | Bu lông | — | — | s3
s4 | Bu lông | — | — | s4
s5 | Bu lông | — | — | s5

## Màn 55 · Loa pixel (pixelspeaker)

- YPM v7 · 28 chi tiết
- Tháo: bezel, keycaps, ports, h0, h1, h2, h3, b0, b1 → head, grid, deck, bottom → driver, radiator, battery, charge, l0, l1, k0, k1 → led, mainboard, keys → f0, f1 → frame → base
- Bụi: bezel · Bẩn bám: grid, frame, bottom
- Lỗi: led, mainboard · Thao tác: led / rotate 0, mainboard / solder 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: mainboard / pop, battery / bare, led / glitch
- Sơn: base · Dán: —
- Lắp: base → frame → f0, f1 → led, mainboard, keys → driver, radiator, battery, charge, l0, l1, k0, k1 → head, grid, deck, bottom → bezel, keycaps, ports, h0, h1, h2, h3, b0, b1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
base | Đế máy | head, keycaps, deck, keys, ports, bottom, charge, frame | — | base
head | Vỏ đầu loa | h0, h1, h2, h3 | — | head
bezel | Viền trước | — | Nứt kính đèn | bezel
grid | Lưới điểm ảnh | bezel | — | grid
led | Bo đèn điểm ảnh | grid, l0, l1 | Chết hàng điểm ảnh | led
driver | Củ loa | head | Cháy cuộn loa | driver
radiator | Màng cộng hưởng | head | — | radiator
battery | Pin | head | Phồng pin | battery
mainboard | Bo mạch chính | head, radiator | Hỏng chip Bluetooth | mainboard
frame | Khung đầu loa | led, driver, battery, mainboard, f0, f1 | — | frame
keycaps | Nút bấm | — | Nứt nút phím | keycaps
deck | Khay phím | keycaps | — | deck
keys | Bo phím | deck, k0, k1 | Mòn công tắc phím | keys
ports | Tấm cổng kết nối | — | — | ports
bottom | Tấm đáy | b0, b1 | — | bottom
charge | Bo sạc | bottom, ports | Lỏng cổng USB-C | charge
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
h2 | Ốc vít | — | — | h2
h3 | Ốc vít | — | — | h3
l0 | Ốc vít | grid | — | l0
l1 | Ốc vít | grid | — | l1
k0 | Ốc vít | deck | — | k0
k1 | Ốc vít | deck | — | k1
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
f0 | Ốc vít | battery, mainboard | — | f0
f1 | Ốc vít | battery, mainboard | — | f1

## Màn 56 · Đồng hồ sắc màu (doodlewatch)

- YPM v7 · 16 chi tiết
- Tháo: back, strapA, strapB, s0, s1, s2, s3 → bezel, cell, buzzer → board → backlight, pushL, pushR → lcd → case
- Bụi: strapA · Bẩn bám: case, bezel
- Lỗi: lcd, pushR · Thao tác: lcd / rotate 0, pushR / traces 0
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: lcd / glitch, pushR / cut
- Sơn: — · Dán: bezel
- Lắp: case → lcd → backlight, pushL, pushR → board → bezel, cell, buzzer → back, strapA, strapB, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
case | Thân đồng hồ | bezel, lcd, pushL, pushR, strapA, strapB, back | — | case
bezel | Viền trước | s0, s1, s2, s3 | — | bezel
lcd | Màn hình LCD | backlight | Mờ nét màn hình | lcd
backlight | Tấm đèn nền | board | Hỏng đèn nền | backlight
board | Bo đồng hồ | cell, buzzer | Nứt mối hàn | board
cell | Pin cúc áo | back | Pin bị chảy nước | cell
buzzer | Còi báo | back | Câm còi báo | buzzer
back | Tấm lưng | — | — | back
pushL | Cụm nút trái | board | — | pushL
pushR | Cụm nút phải | board | Mòn tiếp điểm nút | pushR
strapA | Dây đeo có khóa | — | — | strapA
strapB | Dây đeo có lỗ | — | — | strapB
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3

## Màn 57 · Máy đo điện từ (emfmeter)

- YPM v7 · 22 chi tiết
- Tháo: antenna, bumperB, knob, lens, g0 → bumperT, bumperT_topbumper, f2, f3, door → f0, f1, battery → front → meter, leds, b0, b1, speaker → board → coil → back
- Bụi: antenna · Bẩn bám: knob, front
- Lỗi: coil · Thao tác: coil / solder 1
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: coil / tangle, board / tuner
- Sơn: front · Dán: —
- Lắp: back → coil → board → meter, leds, b0, b1, speaker → front → f0, f1, battery → bumperT, bumperT_topbumper, f2, f3, door → antenna, bumperB, knob, lens, g0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
back | Vỏ sau | front, board, speaker, coil, battery, door, meter, leds | — | back
antenna | Ăng-ten kéo dài | — | — | antenna
bumperT | Đệm trên | antenna | — | —
bumperT_topbumper | Đệm trên | antenna | — | —
bumperB | Đệm dưới | — | — | bumperB
knob | Núm chỉnh độ nhạy | — | — | knob
lens | Kính đồng hồ | — | — | lens
f0 | Ốc vít | bumperT | — | f0
f1 | Ốc vít | bumperT | — | f1
f2 | Ốc vít | bumperB | — | f2
f3 | Ốc vít | bumperB | — | f3
front | Vỏ trước | knob, lens, bumperT, bumperB, antenna, f0, f1, f2, f3 | — | front
meter | Bộ kim đo | front | Kẹt kim chỉ | meter
leds | Dải đèn LED | front | — | leds
board | Bo mạch chính | meter, leds, speaker, front, b0, b1 | Burnt sensor amp | board, —, —
b0 | Ốc vít | front | — | b0
b1 | Ốc vít | front | — | b1
speaker | Loa | front | — | speaker
coil | Cuộn cảm biến | board | Snapped coil wire | —
door | Nắp pin | g0 | — | door
g0 | Ốc vít | — | — | g0
battery | Pin 9V | door | — | battery

## Màn 58 · Vợt muỗi điện (bugzapper)

- YPM v7 · 19 chi tiết
- Tháo: endcap, s0, s1, s2, s3, s4, t0, n0 → headback, neck, grip → meshB, t1 → meshM, handleback → meshF, batt → board → front
- Bụi: meshM · Bẩn bám: front, meshF
- Lỗi: board, batt · Thao tác: board / solder 0, batt / tape 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: board / burn, batt / bare
- Sơn: headback · Dán: headback
- Lắp: front → board → meshF, batt → meshM, handleback → meshB, t1 → headback, neck, grip → endcap, s0, s1, s2, s3, s4, t0, n0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Khung trước | meshF, board, batt, endcap, neck, handleback | — | front
headback | Khung sau | s0, s1, s2, s3, s4 | — | headback
meshB | Lưới sau | headback | Rách lưới bảo vệ | meshB
meshM | Lưới điện giữa | meshB | Đứt dây lưới | meshM
meshF | Lưới trước | meshM | — | meshF
handleback | Nắp tay cầm | t0, t1, grip, neck | Rách bọc tay cầm | handleback
neck | Nắp cổ vợt | n0 | — | neck
board | Bo cao áp | batt, handleback | Cháy sò dao động | board
batt | Pin 18650 | handleback | Chai pin | batt
grip | Bọc tay cầm | endcap | Rách bọc tay cầm | grip
endcap | Nắp đuôi | — | Rách bọc tay cầm | endcap
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
s4 | Ốc vít | — | — | s4
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | grip | — | t1
n0 | Ốc vít | — | — | n0

## Màn 59 · Lò vi sóng (microwave)

- YPM v7 · 19 chi tiết
- Tháo: door, s0, s1, s2, s3, s4, s5 → cover, plate → panel, ring, capacitor, fan, m0, m1 → magnetron, transformer, board → base
- Bụi: cover, door · Bẩn bám: base, plate
- Lỗi: panel, magnetron, transformer · Thao tác: panel / traces 0, magnetron / traces 0, transformer / tape 0
- Dây theo cấu hình: 6 · color
- Biến thể hỏng UDM: transformer / burn, magnetron / relay, panel / stuck
- Sơn: — · Dán: —
- Lắp: base → magnetron, transformer, board → panel, ring, capacitor, fan, m0, m1 → cover, plate → door, s0, s1, s2, s3, s4, s5

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
base | Khoang nấu | plate, ring, magnetron, transformer, capacitor, fan, board, door | — | base
cover | Vỏ ngoài | s0, s1, s2, s3, s4, s5 | — | cover
door | Cửa lò | — | — | door
panel | Bảng điều khiển | cover | Liệt bàn phím | panel
plate | Đĩa xoay kính | door | — | plate
ring | Vòng con lăn | plate | — | ring
magnetron | Bộ phát vi sóng | cover, m0, m1 | Chết magnetron | magnetron, —
transformer | Biến áp cao thế | cover, fan | Chập cuộn dây | transformer
capacitor | Tụ cao áp | cover | Phồng tụ | capacitor
fan | Quạt làm mát | cover | Kẹt quạt | fan
board | Bo điều khiển | panel | — | board
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
s4 | Ốc vít | — | — | s4
s5 | Ốc vít | — | — | s5
m0 | Đai ốc | cover | — | s0
m1 | Đai ốc | cover | — | s0

## Màn 60 · Máy bay quả trứng (eggjet)

- YPM v7 · 30 chi tiết
- Tháo: us0, us1, us2, us3, canopy, fs0, fs1, nose, ws0, ws1, is0, is1, ns0, ns1, gs0 → pilot, fins, fins_tailfin, battery, wingL, wingR, nozzles, doors → upper, intakeL, intakeR, gear → motor, board → lower
- Bụi: upper · Bẩn bám: —
- Lỗi: motor, board · Thao tác: motor / rotate 0, board / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: gear / joint, motor / bare, board / leds
- Sơn: — · Dán: upper
- Lắp: lower → motor, board → upper, intakeL, intakeR, gear → pilot, fins, fins_tailfin, battery, wingL, wingR, nozzles, doors → us0, us1, us2, us3, canopy, fs0, fs1, nose, ws0, ws1, is0, is1, ns0, ns1, gs0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
upper | Vỏ trên | canopy, pilot, fins, us0, us1, us2, us3 | — | upper
us0 | Ốc vít | — | — | us0
us1 | Ốc vít | — | — | us1
us2 | Ốc vít | — | — | us2
us3 | Ốc vít | — | — | us3
canopy | Kính vòm | — | — | canopy
pilot | Phi công | canopy | — | pilot
fins | Cánh đuôi | fs0 | — | —
fins_tailfin | Cánh đuôi | fs1 | — | —
fs0 | Ốc vít | — | — | fs0
fs1 | Ốc vít | — | — | fs1
nose | Chóp mũi | — | — | nose
battery | Bộ pin | nose | — | battery
wingL | Cánh trái | ws0 | — | wingL
ws0 | Ốc vít | — | — | ws0
wingR | Cánh phải | ws1 | — | wingR
ws1 | Ốc vít | — | — | ws1
intakeL | Cửa hút gió trái | wingL, is0 | — | intakeL
is0 | Ốc vít | — | — | is0
intakeR | Cửa hút gió phải | wingR, is1 | — | intakeR
is1 | Ốc vít | — | — | is1
nozzles | Ống phụt | ns0, ns1 | — | nozzles
ns0 | Ốc vít | — | — | ns0
ns1 | Ốc vít | — | — | ns1
doors | Cửa càng đáp | gs0 | — | —, —
gs0 | Ốc vít | — | — | gs0
gear | Càng hạ cánh | doors | Jammed retract servo | gear
motor | Mô tơ quạt | upper | Cháy cuộn dây mô-tơ | motor
board | Bo đèn | upper | Blown flasher chip | board
lower | Vỏ bụng | upper, wingL, wingR, intakeL, intakeR, nozzles, nose, battery, motor, board, doors, gear | — | lower

## Màn 61 · Chuông cửa camera (doorbell)

- YPM v7 · 16 chi tiết
- Tháo: faceplate, s0, s1, s2, s3 → ring, bracket → button, t0, t1 → back → batt → board → pir, camera → front
- Bụi: board · Bẩn bám: front, back
- Lỗi: — · Thao tác: —
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: board / swap
- Sơn: — · Dán: back
- Lắp: front → pir, camera → board → batt → back → button, t0, t1 → ring, bracket → faceplate, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | board, camera, pir, button, ring | — | front
faceplate | Mặt trước | — | Xước kính | faceplate
ring | Vòng đèn | faceplate | — | ring
button | Nút chuông | ring | — | button
pir | Cảm biến chuyển động | board | — | pir
camera | Cụm camera | board | — | camera
board | Bo mạch chính | batt | Gỉ tiếp điểm | board, speaker
batt | Bộ pin | back | Chai pin | batt
back | Vỏ sau | t0, t1 | — | back
bracket | Giá treo | s0, s1, s2, s3 | — | bracket
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
t0 | Ốc vít | bracket | — | t0
t1 | Ốc vít | bracket | — | t1

## Màn 62 · Máy cassette hồng (pinkcassette)

- YPM v7 · 15 chi tiết
- Tháo: knob, grille, door, s0, s1, s2, s3 → front, cassette → deck, screen, b0, b1 → battery → back
- Bụi: deck · Bẩn bám: front, back
- Lỗi: battery · Thao tác: battery / tape 1
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: cassette / tangle, board / tuner
- Sơn: — · Dán: front
- Lắp: back → battery → deck, screen, b0, b1 → front, cassette → knob, grille, door, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
knob | Núm âm lượng | — | — | knob
grille | Lưới loa | — | — | grille
door | Nắp khay băng | — | — | door
front | Vỏ trước | s0, s1, s2, s3, knob, grille, door | — | front
cassette | Băng cassette | door | — | cassette
deck | Bộ chạy băng | front, cassette | — | deck
battery | Bộ pin | deck, front, screen, b0, b1, grille | Nứt mối hàn | battery, board, speaker
screen | Cụm màn hình | front | Màn hình mờ | screen
back | Vỏ sau | battery, deck | — | back
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
b0 | Ốc vít | front | — | b0
b1 | Ốc vít | front | — | b1

## Màn 63 · Robot hai chân (walkingmech)

- YPM v7 · 24 chi tiết
- Tháo: canopy, cannonL, cannonR, actL, actR, l0, l1, p0, p1, p2, p3, k0, k1 → pilot, armL, armR, legL, legR, plate, pack → board, battery → gearbox → frame
- Bụi: legL · Bẩn bám: armR, legR, frame
- Lỗi: board, gearbox · Thao tác: board / tape 0, gearbox / traces 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: board / burn, gearbox / relay
- Sơn: plate · Dán: —
- Lắp: frame → gearbox → board, battery → pilot, armL, armR, legL, legR, plate, pack → canopy, cannonL, cannonR, actL, actR, l0, l1, p0, p1, p2, p3, k0, k1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
canopy | Kính buồng lái | — | — | canopy
pilot | Phi công | canopy | — | pilot
cannonL | Pháo trái | — | — | cannonL
cannonR | Pháo phải | — | — | cannonR
armL | Tay trái | cannonL | — | armL
armR | Tay phải | cannonR | — | armR
actL | Xi-lanh trái | — | — | actL
actR | Xi-lanh phải | — | Leaky leg actuator | actR
legL | Chân trái | actL, l0 | — | legL
legR | Chân phải | actR, l1 | — | legR
l0 | Ốc vít | — | — | l0
l1 | Ốc vít | — | — | l1
plate | Giáp ngực | canopy, p0, p1, p2, p3 | — | plate
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
p2 | Ốc vít | — | — | p2
p3 | Ốc vít | — | — | p2
board | Bo điều khiển | plate | Burnt walk-control chip | board
gearbox | Hộp số chân | board | Stripped walking gears | gearbox
pack | Ba lô robot | k0, k1 | — | pack
k0 | Ốc vít | — | — | k0
k1 | Ốc vít | — | — | k1
battery | Bộ pin | pack | Phồng pin | battery
frame | Khung thân | plate, board, gearbox, pilot, armL, armR, legL, legR, battery, pack | — | frame

## Màn 64 · Máy cạo râu (shaver)

- YPM v7 · 13 chi tiết
- Tháo: s0, s1, s2, s3, frame → back, cutter0, cutter1, cutter2 → holder, batt → board → front
- Bụi: frame · Bẩn bám: front, back, holder
- Lỗi: board · Thao tác: board / solder 1
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: motor / burn, board / cut, batt / bare
- Sơn: — · Dán: back
- Lắp: front → board → holder, batt → back, cutter0, cutter1, cutter2 → s0, s1, s2, s3, frame

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | board, holder | — | front
back | Vỏ sau | s0, s1, s2, s3 | — | back
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
frame | Khung đầu loa | — | Nứt vỏ | frame
cutter0 | Dao xoay | frame | Lưỡi bị cùn | cutter0
cutter1 | Dao xoay | frame | Lưỡi bị cùn | cutter1
cutter2 | Dao xoay | frame | Lưỡi bị cùn | cutter2
holder | Giá đầu cạo | cutter0, cutter1, cutter2 | Mòn bánh răng | holder
batt | Pin sạc Li-ion | back | Chai pin | —
board | Bo điều khiển | back, batt | Bo mạch vào nước | board, motor, —

## Màn 65 · Máy game cầm tay (arcadehandheld)

- YPM v7 · 23 chi tiết
- Tháo: t0, t1, t2, t3, d0, h0, h1, b0, b1, b2, b3 → batdoor, headback → battery, lcd → bezel → hinge → topcase → membrane, m0, m1 → board → bottom
- Bụi: lcd · Bẩn bám: bottom
- Lỗi: board · Thao tác: board / traces 0
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: board / joint, hinge / tangle, lcd / glitch
- Sơn: — · Dán: —
- Lắp: bottom → board → membrane, m0, m1 → topcase → hinge → bezel → battery, lcd → batdoor, headback → t0, t1, t2, t3, d0, h0, h1, b0, b1, b2, b3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
bottom | Vỏ dưới | topcase, board, batdoor, battery | — | bottom
batdoor | Nắp pin | d0 | — | batdoor
battery | Bộ pin | batdoor | Phồng pin | battery
topcase | Vỏ trên | hinge, t0, t1, t2, t3 | — | topcase
membrane | Cụm nút bấm | topcase | Rách màng phím | membrane
board | Bo mạch chính | membrane, m0, m1, topcase | Nứt mối hàn | board
hinge | Khối bản lề | bezel, h0, h1 | Lỏng bản lề | hinge
bezel | Viền màn hình | lcd | — | bezel
lcd | Màn hình chính | headback | Chết cột điểm ảnh | lcd
headback | Nắp sau đầu máy | b0, b1, b2, b3 | — | headback
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
t2 | Ốc vít | — | — | t2
t3 | Ốc vít | — | — | t3
d0 | Ốc vít | — | — | d0
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
m0 | Ốc vít | topcase | — | m0
m1 | Ốc vít | topcase | — | m1
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
b2 | Ốc vít | — | — | b2
b3 | Ốc vít | — | — | b3

## Màn 66 · Robot hút bụi (robovac)

- YPM v7 · 25 chi tiết
- Tháo: bin, brushguard, b0, b1, b2, b3, b4, b5, c0, c1, sb0, sb1 → brush, sideL, sideR → battcover → battery → bottomplate → wheelL, wheelR, suction, bumper → mainboard → lidar → topshell
- Bụi: wheelL, wheelR, battcover · Bẩn bám: —
- Lỗi: mainboard, suction · Thao tác: suction / tape 2, mainboard / rotate 2
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: mainboard / corrode, suction / burn
- Sơn: topshell · Dán: —
- Lắp: topshell → lidar → mainboard → wheelL, wheelR, suction, bumper → bottomplate → battery → battcover → brush, sideL, sideR → bin, brushguard, b0, b1, b2, b3, b4, b5, c0, c1, sb0, sb1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
topshell | Vỏ trên | lidar, bumper, bin, mainboard | — | topshell
lidar | Tháp quét laser | mainboard | Kẹt động cơ LIDAR | lidar
mainboard | Bo mạch chính | battery, wheelL, wheelR, suction | Bo mạch bị gỉ | mainboard
battery | Bộ pin | battcover | Phồng pin | battery
wheelL | Bánh dẫn động | bottomplate | Mòn động cơ bánh | wheelL
wheelR | Bánh dẫn động | bottomplate | — | wheelR
suction | Mô tơ hút | bottomplate, bin | Cháy động cơ hút | suction
bumper | Cản trước | bottomplate | — | bumper
bin | Hộp chứa bụi | — | Tắc lưới lọc | bin
bottomplate | Tấm đáy | b0, b1, b2, b3, b4, b5, battcover, battery, sideL, sideR, brush | — | bottomplate
battcover | Nắp pin | c0, c1, sideL, sideR | — | battcover
brushguard | Nắp chắn chổi | — | — | brushguard
brush | Chổi chính | brushguard | Chổi bị rối | brush
sideL | Chổi cạnh | sb0 | — | sideL
sideR | Chổi cạnh | sb1 | — | sideR
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
b2 | Ốc vít | — | — | b2
b3 | Ốc vít | — | — | b3
b4 | Ốc vít | — | — | b4
b5 | Ốc vít | — | — | b5
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
sb0 | Ốc vít | — | — | sb0
sb1 | Ốc vít | — | — | sb1

## Màn 67 · Điện thoại gập (flipphone)

- YPM v7 · 18 chi tiết
- Tháo: cover, l0, l1 → battery, lidBack, s0, s1, s2, s3 → baseBack, speaker → barrel → flex → board, display → keypad, lidFront → baseFront
- Bụi: keypad · Bẩn bám: baseFront, baseBack, lidFront
- Lỗi: board · Thao tác: board / solder 3
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: board / burn, flex / cut, keypad / stuck
- Sơn: lidBack · Dán: —
- Lắp: baseFront → keypad, lidFront → board, display → flex → barrel → baseBack, speaker → battery, lidBack, s0, s1, s2, s3 → cover, l0, l1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
baseFront | Khung bên trong | keypad, board, baseBack | — | baseFront
keypad | Đệm nút bấm | board | — | keypad
board | Bo mạch chính | baseBack, flex | Cháy chip nguồn | board
baseBack | Vỏ đế sau | s0, s1, s2, s3, battery | — | baseBack
battery | Pin | cover | Phồng pin | battery
cover | Nắp pin | — | — | cover
barrel | Trục bản lề | baseBack, lidBack | — | barrel
flex | Cáp bản lề | baseBack, lidBack, barrel | Rách cáp bản lề | flex
lidBack | Vỏ nắp sau | l0, l1 | — | lidBack
display | Cặp màn hình | lidBack, flex | Nứt màn hình trong | display
speaker | Loa thoại | lidBack | — | speaker
lidFront | Khung nắp | display, speaker, lidBack | — | lidFront
s0 | Ốc vít | cover | — | s0
s1 | Ốc vít | cover | — | s1
s2 | Ốc vít | cover | — | s2
s3 | Ốc vít | cover | — | s3
l0 | Ốc vít | — | — | l0
l1 | Ốc vít | — | — | l1

## Màn 68 · Máy game pastel (pinkhandheld)

- YPM v7 · 18 chi tiết
- Tháo: f0, f1, f2, f3, bezel, cart0, cart1, card → front → dpad, ab, big, screen → b0, b1 → board → battery → back
- Bụi: front, cart0 · Bẩn bám: dpad, ab, back
- Lỗi: board · Thao tác: board / solder 2
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: board / corrode, battery / bare, screen / glitch
- Sơn: — · Dán: front
- Lắp: back → battery → board → b0, b1 → dpad, ab, big, screen → front → f0, f1, f2, f3, bezel, cart0, cart1, card

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | f0, f1, f2, f3, bezel | — | front
f0 | Ốc vít | — | — | f0
f1 | Ốc vít | — | — | f1
f2 | Ốc vít | — | — | f2
f3 | Ốc vít | — | — | f3
bezel | Viền màn hình | — | — | bezel
dpad | Nút điều hướng | front | — | dpad
ab | Nút A/B | front | — | ab
big | Nút lớn | front | — | big
screen | Màn hình LCD | front, bezel | Sọc chết màn hình | screen
board | Bo mạch chính | dpad, ab, big, screen, b0, b1, cart0, cart1 | Rỉ chân khe băng | board
b0 | Ốc vít | front, screen | — | b0
b1 | Ốc vít | front, screen | — | b1
battery | Bộ pin | board | Phồng pin | battery
cart0 | Băng game xanh | — | — | cart0
cart1 | Băng game tím | — | — | cart1
card | Thẻ mã vạch | — | — | card
back | Vỏ sau | battery, board, card | — | back

## Màn 69 · Bếp ga mini (gasstove)

- YPM v7 · 21 chi tiết
- Tháo: grate, lid, lever, knob, b0, b1, b2, b3, s0, s1 → base, spreader, guard, can → coupler, igniter, shield, v0 → dish, tube → case
- Bụi: base, grate · Bẩn bám: case, dish
- Lỗi: igniter, tube · Thao tác: igniter / tape 0, tube / traces 0
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: burner / burn, valve / gunk, igniter / relay
- Sơn: — · Dán: base
- Lắp: case → dish, tube → coupler, igniter, shield, v0 → base, spreader, guard, can → grate, lid, lever, knob, b0, b1, b2, b3, s0, s1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
case | Vỏ bếp | dish, lid, coupler, lever, knob, base, tube, shield | — | case
base | Tấm đế | b0, b1, b2, b3 | — | base
grate | Kiềng bếp | — | Cong chân kiềng | grate
spreader | Nắp chia lửa | grate | — | spreader
guard | Vòng chắn gió | grate | Cong chân kiềng | guard
dish | Khay hứng | igniter | — | dish
lid | Nắp bình ga | — | — | lid
can | Bình ga mini | lid | Rò van bình ga | can
lever | Cần khóa | — | — | lever
knob | Núm vặn | — | — | knob
coupler | Khớp nam châm | can, lever | Mòn gioăng khớp nối | coupler
igniter | Bộ đánh lửa | base, spreader, guard, s0, s1 | Tắc lỗ đầu đốt | igniter, burner
tube | Ống trộn khí | base, igniter, knob, coupler, v0 | Kẹt kim van | tube, valve
shield | Tấm chắn nhiệt | base | — | shield
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
b2 | Ốc vít | — | — | b2
b3 | Ốc vít | — | — | b3
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
v0 | Ốc vít | base | — | v0

## Màn 70 · Máy cày cổ (tractor)

- YPM v7 · 31 chi tiết
- Tháo: exhaust, h0, h1, h2, h3, lampL, lampR, s0, s1, steering, seat, fenderL, fenderR, r0, r1, wheelFL, wheelFR → hood, grille, starter, wheelRL, wheelRR, axle → radiator, m0, m1, m2, m3 → fan → engine → chassis
- Bụi: radiator · Bẩn bám: —
- Lỗi: lampR, engine · Thao tác: lampR / rotate 0, engine / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: engine / tangle, starter / bare, lampR / leds
- Sơn: — · Dán: hood
- Lắp: chassis → engine → fan → radiator, m0, m1, m2, m3 → hood, grille, starter, wheelRL, wheelRR, axle → exhaust, h0, h1, h2, h3, lampL, lampR, s0, s1, steering, seat, fenderL, fenderR, r0, r1, wheelFL, wheelFR

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
exhaust | Ống xả | — | — | exhaust
hood | Nắp ca-pô | exhaust, h0, h1, h2, h3 | — | hood
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
h2 | Ốc vít | — | — | h2
h3 | Ốc vít | — | — | h3
lampL | Đèn pha trái | — | — | lampL
lampR | Đèn pha phải | — | Blown headlight bulb | lampR
grille | Lưới tản nhiệt | lampL, lampR | — | grille
radiator | Két nước | grille, hood | — | radiator
fan | Quạt làm mát | radiator, grille | — | fan
s0 | Bu lông | — | — | s0
s1 | Bu lông | — | — | s1
starter | Mô tơ khởi động | s0, s1 | Burnt starter winding | starter
m0 | Bu lông | hood | — | m0
m1 | Bu lông | hood | — | m1
m2 | Bu lông | hood | — | m2
m3 | Bu lông | starter, hood | — | m3
engine | Động cơ | hood, exhaust, fan, starter, radiator, m0, m1, m2, m3 | — | engine
steering | Vô lăng | — | — | steering
seat | Yên xe | — | — | seat
fenderL | Chắn bùn trái | — | — | fenderL
fenderR | Chắn bùn phải | — | — | fenderR
wheelRL | Bánh sau trái | r0 | — | wheelRL
wheelRR | Bánh sau phải | r1 | — | wheelRR
r0 | Đai ốc | — | — | r0
r1 | Đai ốc | — | — | r1
wheelFL | Bánh trước trái | — | — | wheelFL
wheelFR | Bánh trước phải | — | — | wheelFR
axle | Trục trước | wheelFL, wheelFR | — | axle
chassis | Khung máy | engine, radiator, steering, seat, fenderL, fenderR, wheelRL, wheelRR, axle, hood, grille | — | chassis

## Màn 71 · Tay cầm trắng (dualpad)

- YPM v7 · 17 chi tiết
- Tháo: stickL, stickR, s0, s1, s2, s3 → back → trigL, trigR, port, b0, b1 → board → touchpad, dpad, face → front
- Bụi: dpad · Bẩn bám: board, face, front
- Lỗi: touchpad · Thao tác: touchpad / rotate 0
- Dây theo cấu hình: 6 · color
- Biến thể hỏng UDM: battery / bulge, hapR / fray, touchpad / pop
- Sơn: — · Dán: —
- Lắp: front → touchpad, dpad, face → board → trigL, trigR, port, b0, b1 → back → stickL, stickR, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
stickL | Núm cần trái | — | — | stickL
stickR | Núm cần phải | — | — | stickR
back | Vỏ sau | s0, s1, s2, s3, stickL, stickR | — | back
trigL | Cò trái | back | — | trigL
trigR | Cò phải | back | — | trigR
port | Bo sạc | back | Lỏng đầu nối cổng sạc | port
board | Bo mạch chính | trigL, trigR, port, b0, b1, back | — | board, hapL, hapR, battery
touchpad | Bàn cảm ứng | board | Mờ thanh đèn | touchpad
dpad | Nút điều hướng | board, trigL | — | dpad
face | Cụm nút bấm | board, trigR | — | face
front | Vỏ trước | touchpad, dpad, face, board, stickL, stickR | — | front
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
b0 | Ốc vít | back | — | b0
b1 | Ốc vít | back | — | b1

## Màn 72 · Laptop (laptop)

- YPM v7 · 19 chi tiết
- Tháo: s0, s1, s2, s3, s4, s5 → bottom → batt, ram, m0, fanL, fanR, lidback → pad, pipe, display → board → keyboard → deck
- Bụi: keyboard · Bẩn bám: lidback
- Lỗi: display · Thao tác: display / rotate 0
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: display / glass, board / joint
- Sơn: — · Dán: —
- Lắp: deck → keyboard → board → pad, pipe, display → batt, ram, m0, fanL, fanR, lidback → bottom → s0, s1, s2, s3, s4, s5

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
deck | Mặt kê tay | keyboard, board, pad, batt, lidback, bottom | — | deck
keyboard | Bàn phím | board, pipe | — | keyboard
pad | Bàn di chuột | batt | — | pad
batt | Pin | bottom | Phồng pin | batt
board | Bo mạch chủ | pipe, ram, fanL, fanR, m0 | Bo mạch bị gỉ | board
ram | Thanh RAM | bottom | — | ram
m0 | Ốc vít | bottom | — | m0
pipe | Ống dẫn nhiệt | fanL, fanR | — | pipe
fanL | Quạt trái | bottom | Kẹt quạt | fanL
fanR | Quạt phải | bottom | Kẹt quạt | fanR
bottom | Tấm đáy | s0, s1, s2, s3, s4, s5 | — | bottom
lidback | Nắp lưng màn hình | bottom | — | lidback
display | Tấm màn hình | lidback | Nứt màn hình | display
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
s4 | Ốc vít | — | — | s4
s5 | Ốc vít | — | — | s5

## Màn 73 · Robot thiếc (tinrobot)

- YPM v7 · 27 chi tiết
- Tháo: antenna, key, armL, armR, legL, legR, w0, w1, w2, w3, f0, f1, f2, f3, c0, c1, c2, c3 → window, face → gears, eyes, chest → head, clockwork, battery → back
- Bụi: face · Bẩn bám: head, chest, back
- Lỗi: clockwork, battery · Thao tác: clockwork / traces 0, battery / tape 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: battery / leak, clockwork / relay, eyes / leds
- Sơn: chest · Dán: chest
- Lắp: back → head, clockwork, battery → gears, eyes, chest → window, face → antenna, key, armL, armR, legL, legR, w0, w1, w2, w3, f0, f1, f2, f3, c0, c1, c2, c3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
antenna | Ăng-ten | — | — | antenna
key | Chìa lên dây cót | — | — | key
armL | Càng trái | — | — | armL
armR | Càng phải | — | — | armR
legL | Chân trái | — | — | legL
legR | Chân phải | — | — | legR
window | Kính ngực | w0, w1, w2, w3 | — | window
w0 | Ốc vít | — | — | w0
w1 | Ốc vít | — | — | w1
w2 | Ốc vít | — | — | w2
w3 | Ốc vít | — | — | w3
gears | Tấm bánh răng | window | Gãy răng bánh răng | gears
face | Mặt kim loại | f0, f1, f2, f3 | — | face
f0 | Ốc vít | — | — | f0
f1 | Ốc vít | — | — | f1
f2 | Ốc vít | — | — | f2
f3 | Ốc vít | — | — | f3
eyes | Bo đèn mắt | face | Eye lamps out | eyes
head | Vỏ đầu loa | eyes, antenna | — | head
chest | Ngực thiếc | c0, c1, c2, c3, window, armL, armR | — | chest
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
c2 | Ốc vít | — | — | c2
c3 | Ốc vít | — | — | c3
clockwork | Bộ cót máy | chest, gears, key | Snapped mainspring | clockwork
battery | Pin đèn | chest | Leaky battery | battery
back | Vỏ sau | antenna, key, armL, armR, legL, legR, window, gears, face, eyes, head, chest, clockwork, battery | — | back

## Màn 74 · Đèn đĩa bay (ufolamp)

- YPM v7 · 18 chi tiết
- Tháo: s0, s1, s2, t0, t1, t2, t3 → collar → dome → instruments → cockpit → deck → rim, spinner, speaker, battery → ledring → bottom
- Bụi: rim · Bẩn bám: bottom
- Lỗi: ledring · Thao tác: ledring / rotate 1
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: board / burn, ledring / cut
- Sơn: — · Dán: —
- Lắp: bottom → ledring → rim, spinner, speaker, battery → deck → cockpit → instruments → dome → collar → s0, s1, s2, t0, t1, t2, t3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
dome | Vòm kính | collar | — | dome
collar | Vòng mái vòm | s0, s1, s2 | — | collar
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
instruments | Vòng đồng hồ | dome | — | instruments
cockpit | Khay buồng lái | instruments, dome | — | cockpit
deck | Mặt trên | collar, cockpit, t0, t1, t2, t3 | — | deck
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
t2 | Ốc vít | — | — | t2
t3 | Ốc vít | — | — | t3
rim | Viền đĩa | deck | — | rim
ledring | Bo đèn LED | deck, speaker | Cháy vòng đèn LED | ledring, board
spinner | Mô tơ xoay | deck, cockpit | Kẹt động cơ xoay đèn | spinner
speaker | Loa | deck | — | speaker
battery | Bộ pin | deck | — | battery
bottom | Vỏ dưới | rim, ledring, spinner, speaker, battery | — | bottom

## Màn 75 · Xe máy cổ (retrobike)

- YPM v7 · 28 chi tiết
- Tháo: ws0, fl0, fl1, tl0, sr0, sr1, sl0, sl1, cb0, cb1, fn0, rn0, sa0 → windscreen, tail, fwheel, rwheel → frontlight, seat, swingarm → sideR, sideL, fork → lightboard, battery, motor, board → frame
- Bụi: — · Bẩn bám: swingarm
- Lỗi: lightboard, motor · Thao tác: lightboard / rotate 0, motor / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: battery / bare, motor / swap, lightboard / leds
- Sơn: — · Dán: sideR
- Lắp: frame → lightboard, battery, motor, board → sideR, sideL, fork → frontlight, seat, swingarm → windscreen, tail, fwheel, rwheel → ws0, fl0, fl1, tl0, sr0, sr1, sl0, sl1, cb0, cb1, fn0, rn0, sa0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
windscreen | Kính chắn gió | ws0 | — | windscreen
ws0 | Bu lông | — | — | ws0
frontlight | Đèn pha | windscreen, fl0, fl1 | — | frontlight
fl0 | Bu lông | — | — | fl0
fl1 | Bu lông | — | — | fl1
tail | Ốp đuôi | tl0 | — | tail
tl0 | Bu lông | — | — | tl0
seat | Yên xe | tail | — | seat
sideR | Ốp hông | frontlight, seat, sr0, sr1 | — | sideR
sr0 | Bu lông | — | — | sr0
sr1 | Bu lông | — | — | sr1
sideL | Ốp hông xa | frontlight, seat, sl0, sl1 | — | sideL
sl0 | Bu lông | — | — | sl0
sl1 | Bu lông | — | — | sl1
lightboard | Bo đèn | sideR | Blown light driver | lightboard
battery | Bộ pin | sideR | — | battery
motor | Mô tơ chính | sideR | Cháy cuộn dây mô-tơ | motor
board | Bo điều khiển | sideL, cb0, cb1 | Fried control board | board
cb0 | Bu lông | — | — | cb0
cb1 | Bu lông | — | — | cb1
fwheel | Bánh trước | fn0 | — | fwheel
fn0 | Đai ốc | — | — | fn0
fork | Phuộc trước | fwheel, frontlight | — | fork
rwheel | Bánh sau | rn0 | — | rwheel
rn0 | Đai ốc | — | — | rn0
swingarm | Gắp sau | rwheel, sa0 | — | swingarm
sa0 | Bu lông | — | — | sa0
frame | Khung chính | windscreen, frontlight, tail, seat, sideR, sideL, lightboard, battery, motor, board, fwheel, fork, rwheel, swingarm | — | frame

## Màn 76 · Camera hộp (boxcam)

- YPM v7 · 16 chi tiết
- Tháo: knob, v0, c0, c1, c2, c3 → visor → side, lens → wifi, cap, b0, b1 → board → body → mount
- Bụi: mount · Bẩn bám: —
- Lỗi: lens, board · Thao tác: lens / rotate 0, board / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: lens / scratch, board / burn
- Sơn: — · Dán: side
- Lắp: mount → body → board → wifi, cap, b0, b1 → side, lens → visor → knob, v0, c0, c1, c2, c3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Thân máy ảnh | visor, lens, board, wifi, side, cap, knob | — | body
side | Nắp hông | c0, c1, c2, c3, visor | — | side
visor | Mái che nắng | v0 | — | visor
lens | Cụm ống kính | visor | Mờ ống kính | lens
wifi | Bộ Wi-Fi | side | — | wifi
board | Bo mạch chính | side, wifi, b0, b1 | Cháy chip nguồn | board
cap | Nắp sau | side | — | cap, cable
knob | Ốc vặn tay | — | — | knob
mount | Giá treo tường | body, cap, knob | — | mount
v0 | Ốc vít | — | — | v0
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
c2 | Ốc vít | — | — | c2
c3 | Ốc vít | — | — | c3
b0 | Ốc vít | side | — | b0
b1 | Ốc vít | side | — | b1

## Màn 77 · Máy duỗi tóc (hairstraightener)

- YPM v7 · 15 chi tiết
- Tháo: pin, utip, ltip, panel → upper → uheater, spring, cord, s0, s1 → uplate, hcover → lplate → board → lower
- Bụi: upper · Bẩn bám: lower
- Lỗi: board · Thao tác: board / solder 0
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: board / burn, swivel / tangle, cord / fray
- Sơn: — · Dán: —
- Lắp: lower → board → lplate → uplate, hcover → uheater, spring, cord, s0, s1 → upper → pin, utip, ltip, panel

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
lower | Tay kẹp dưới | board, hcover, panel, ltip, spring, cord | — | lower
upper | Tay đèn trên | pin, utip | — | upper
pin | Chốt bản lề | — | — | pin
utip | Đầu kẹp trên | — | — | utip
ltip | Đầu kẹp dưới | — | — | ltip
uheater | Thanh nhiệt trên | upper | Cháy bộ gia nhiệt | uheater
uplate | Bản kẹp trên | uheater | Bong lớp phủ | uplate
lplate | Bản kẹp dưới | uplate | Bong lớp phủ | lplate
spring | Lò xo bản lề | upper | Yếu lò xo | spring
hcover | Nắp tay cầm | upper, spring, s0, s1 | — | hcover
board | Bo điều khiển | hcover, lplate | Cháy chip nhiệt | board, lheater
panel | Bảng điều khiển | — | Kẹt nút bấm | panel
cord | Dây nguồn | upper | — | cord, swivel
s0 | Ốc vít | upper | — | s0
s1 | Ốc vít | upper | — | s1

## Màn 78 · Kính hiển vi (microscope)

- YPM v7 · 22 chi tiết
- Tháo: drawer, bs0, turret, st0, st1, condenser, knobL, knobR, ac0, ac1, hs0, hs1 → slide, bino, stage, cover → ls0, ls1, rack, head → lamp → stand
- Bụi: stand · Bẩn bám: stage
- Lỗi: lamp · Thao tác: lamp / solder 1
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: lamp / burn
- Sơn: — · Dán: stand
- Lắp: stand → lamp → ls0, ls1, rack, head → slide, bino, stage, cover → drawer, bs0, turret, st0, st1, condenser, knobL, knobR, ac0, ac1, hs0, hs1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
drawer | Ngăn lam kính | — | — | drawer
slide | Lam kính | drawer | — | slide
bino | Cặp thị kính | bs0 | — | bino
bs0 | Ốc vít | — | — | bs0
turret | Mâm xoay vật kính | — | — | turret
stage | Bàn đặt mẫu | condenser, st0, st1 | — | stage
st0 | Ốc vít | — | — | st0
st1 | Ốc vít | — | — | st1
condenser | Bộ tụ sáng | — | — | condenser
lamp | Đèn chiếu | stage, condenser, ls0, ls1 | Burnt-out lamp LED | lamp
ls0 | Ốc vít | stage | — | ls0
ls1 | Ốc vít | stage | — | ls1
knobL | Núm lấy nét | — | — | knobL
knobR | Núm lấy nét | — | — | knobR
cover | Ốp tay đỡ | ac0, ac1 | — | cover
ac0 | Ốc vít | — | — | ac0
ac1 | Ốc vít | — | — | ac1
rack | Thanh chỉnh nét | cover, knobL, knobR | Stripped focus gear | rack
head | Đầu kính | bino, turret, hs0, hs1 | — | head
hs0 | Ốc vít | — | — | hs0
hs1 | Ốc vít | — | — | hs1
stand | Chân đế | head, rack, lamp, drawer, slide, stage, condenser, knobL, knobR | — | stand

## Màn 79 · Bộ phát Wi-Fi (router)

- YPM v7 · 18 chi tiết
- Tháo: s0, s1, s2, s3, h0, h1, h2, h3 → a0, a1, a2, a3, bottom → hs, cans, ports → board → top
- Bụi: a0, hs · Bẩn bám: top, cans
- Lỗi: board, ports · Thao tác: board / solder 3, ports / rotate 3
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: ports / cut, board / leds
- Sơn: bottom · Dán: bottom
- Lắp: top → board → hs, cans, ports → a0, a1, a2, a3, bottom → s0, s1, s2, s3, h0, h1, h2, h3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
top | Vỏ trên | board, a0, a1, a2, a3, h0, h1, h2, h3 | — | top
a0 | Ăng-ten | h0 | — | a0
a1 | Ăng-ten | h1 | Gãy ăng-ten | a1
a2 | Ăng-ten | h2 | — | a2
a3 | Ăng-ten | h3 | — | a3
board | Bo mạch chính | bottom, hs, cans, ports | Cháy chip sóng | board
hs | Bộ tản nhiệt | bottom | — | hs
cans | Các nắp chắn nhiễu | bottom | — | cans
ports | Cổng LAN | bottom | Hỏng cổng LAN | ports
bottom | Nắp đáy | s0, s1, s2, s3 | — | bottom
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
h2 | Ốc vít | — | — | h2
h3 | Ốc vít | — | — | h3

## Màn 80 · Máy bán nước (sodavendor)

- YPM v7 · 29 chi tiết
- Tháo: cr0, cl0, d0, d1, p0, p1, l0, opener, v0, v1, k0, k1, s0, s1 → cap, door, coinplate, lever, kick, vent → thermostat, glassL, glassR, panel, cooler → rack, coinmech, linkage → cabinet
- Bụi: vent · Bẩn bám: —
- Lỗi: thermostat, coinmech · Thao tác: thermostat / rotate 0, coinmech / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: thermostat / burn, coinmech / stuck, cooler / relay
- Sơn: — · Dán: cabinet
- Lắp: cabinet → rack, coinmech, linkage → thermostat, glassL, glassR, panel, cooler → cap, door, coinplate, lever, kick, vent → cr0, cl0, d0, d1, p0, p1, l0, opener, v0, v1, k0, k1, s0, s1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
cap | Nắp trên | cr0, cl0 | — | cap
cr0 | Ốc vít | — | — | cr0
cl0 | Ốc vít | — | — | cl0
thermostat | Bộ chỉnh nhiệt | cap | Burnt thermostat contacts | thermostat
door | Cửa trước | d0, d1 | — | door
d0 | Ốc vít | — | — | d0
d1 | Ốc vít | — | — | d1
glassL | Kính trái | door | — | glassL
glassR | Kính phải | door | — | glassR
rack | Giá để chai | glassL, glassR | — | rack
coinplate | Hộp đựng xu | p0, p1 | — | coinplate
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
lever | Cần kéo | l0 | — | lever
l0 | Bu lông | — | — | l0
opener | Dụng cụ khui chai | — | — | opener
panel | Bảng bán nước | coinplate, lever, opener, v0, v1 | — | panel
v0 | Ốc vít | — | — | v0
v1 | Ốc vít | — | — | v1
coinmech | Bộ nhận xu | panel | Jammed coin mechanism | coinmech
linkage | Thanh nối cần kéo | panel | — | linkage
kick | Tấm ốp chân | k0, k1 | — | kick
k0 | Ốc vít | — | — | k0
k1 | Ốc vít | — | — | k1
vent | Lưới gió hông | s0, s1 | — | vent
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
cooler | Bộ làm lạnh | vent | Dead compressor | cooler
cabinet | Thân tủ | thermostat, rack, coinmech, linkage, cooler, kick, door, panel, cap | — | cabinet

## Màn 81 · Máy điều hòa (aircon)

- YPM v7 · 23 chi tiết
- Tháo: louvre, remote → front → fL, fR, c0, c1, c2 → casing → motor, pipes, display, e0, e1, k0, k1 → ebox, coil → drain, fan, board → chassis → mount
- Bụi: front · Bẩn bám: chassis, casing
- Lỗi: fan, coil · Thao tác: —
- Dây theo cấu hình: 6 · color
- Biến thể hỏng UDM: fan / crack, coil / water
- Sơn: louvre · Dán: —
- Lắp: mount → chassis → drain, fan, board → ebox, coil → motor, pipes, display, e0, e1, k0, k1 → casing → fL, fR, c0, c1, c2 → front → louvre, remote

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
mount | Tấm gá | chassis | — | mount
chassis | Khung sau | drain, fan, motor, board, display, pipes, casing | — | chassis
drain | Khay nước thải | coil | — | drain
motor | Mô tơ quạt | casing | Kẹt động cơ | motor
fan | Quạt lồng sóc | coil, motor | Nứt cánh quạt | fan
board | Bo điều khiển | ebox | Cháy rơ-le | board
ebox | Nắp hộp điện | e0, e1, casing | — | ebox
pipes | Ống dẫn gas | casing | Nứt rắc-co | pipes
coil | Dàn lạnh | k0, k1, pipes | Rò gas | coil
display | Bo hiển thị | casing | Chết màn hình | display
casing | Vỏ trước | c0, c1, c2, fL, fR, louvre | — | casing
fL | Lưới lọc trái | front | — | fL
fR | Lưới lọc phải | front | — | fR
louvre | Cánh đảo gió | — | — | louvre
front | Mặt trước | remote | Nứt tấm màn | front
remote | Điều khiển | — | Liệt điều khiển | remote
c0 | Ốc vít | front | — | c0
c1 | Ốc vít | front | — | c1
c2 | Ốc vít | front | — | c2
e0 | Ốc vít | casing | — | e0
e1 | Ốc vít | casing | — | e1
k0 | Bu lông | casing | — | k0
k1 | Bu lông | casing | — | k1

## Màn 82 · Đồng hồ thể thao (smartwatch2)

- YPM v7 · 21 chi tiết
- Tháo: bandA, bandB → display, sensor → speaker, mic, coil, optical, k0, k1, t0, b0, b1 → bracket, taptic → battery → encoder → board → crown, button → case
- Bụi: display, bandA · Bẩn bám: case, sensor
- Lỗi: encoder, board, button · Thao tác: encoder / solder 0, board / solder 0, button / traces 0
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: encoder / pop, button / gunk, board / cut, display / glitch
- Sơn: — · Dán: —
- Lắp: case → crown, button → board → encoder → battery → bracket, taptic → speaker, mic, coil, optical, k0, k1, t0, b0, b1 → display, sensor → bandA, bandB

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
case | Thân đồng hồ | display, board, crown, button, coil, optical, sensor | — | case
display | Màn hình | bandA, bandB | Nứt màn hình | display
bracket | Tấm giữ đầu nối | display, k0, k1 | — | bracket
battery | Pin | display, bracket | Phồng pin | battery
taptic | Mô tơ rung | display, t0 | Mô-tơ rung kêu lạch cạch | taptic
speaker | Loa | display | Loa bị rè | speaker
mic | Micro | display | — | mic
encoder | Cảm biến núm xoay | battery | Núm xoay bị trượt nấc | encoder
board | Bo mạch chính | battery, taptic, speaker, mic, bracket, encoder, b0, b1 | Vào nước | board
crown | Núm xoay | board | — | crown
button | Nút bên | board | Kẹt nút bên | button
sensor | Mặt cảm biến | bandA, bandB | — | sensor
coil | Cuộn dây sạc | sensor | Đứt dây cuộn sạc | coil
optical | Cảm biến quang | sensor | Hỏng đèn đo nhịp tim | optical
bandA | Dây đeo dài | — | Rách dây đeo | bandA
bandB | Dây đeo ngắn | — | — | bandB
k0 | Ốc vít | display | — | k0
k1 | Ốc vít | display | — | k1
t0 | Ốc vít | display | — | t0
b0 | Ốc vít | display | — | b0
b1 | Ốc vít | display | — | b1

## Màn 83 · Máy bay đạp chân (pedalplane)

- YPM v7 · 27 chi tiết
- Tháo: h0, h1, h2, h3, spinner, c0, c1, steer, e0, f0, f1, w0, w1 → prop, dash, seat, tail, wingL, wingR → hood, cowl, battery → pmotor, board, speaker, drive → body
- Bụi: prop, cowl · Bẩn bám: body, hood, speaker
- Lỗi: board, drive · Thao tác: board / tape 0, drive / traces 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: board / burn, drive / gunk, battery / bare, pmotor / relay
- Sơn: hood · Dán: hood
- Lắp: body → pmotor, board, speaker, drive → hood, cowl, battery → prop, dash, seat, tail, wingL, wingR → h0, h1, h2, h3, spinner, c0, c1, steer, e0, f0, f1, w0, w1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Thân máy bay | hood, wingL, wingR, board, speaker, drive, battery, pmotor | — | body
hood | Thân trên | h0, h1, h2, h3, seat, tail, dash | — | hood
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
h2 | Ốc vít | — | — | h2
h3 | Ốc vít | — | — | h3
spinner | Chóp mũi | — | Cong cánh quạt | spinner
prop | Cánh quạt | spinner | Cong cánh quạt | prop
cowl | Ốp mũi | prop, c0, c1 | — | cowl
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
pmotor | Mô tơ cánh quạt | cowl | Kẹt động cơ cánh quạt | pmotor
steer | Vô lăng | — | Cong cánh quạt | steer
dash | Kính chắn gió | steer | Cong cánh quạt | dash
seat | Ghế phi công | e0 | — | seat
e0 | Ốc vít | — | — | e0
battery | Bộ pin | seat | Phồng pin | battery
tail | Cánh đuôi | f0, f1 | — | tail
f0 | Ốc vít | — | — | f0
f1 | Ốc vít | — | — | f1
wingL | Cánh trái | w0 | — | wingL
wingR | Cánh phải | w1 | — | wingR
w0 | Ốc vít | — | — | w0
w1 | Ốc vít | — | — | w1
board | Bo âm thanh đèn | hood | Cháy mạch còi | board
speaker | Loa còi | hood | — | speaker
drive | Mô tơ chính | hood | Mòn hộp số | drive

## Màn 84 · Máy đánh bọt sữa (milkfrother)

- YPM v7 · 22 chi tiết
- Tháo: usb, cap, nose, spring, s0, s1, c0, c1 → upper, whisk → button, batt, coupling, m0, m1 → board, clamp → motor → lower → cradle → sboard → stand
- Bụi: lower, upper · Bẩn bám: stand, cradle
- Lỗi: sboard, motor · Thao tác: sboard / tape 0, motor / tape 0
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: sboard / burn, motor / burn, board / burn, usb / tangle
- Sơn: — · Dán: —
- Lắp: stand → sboard → cradle → lower → motor → board, clamp → button, batt, coupling, m0, m1 → upper, whisk → usb, cap, nose, spring, s0, s1, c0, c1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
stand | Đế máy | cradle, sboard, usb | — | stand
cradle | Giá đỡ | lower, c0, c1 | — | cradle
sboard | Bo sạc đế | cradle | Cháy chip sạc | sboard
usb | Cáp USB | — | Sờn dây cáp | usb
lower | Tay cầm dưới | batt, motor, board, cap, nose | — | lower
upper | Tay cầm trên | s0, s1 | — | upper
button | Nút nguồn | upper | Kẹt nút nguồn | button
cap | Nắp pin | — | — | cap
batt | Pin sạc Li-ion | upper | Chai pin | batt
board | Bo nút bấm | button | Cháy chip công tắc | board
clamp | Kẹp mô tơ | upper, m0, m1 | — | clamp
motor | Mô tơ | clamp, coupling | Cháy động cơ | motor
coupling | Khớp nối trục | whisk | — | coupling
nose | Vòng giữ trục | — | — | nose
whisk | Trục đánh bọt | nose, spring | Giãn lò xo | whisk
spring | Lò xo đánh bọt | — | Giãn lò xo | spring
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
m0 | Ốc vít | upper | — | m0
m1 | Ốc vít | upper | — | m1
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1

## Màn 85 · Máy hát va li (suitcaseplayer)

- YPM v7 · 25 chi tiết
- Tháo: h0, h1, handle → lid → cartridge, a0, a1, knobs, d0, d3 → arm → record, d1 → platter, d2 → deck → belt, jack, b0, b1 → motor, board → spk0, spk1 → case
- Bụi: record, platter, deck · Bẩn bám: case
- Lỗi: jack, board, spk1 · Thao tác: jack / tape 3, board / traces 2, spk1 / rotate 1
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: spk1 / torn, jack / cut, board / leds, motor / relay
- Sơn: case · Dán: case
- Lắp: case → spk0, spk1 → motor, board → belt, jack, b0, b1 → deck → platter, d2 → record, d1 → arm → cartridge, a0, a1, knobs, d0, d3 → lid → h0, h1, handle

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
case | Vỏ va li | deck, belt, motor, jack, board, spk0, spk1, handle | — | case
lid | Nắp va li | h0, h1 | — | lid
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
handle | Quai xách | — | — | handle
cartridge | Đầu kim | lid | Mòn kim | cartridge
arm | Cần đọc | cartridge, a0, a1, lid | — | arm
a0 | Ốc vít | lid | — | a0
a1 | Ốc vít | lid | — | a1
record | Đĩa than | arm, cartridge | — | record
platter | Mâm đĩa | record | — | platter
knobs | Núm điều khiển | lid | — | knobs
deck | Mặt máy | platter, arm, knobs, d0, d1, d2, d3 | — | deck
d0 | Ốc vít | lid | — | d0
d1 | Ốc vít | lid, arm | — | d1
d2 | Ốc vít | lid, record | — | d2
d3 | Ốc vít | lid | — | d3
belt | Dây curoa | deck | Đứt dây curoa | belt
motor | Giá mô-tơ | belt, deck | — | motor
jack | Bo jack nguồn | deck | Nứt mối hàn | jack
board | Bo khuếch đại | deck, jack, b0, b1 | Cháy IC khuếch đại | board
b0 | Ốc vít | deck | — | b0
b1 | Ốc vít | deck | — | b1
spk0 | Loa | deck, board, motor | — | spk0
spk1 | Loa | deck, board, motor | Rách màng loa | spk1

## Màn 86 · Tông đơ (hairclipper)

- YPM v7 · 23 chi tiết
- Tháo: comb, slider, taper, gripL, gripR, endcap, s0, s1, s2, s3 → back, b0, b1 → bladeset, batt, m0, m1 → lever, clamp, board → motor → chassis → front
- Bụi: back · Bẩn bám: front, board
- Lỗi: lever, motor · Thao tác: —
- Dây theo cấu hình: 5 · symbol
- Biến thể hỏng UDM: lever / gunk, motor / burn
- Sơn: — · Dán: front
- Lắp: front → chassis → motor → lever, clamp, board → bladeset, batt, m0, m1 → back, b0, b1 → comb, slider, taper, gripL, gripR, endcap, s0, s1, s2, s3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
front | Vỏ trước | chassis, slider, bladeset | — | front
back | Vỏ sau | s0, s1, s2, s3, endcap | — | back
comb | Cữ cắt tóc | — | Gãy răng cữ | comb
bladeset | Bộ lưỡi cắt | b0, b1 | Lưỡi bị cùn | bladeset
lever | Cần đẩy lưỡi | back, bladeset | Mòn cần đẩy | lever
clamp | Kẹp mô tơ | back, m0, m1 | — | clamp
motor | Mô tơ xoay | clamp, lever | Cháy động cơ | motor
batt | Pin 18650 | back | Chai pin | batt
board | Bo sạc | batt | Cháy chip sạc | board
chassis | Khung bên trong | motor, board | — | chassis
slider | Nút gạt nguồn | — | Lỏng công tắc | slider
taper | Cần chỉnh lưỡi | — | — | taper
gripL | Ốp tay trái | — | — | gripL
gripR | Ốp tay phải | — | — | gripR
endcap | Nắp đuôi | — | — | endcap
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
b0 | Ốc vít | comb | — | b0
b1 | Ốc vít | comb | — | b1
m0 | Ốc vít | back | — | m0
m1 | Ốc vít | back | — | m1

## Màn 87 · Khoang tên lửa (rocketpod)

- YPM v7 · 28 chi tiết
- Tháo: s0, s1, s2, s3, h0, h1, porthole, valve, l0, l1, b0, b1, dome, antenna, g0, g1 → ladder, band, base → hatch → shellF → diffuser, speaker → lamp → frame → battery, board → shellB
- Bụi: — · Bẩn bám: shellB, shellF
- Lỗi: lamp · Thao tác: lamp / rotate 1
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: lamp / leds, board / tuner
- Sơn: — · Dán: shellF
- Lắp: shellB → battery, board → frame → lamp → diffuser, speaker → shellF → hatch → ladder, band, base → s0, s1, s2, s3, h0, h1, porthole, valve, l0, l1, b0, b1, dome, antenna, g0, g1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
shellB | Vỏ sau | shellF, board, battery, frame, base, band | — | shellB
shellF | Vỏ trước | s0, s1, s2, s3, band, valve, porthole, ladder, hatch, base | — | shellF
s0 | Ốc vít | — | — | s0
s1 | Ốc vít | — | — | s1
s2 | Ốc vít | — | — | s2
s3 | Ốc vít | — | — | s3
hatch | Cửa khoang | h0, h1, ladder | — | hatch
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
porthole | Cửa sổ tròn | — | — | porthole
valve | Núm van | — | — | valve
ladder | Thang | l0, l1 | — | ladder
l0 | Ốc vít | — | — | l0
l1 | Ốc vít | — | — | l1
band | Vành cổ khoang | dome, antenna, b0, b1 | — | band
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
dome | Mái vòm crôm | — | — | dome
antenna | Ăng-ten | — | — | antenna
base | Vòng đế | g0, g1 | — | base
g0 | Ốc vít | — | — | g0
g1 | Ốc vít | — | — | g1
diffuser | Chụp tản sáng | shellF | — | diffuser
lamp | Đèn LED | diffuser | Hỏng dãy đèn LED | lamp
speaker | Loa | shellF, base | — | speaker
frame | Khung bên trong | lamp, speaker | — | frame
battery | Bộ pin | frame | Phồng pin | battery
board | Bo mạch chính | frame | Cháy chip sạc | board

## Màn 88 · Máy xay hạt (graingrinder)

- YPM v7 · 23 chi tiết
- Tháo: nest, h0, h1, h2, h3, chute, n0, knob, c0, c1, f0, f1, f2, f3 → hopper, crank, cover → flywheel, burrFix → burrRot → auger → body → base
- Bụi: hopper, auger · Bẩn bám: body
- Lỗi: — · Thao tác: —
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: —
- Sơn: — · Dán: —
- Lắp: base → body → auger → burrRot → flywheel, burrFix → hopper, crank, cover → nest, h0, h1, h2, h3, chute, n0, knob, c0, c1, f0, f1, f2, f3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
nest | Tổ chuột | — | — | nest
h0 | Bu lông | — | — | h0
h1 | Bu lông | — | — | h1
h2 | Bu lông | — | — | h2
h3 | Bu lông | — | — | h3
hopper | Phễu gỗ | nest, h0, h1, h2, h3 | — | hopper
chute | Máng bột | — | — | chute
n0 | Bu lông | — | — | h0
crank | Tay quay | n0 | — | crank
flywheel | Bánh đà | crank | — | flywheel
knob | Núm chỉnh | — | — | knob
c0 | Bu lông | — | — | c0
c1 | Bu lông | — | — | c1
cover | Nắp đuôi | knob, c0, c1 | — | cover
burrFix | Đĩa nghiền cố định | cover | Chipped grinding plate | burrFix
burrRot | Đĩa nghiền xoay | burrFix | Worn grinding plate | burrRot
auger | Trục vít đẩy hạt | burrRot, flywheel, crank | Bent feed screw | auger
f0 | Bu lông | — | — | f0
f1 | Bu lông | — | — | f1
f2 | Bu lông | — | — | f2
f3 | Bu lông | — | — | f3
body | Thân cối | hopper, chute, auger, cover, burrFix, burrRot, flywheel, knob, f0, f1, f2, f3 | — | body
base | Đế gỗ | body | — | base

## Màn 89 · Card đồ họa (gpu)

- YPM v7 · 23 chi tiết
- Tháo: b0, b1, b2, b3, b4, b5, x0, x1, x2, x3, i0, i1 → xbracket, iobracket, backplate → power → pcb → pads → heatsink → fan0, fan1, fan2 → shroud
- Bụi: — · Bẩn bám: shroud, backplate
- Lỗi: power · Thao tác: power / tape 2
- Dây theo cấu hình: 5 · color
- Biến thể hỏng UDM: power / burn, pcb / joint
- Sơn: — · Dán: —
- Lắp: shroud → fan0, fan1, fan2 → heatsink → pads → pcb → power → xbracket, iobracket, backplate → b0, b1, b2, b3, b4, b5, x0, x1, x2, x3, i0, i1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
shroud | Vỏ quạt | fan0, fan1, fan2, heatsink, backplate | — | shroud
fan0 | Quạt làm mát | heatsink | — | fan0
fan1 | Quạt làm mát | heatsink | Kẹt quạt | fan1
fan2 | Quạt làm mát | heatsink | — | fan2
heatsink | Bộ tản nhiệt | pcb, pads | — | heatsink
pads | Miếng dẫn nhiệt | pcb | — | pads
pcb | Bo đồ họa | xbracket, iobracket, power, backplate | VRAM lỗi hình | pcb
power | Đầu cắm nguồn | backplate | Chảy đầu nối | power
xbracket | Giá tản nhiệt | x0, x1, x2, x3 | — | xbracket
iobracket | Giá cổng màn hình | i0, i1 | — | iobracket
backplate | Tấm ốp lưng | b0, b1, b2, b3, b4, b5 | — | backplate
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
b2 | Ốc vít | — | — | b2
b3 | Ốc vít | — | — | b3
b4 | Ốc vít | — | — | b4
b5 | Ốc vít | — | — | b5
x0 | Ốc vít | — | — | x0
x1 | Ốc vít | — | — | x1
x2 | Ốc vít | — | — | x2
x3 | Ốc vít | — | — | x3
i0 | Ốc vít | — | — | i0
i1 | Ốc vít | — | — | i1

## Màn 90 · Ba lô mèo (catpack)

- YPM v7 · 27 chi tiết
- Tháo: can, w0, w1, w2, w3, c0, c1, s0, s1, d0, d1 → window, sidearm, door → cat, fan, pipe, tray, battery → cushion, filter, board, l0, l1 → carrier, locker → frame
- Bụi: cushion · Bẩn bám: —
- Lỗi: battery, board · Thao tác: battery / rotate 0, board / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: battery / bare, fan / relay, board / leds
- Sơn: — · Dán: door
- Lắp: frame → carrier, locker → cushion, filter, board, l0, l1 → cat, fan, pipe, tray, battery → window, sidearm, door → can, w0, w1, w2, w3, c0, c1, s0, s1, d0, d1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
frame | Khung sau | can, window, cat, cushion, fan, filter, carrier, sidearm, pipe, door, tray, battery, board, locker | — | frame
can | Bình nước | — | — | can
window | Cửa sổ tròn | w0, w1, w2, w3 | — | window
w0 | Bu lông | — | — | w0
w1 | Bu lông | — | — | w1
w2 | Bu lông | — | — | w2
w3 | Bu lông | — | — | w3
cat | Mèo cam | window | — | cat
cushion | Đệm mèo | cat | — | cushion
fan | Quạt thông khí | window | Kẹt mô-tơ quạt | fan
filter | Lọc gió | cat | — | filter
carrier | Lồng mèo | window, cat, cushion, fan, filter, c0, c1 | — | carrier
c0 | Bu lông | — | — | c0
c1 | Bu lông | — | — | c1
sidearm | Khung hông | s0, s1 | — | sidearm
s0 | Bu lông trục | — | — | s0
s1 | Bu lông | — | — | s1
pipe | Ống nước | sidearm | — | pipe
door | Cửa tủ | d0, d1 | — | door
d0 | Bu lông | — | — | d0
d1 | Bu lông | — | — | d1
tray | Khay ăn | door | — | tray
battery | Bộ pin | door | Chết cell pin | battery
board | Bo điều khiển | battery, tray | Burnt power trace | board
locker | Hộp đồ ăn | door, tray, battery, board, pipe, l0, l1 | — | locker
l0 | Bu lông | battery | — | l0
l1 | Bu lông | battery | — | l1

## Màn 91 · Cánh tay robot (robotarm)

- YPM v7 · 36 chi tiết
- Tháo: estop, k0, k1, w0, w1, a0, c0, c1, x0, g0, f0, f1 → basecover, shouldercover, elbowcover, fingerL, cablechain → gripper, b0, b1, p0, v0, s0, e0 → psu, shoulderservo, elbowservo, wristservo → forearm → upperarm → tower → t0 → turntable → baseservo → board → base
- Bụi: upperarm · Bẩn bám: base, turntable, tower
- Lỗi: board, psu · Thao tác: board / solder 0, psu / tape 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: psu / burn, board / swap
- Sơn: cablechain · Dán: cablechain
- Lắp: base → board → baseservo → turntable → t0 → tower → upperarm → forearm → psu, shoulderservo, elbowservo, wristservo → gripper, b0, b1, p0, v0, s0, e0 → basecover, shouldercover, elbowcover, fingerL, cablechain → estop, k0, k1, w0, w1, a0, c0, c1, x0, g0, f0, f1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
base | Vỏ đế | basecover, board, psu, baseservo, turntable, tower, estop, cablechain, upperarm, forearm | — | base
basecover | Mặt đế | estop, k0, k1 | — | basecover
estop | Nút dừng khẩn | — | Kẹt nút dừng | estop
board | Bo điều khiển | baseservo, b0, b1 | Cháy IC điều khiển | board
psu | Bộ nguồn | basecover, p0 | Hỏng nguồn | psu
baseservo | Servo đế | turntable, basecover, v0 | — | baseservo
turntable | Mâm xoay | tower, t0 | — | turntable
tower | Giá vai | upperarm, w0, w1 | — | tower
upperarm | Tay đèn trên | forearm, shoulderservo, elbowservo, cablechain | — | upperarm
shoulderservo | Servo vai | shouldercover, s0 | Mòn bánh răng servo | shoulderservo
shouldercover | Nắp khớp vai | c0 | — | shouldercover
elbowservo | Servo khuỷu | elbowcover, e0 | — | elbowservo
elbowcover | Nắp khuỷu | c1 | — | elbowcover
forearm | Cẳng tay | wristservo, elbowservo | — | forearm
wristservo | Servo cổ tay | gripper, x0 | Mòn servo cổ tay | wristservo
gripper | Tay kẹp | fingerL, g0 | — | gripper
fingerL | Ngón kẹp | f0, f1 | — | fingerL
cablechain | Xích dẫn dây | a0 | — | cablechain
k0 | Ốc vít | — | — | k0
k1 | Ốc vít | — | — | k1
b0 | Ốc vít | basecover | — | b0
b1 | Ốc vít | basecover | — | b1
p0 | Ốc vít | basecover | — | p0
v0 | Ốc vít | basecover | — | v0
t0 | Bu lông mâm | tower | — | t0
w0 | Bu lông | — | — | w0
w1 | Bu lông | — | — | w1
a0 | Ốc vít | — | — | a0
c0 | Ốc vít | — | — | c0
s0 | Ốc vít | shouldercover | — | s0
c1 | Ốc vít | — | — | c1
e0 | Ốc vít | elbowcover | — | e0
x0 | Ốc vít | — | — | x0
g0 | Ốc vít | — | — | g0
f0 | Ốc vít | — | — | f0
f1 | Ốc vít | — | — | f1

## Màn 92 · Máy quay dán hình (stickercamcorder)

- YPM v7 · 22 chi tiết
- Tháo: hood, evf, battery, strap, c0, c1, c2, c3, t0, t1, h0 → screen, handle → mic, hinge → side → lensblock, drive → b0, b1 → board → body
- Bụi: — · Bẩn bám: hood, screen, body
- Lỗi: board · Thao tác: board / traces 3
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: board / burn, battery / bare, screen / glitch
- Sơn: side · Dán: side
- Lắp: body → board → b0, b1 → lensblock, drive → side → mic, hinge → screen, handle → hood, evf, battery, strap, c0, c1, c2, c3, t0, t1, h0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
hood | Chụp ống kính | — | — | hood
evf | Kính ngắm | — | — | evf
battery | Bộ pin | — | — | battery
strap | Dây đeo tay | — | — | strap
screen | Màn hình lật | h0 | Nứt màn hình LCD | screen
handle | Nắp trên | t0, t1, evf | — | handle
mic | Micro | handle | — | mic
side | Nắp hông | c0, c1, c2, c3, screen, hinge | — | side
hinge | Bản lề màn hình | screen | Nứt màn hình LCD | hinge
lensblock | Cụm ống kính | side, hood | — | lensblock
drive | Bộ chạy băng | side, hinge | Kẹt bộ chạy băng | drive
board | Bo mạch chính | drive, lensblock, hinge, b0, b1 | Cháy chip hình | board
body | Thân máy ảnh | board, lensblock, drive, battery, evf, strap, handle, mic, hinge, hood | — | body
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
c2 | Ốc vít | — | — | c2
c3 | Ốc vít | — | — | c3
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
h0 | Ốc vít | — | — | h0
b0 | Ốc vít | drive | — | b0
b1 | Ốc vít | drive | — | b1

## Màn 93 · Tàu hỏa đồ chơi (toytrain)

- YPM v7 · 24 chi tiết
- Tháo: stack, dome, lamp, r0, r1, rodL, rodR, pilot → roof, b0, b1, b2, b3 → c0, body → cover, board, speaker, g0, g1 → bat0, bat1, bogie → chassis
- Bụi: cover · Bẩn bám: body, speaker, chassis
- Lỗi: board, bogie · Thao tác: board / tape 0, bogie / traces 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: board / burn, bogie / relay
- Sơn: body · Dán: body
- Lắp: chassis → bat0, bat1, bogie → cover, board, speaker, g0, g1 → c0, body → roof, b0, b1, b2, b3 → stack, dome, lamp, r0, r1, rodL, rodR, pilot

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
stack | Ống khói | — | — | stack
dome | Vòm hơi | — | — | dome
lamp | Đèn pha | — | Hỏng đèn LED pha | lamp
roof | Mái buồng lái | r0, r1 | — | roof
r0 | Ốc vít | — | — | r0
r1 | Ốc vít | — | — | r1
cover | Nắp pin | roof, c0 | — | cover
c0 | Ốc vít | roof | — | c0
bat0 | Pin AA | cover | Pin bị chảy nước | bat0
bat1 | Pin AA | cover | — | bat1
rodL | Thanh nối trái | — | — | rodL
rodR | Thanh nối phải | — | — | rodR
pilot | Gạt đường | — | — | pilot
body | Thân nồi hơi | stack, dome, lamp, roof, b0, b1, b2, b3 | — | body
b0 | Ốc vít | stack, dome, lamp | — | b0
b1 | Ốc vít | stack, dome, lamp | — | b1
b2 | Ốc vít | stack, dome, lamp | — | b2
b3 | Ốc vít | stack, dome, lamp | — | b3
board | Bo âm thanh đèn | body | Cháy chip âm thanh | board
speaker | Loa tiếng tàu | body | — | speaker
bogie | Cụm bánh xe động lực | body, rodL, rodR, board, g0, g1 | Jammed motor gearbox | bogie
g0 | Ốc vít | body | — | g0
g1 | Ốc vít | body | — | g1
chassis | Khung máy | body, board, speaker, bogie, bat0, bat1, cover, pilot | — | chassis

## Màn 94 · Đài karaoke mini (karaokeradio)

- YPM v7 · 21 chi tiết
- Tháo: f0, f1, dial, knob, antenna, h0, h1, mic0, mic1 → f2, f3, handle → front → speaker, tuner, batts, b0, b1 → jacks → board → case
- Bụi: mic0, speaker · Bẩn bám: case
- Lỗi: board · Thao tác: board / solder 2
- Dây theo cấu hình: 4 · color
- Biến thể hỏng UDM: board / burn, jacks / cut, tuner / tuner
- Sơn: front · Dán: front
- Lắp: case → board → jacks → speaker, tuner, batts, b0, b1 → front → f2, f3, handle → f0, f1, dial, knob, antenna, h0, h1, mic0, mic1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
case | Vỏ đài | front, speaker, tuner, batts, jacks, board | — | case
front | Mặt trước | dial, knob, antenna, f0, f1, f2, f3 | — | front
f0 | Ốc vít | — | — | f0
f1 | Ốc vít | — | — | f1
f2 | Ốc vít | dial | — | f2
f3 | Ốc vít | dial | — | f3
dial | Ô mặt số | — | — | dial
knob | Núm dò đài | — | — | knob
antenna | Ăng-ten kéo dài | — | — | antenna
handle | Quai xách | h0, h1 | — | handle
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
mic0 | Micro đồ chơi | — | — | mic0
mic1 | Micro đồ chơi | — | Hỏng đầu thu | mic1
speaker | Loa | front | Rách màng loa | speaker
tuner | Tụ chỉnh kênh | front, knob | Kẹt tụ dò đài | tuner
batts | Khay pin | front | — | batts
jacks | Bo cổng micro | front, speaker, mic0, mic1 | — | jacks
board | Bo mạch chính | speaker, tuner, batts, jacks, b0, b1 | Cháy IC khuếch đại | board
b0 | Ốc vít | front | — | b0
b1 | Ốc vít | front | — | b1

## Màn 95 · Xe thám hiểm (marsrover)

- YPM v7 · 26 chi tiết
- Tháo: wl0, wl1, wl2, wr0, wr1, wr2, pl0, pr0, head, dish, a0, a1, d0, d2, d3 → legL, legR, mast, arm, d1 → deck → battery, b0, b1 → board → body
- Bụi: dish · Bẩn bám: body, wr0, deck
- Lỗi: head, battery, board · Thao tác: —
- Dây theo cấu hình: 6 · color
- Biến thể hỏng UDM: head / pop, battery / bare, board / leds
- Sơn: body · Dán: —
- Lắp: body → board → battery, b0, b1 → deck → legL, legR, mast, arm, d1 → wl0, wl1, wl2, wr0, wr1, wr2, pl0, pr0, head, dish, a0, a1, d0, d2, d3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
body | Thân xe | deck, battery, board, legL, legR, arm | — | body
wl0 | Bánh xe | — | — | wl0
wl1 | Bánh xe | — | — | wl1
wl2 | Bánh xe | — | — | wl2
wr0 | Bánh xe | — | — | wr0
wr1 | Bánh xe | — | — | wr1
wr2 | Bánh xe | — | — | wr2
legL | Càng treo trái | wl0, wl1, wl2, pl0 | — | legL
legR | Càng treo phải | wr0, wr1, wr2, pr0 | — | legR
pl0 | Ốc vít | — | — | pl0
pr0 | Ốc vít | — | — | pr0
head | Camera trên cột | — | Dead camera board | head
mast | Cột camera | head | — | mast
dish | Chảo ăng-ten | — | — | dish
arm | Cánh tay robot | a0, a1 | — | arm
a0 | Ốc vít | — | — | a0
a1 | Ốc vít | — | — | a1
deck | Tấm pin mặt trời | mast, dish, d0, d1, d2, d3 | — | deck
d0 | Ốc vít | — | — | d0
d1 | Ốc vít | head | — | d1
d2 | Ốc vít | — | — | d2
d3 | Ốc vít | — | — | d3
battery | Bộ pin | deck | Phồng pin | battery
board | Bo mạch chính | b0, b1, deck | Fried motor driver | board
b0 | Ốc vít | deck | — | b0
b1 | Ốc vít | deck | — | b1

## Màn 96 · Máy khoan bàn (drillpress)

- YPM v7 · 30 chi tiết
- Tháo: vise, guard, stop, b0, b1, k0, k1, c0, c1, f0, s0, t0, p0 → beltcover, chuck, handle, switch → belt, lamp, m0, m1 → pulleyS, pulleyM → motor, quill → mount → head → table → column → base
- Bụi: head, motor · Bẩn bám: base, column, table
- Lỗi: quill, chuck · Thao tác: quill / traces 0, chuck / traces 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: quill / gunk, chuck / gunk
- Sơn: beltcover · Dán: beltcover
- Lắp: base → column → table → head → mount → motor, quill → pulleyS, pulleyM → belt, lamp, m0, m1 → beltcover, chuck, handle, switch → vise, guard, stop, b0, b1, k0, k1, c0, c1, f0, s0, t0, p0

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
base | Tấm đế | column, table | — | base
column | Trụ máy | p0, table, head | — | column
table | Bàn đặt phôi | t0, vise, head | — | table
vise | Ê-tô | — | — | vise
head | Đầu máy | c0, c1, quill, mount, lamp, switch, stop, pulleyS, handle | — | head
beltcover | Nắp dây đai | b0, b1 | — | beltcover
belt | Dây curoa | beltcover | Nứt dây curoa | belt
pulleyS | Puli trục chính | belt | — | pulleyS
pulleyM | Puli mô tơ | belt | — | pulleyM
motor | Mô tơ | pulleyM, m0, m1 | Cháy cuộn dây | motor
mount | Giá mô tơ | motor, k0, k1 | — | mount
quill | Trục chính | chuck, handle, pulleyS | Mòn bạc đạn | quill
chuck | Đầu kẹp mũi khoan | guard, vise, stop | Kẹt ngàm | chuck
guard | Tấm chắn đầu khoan | — | — | guard
handle | Tay quay | f0 | — | handle
stop | Cữ độ sâu | — | — | stop
switch | Hộp công tắc | s0 | Hỏng công tắc | switch
lamp | Đèn chiếu | handle | Cháy bóng đèn | lamp
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
m0 | Bu lông | beltcover | — | m0
m1 | Bu lông | beltcover | — | m1
k0 | Bu lông | — | — | k0
k1 | Bu lông | — | — | k1
c0 | Bu lông | — | — | c0
c1 | Bu lông | — | — | c1
f0 | Ốc vít | — | — | f0
s0 | Ốc vít | — | — | s0
t0 | Bu lông | — | — | t0
p0 | Bu lông | — | — | p0

## Màn 97 · Máy gacha (gachapon)

- YPM v7 · 24 chi tiết
- Tháo: lid, crank, c0, c1, flap, p0, p1, p2, p3 → dome, coinplate → capsules, panel → wheel, speaker, mech, h0, h1 → chute, battery → b0, b1 → board → body
- Bụi: panel · Bẩn bám: wheel, chute, body
- Lỗi: mech, battery, board · Thao tác: mech / traces 0, battery / tape 0, board / tape 0
- Dây theo cấu hình: 6 · color
- Biến thể hỏng UDM: battery / corrode, board / burn, mech / stuck
- Sơn: — · Dán: —
- Lắp: body → board → b0, b1 → chute, battery → wheel, speaker, mech, h0, h1 → capsules, panel → dome, coinplate → lid, crank, c0, c1, flap, p0, p1, p2, p3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
lid | Nắp vòm | — | — | lid
dome | Vòm kính | lid | — | dome
capsules | Trứng đồ chơi | dome | — | capsules
wheel | Bánh quay | capsules | — | wheel
crank | Tay quay | — | — | crank
coinplate | Mặt khe xu | c0, c1 | — | coinplate
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
flap | Nắp cửa lấy quà | — | — | flap
panel | Mặt trước | crank, coinplate, flap, p0, p1, p2, p3 | — | panel
p0 | Ốc vít | — | — | p0
p1 | Ốc vít | — | — | p1
p2 | Ốc vít | — | — | p2
p3 | Ốc vít | — | — | p3
speaker | Loa | panel | — | speaker
mech | Bộ nhận xu | panel | — | mech
chute | Máng trứng | panel, mech, h0, h1 | — | chute
h0 | Ốc vít | panel | — | h0
h1 | Ốc vít | panel | — | h1
battery | Hộp pin | mech | Corroded battery box | battery
board | Bo nhạc | chute, mech, b0, b1 | Cháy chip âm thanh | board
b0 | Ốc vít | chute, mech | — | b0
b1 | Ốc vít | chute, mech | — | b1
body | Thân tủ | panel, speaker, mech, chute, battery, board, wheel | — | body

## Màn 98 · Bàn trộn âm thanh (mixingdesk)

- YPM v7 · 31 chi tiết
- Tháo: knobs, faders, t0, t1, t2, t3, b0, b1, c0, c1, c2, c3, j0, j1 → bridge, cheekL, cheekR, jack → armrest → top → stripA, stripB, master, faderboard → m0, m1, p0, p1 → mainboard, psu → chassis
- Bụi: knobs · Bẩn bám: chassis, top, cheekR
- Lỗi: mainboard, psu · Thao tác: mainboard / solder 0, psu / tape 0
- Dây theo cấu hình: 6 · symbol
- Biến thể hỏng UDM: psu / burn, jack / swap, mainboard / leds
- Sơn: jack · Dán: jack
- Lắp: chassis → mainboard, psu → m0, m1, p0, p1 → stripA, stripB, master, faderboard → top → armrest → bridge, cheekL, cheekR, jack → knobs, faders, t0, t1, t2, t3, b0, b1, c0, c1, c2, c3, j0, j1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
chassis | Khung máy | top, mainboard, psu, jack, cheekL, cheekR | — | chassis
top | Mặt trên | knobs, faders, bridge, armrest, t0, t1, t2, t3 | — | top
knobs | Nắp núm vặn | — | — | knobs
faders | Nắp cần gạt | — | — | faders
bridge | Giá đồng hồ đo | b0, b1 | — | bridge
armrest | Tựa tay đệm | cheekL, cheekR | — | armrest
cheekL | Ốp hông trái | c0, c1 | — | cheekL
cheekR | Ốp hông phải | c2, c3 | — | cheekR
jack | Bảng giắc cắm | j0, j1 | — | jack
stripA | Bo kênh 1–4 | top | — | stripA
stripB | Bo kênh 5–8 | top | — | stripB
master | Bo tổng | top | — | master
faderboard | Bo cần gạt | top | Rè fader | faderboard
mainboard | Bo trộn chính | stripA, stripB, master, faderboard, m0, m1 | Chết op-amp | mainboard
psu | Bộ nguồn | stripA, stripB, master, jack, p0, p1 | Đứt cầu chì nguồn | psu
t0 | Ốc vít | — | — | t0
t1 | Ốc vít | — | — | t1
t2 | Ốc vít | — | — | t2
t3 | Ốc vít | — | — | t3
b0 | Ốc vít | — | — | b0
b1 | Ốc vít | — | — | b1
c0 | Ốc vít | — | — | c0
c1 | Ốc vít | — | — | c1
c2 | Ốc vít | — | — | c2
c3 | Ốc vít | — | — | c3
j0 | Ốc vít | — | — | j0
j1 | Ốc vít | — | — | j1
m0 | Ốc vít | top, stripA, stripB, master | — | m0
m1 | Ốc vít | top, stripA, stripB, master | — | m1
p0 | Ốc vít | top, stripA, stripB, master | — | p0
p1 | Ốc vít | top, stripA, stripB, master | — | p1

## Màn 99 · Máy làm sữa đậu (soymilkmaker)

- YPM v7 · 23 chi tiết
- Tháo: jug, panel, h0, h1 → filtercup, probe, handle, k0, k1 → heater, t0, t1, n0 → blade, topcover → fan, board, socket → powerboard, m0, m1 → motor → headbase
- Bụi: topcover · Bẩn bám: headbase
- Lỗi: powerboard · Thao tác: powerboard / solder 1
- Dây theo cấu hình: 4 · symbol
- Biến thể hỏng UDM: powerboard / gunk, socket / burn
- Sơn: jug · Dán: jug
- Lắp: headbase → motor → powerboard, m0, m1 → fan, board, socket → blade, topcover → heater, t0, t1, n0 → filtercup, probe, handle, k0, k1 → jug, panel, h0, h1

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
jug | Cối đựng | — | — | jug
filtercup | Cốc lọc | jug | Rách lưới | filtercup
blade | Lưỡi dao xay | filtercup, n0 | Cháy dây nhiệt | blade
heater | Cuộn dây nhiệt | jug, k0, k1 | Cháy dây nhiệt | heater
probe | Que đo nhiệt | jug | Hỏng que cảm biến nhiệt | probe
headbase | Đế đầu máy | motor, board, powerboard, socket, heater, probe, blade, jug | — | headbase
motor | Mô tơ | fan, m0, m1 | Mòn chổi than mô-tơ | motor
fan | Quạt mô tơ | topcover | — | fan
board | Bo điều khiển | topcover, panel | Hỏng chip điều khiển | board
powerboard | Bo nguồn | topcover, socket | Kẹt rơ-le | powerboard
socket | Ổ cắm nguồn | topcover | Cháy chân ổ cắm | socket
topcover | Nắp trên | panel, handle, t0, t1 | — | topcover
panel | Bảng điều khiển | — | — | panel
handle | Quai xách | h0, h1 | — | handle
h0 | Ốc vít | — | — | h0
h1 | Ốc vít | — | — | h1
t0 | Ốc vít | handle | — | t0
t1 | Ốc vít | handle | — | t1
m0 | Ốc vít | fan | — | m0
m1 | Ốc vít | fan | — | m1
k0 | Ốc vít | jug | — | k0
k1 | Ốc vít | jug | — | k1
n0 | Đai ốc | filtercup | — | n0

## Màn 100 · Robot lên dây cót (clockworkrobot)

- YPM v7 · 27 chi tiết
- Tháo: hose, b0, b1, key, k0, k1, k2, k3, g0, g1, f0, f1, f2, f3 → boiler, goggles, chest → back, head, gears → engine, spring, armL, armR, legL, legR → frame
- Bụi: head · Bẩn bám: —
- Lỗi: engine, goggles · Thao tác: engine / rotate 0, goggles / rotate 1
- Dây theo cấu hình: 3 · color
- Biến thể hỏng UDM: engine / water, hose / tangle, boiler / scale, goggles / leds
- Sơn: — · Dán: chest
- Lắp: frame → engine, spring, armL, armR, legL, legR → back, head, gears → boiler, goggles, chest → hose, b0, b1, key, k0, k1, k2, k3, g0, g1, f0, f1, f2, f3

Mã | Linh kiện | Tháo sau | Lỗi có thể gặp | Nút model
---|---|---|---|---
hose | Ống hơi | — | — | hose
boiler | Nồi hơi | hose, b0, b1 | — | boiler
b0 | Bu lông | — | — | b0
b1 | Bu lông | — | — | b1
key | Chìa lên dây cót | — | — | key
back | Tấm lưng | boiler, key, hose, k0, k1, k2, k3 | — | back
k0 | Ốc vít | — | — | k0
k1 | Ốc vít | — | — | k1
k2 | Ốc vít | — | — | k2
k3 | Ốc vít | — | — | k3
engine | Động cơ piston | back | Leaking piston seals | engine
spring | Hộp dây cót | back, key | Snapped mainspring | spring
goggles | Mắt đeo kính | g0, g1 | Dead eye lamps | goggles
g0 | Ốc vít | — | — | g0
g1 | Ốc vít | — | — | g1
head | Mũ | goggles | — | head
chest | Giáp ngực | f0, f1, f2, f3 | — | chest
f0 | Ốc vít | — | — | f0
f1 | Ốc vít | — | — | f1
f2 | Ốc vít | — | — | f2
f3 | Ốc vít | — | — | f3
gears | Bộ bánh răng | chest | — | gears
armL | Tay trái | back | — | armL
armR | Tay phải | back | — | armR
legL | Chân trái | back | — | legL
legR | Chân phải | back | — | legR
frame | Khung vách ngăn | chest, back, gears, engine, spring, head, armL, armR, legL, legR | — | frame

## Dữ liệu hỏng bổ sung

Các tệp UDM1 sau có thông tin hỏng riêng nhưng không có mã trùng với bộ 100 thiết bị kể trên. Không tính thành màn bổ sung.

- arcadestick · board / joint
- astrohelmet · headset / tangle, lampL / cut, comm / tuner
- bartop · monitor / glitch, psu / burn, board / cut, coindoor / stuck
- bluraydvd · vfd / glitch, karaoke / pop, mainboard / leds
- breadmaker · pan / scratch, heater / burn, motor / burn, cord / fray
- caferacer · lamp / burn, coils / tangle, battery / bare, engine / relay
- chopsaw · disc / gunk, cord / fray, motor / relay
- clawmachine · leds / pop, board / burn, motor / swap
- clearcassette · board / joint, head / joint, battery / bare
- clearmonitor · main / burn, led / cut, panel / glitch
- coffeegrinder · safety / burn, board / joint
- compressor · motor / burn, pump / gunk, head / burn, cord / tangle, pswitch / swap
- deskfan · motor / burn, cord / tangle, capacitor / swap, switch / stuck
- drumcooker · heater / burn, pot / gunk, switch / cut, cord / tangle
- dryer · idler / gunk, motor / gunk, ctrl / leds
- electricgrill · board / burn, controller / pop
- espresso · gauge / gunk, boiler / relay, board / leds
- featurephone · lcd / glitch, keypad / stuck
- fieldcom · keypad / stuck, mainboard / tuner
- generator · mounts / torn, starter / tangle, engine / relay
- guitaramp · chassis / burn, jackpanel / swap
- inductionslim · board / burn, ctrl / stuck
- ipcam360 · ledring / pop, usb / fray
- kidphone · lcd / glitch, keypad / stuck
- massagegun · driver / burn, display / glitch, motor / relay
- mecharouter · board / leds, fan / relay
- miniwasher · tub / water, pulley / gunk, timer / stuck, motor / relay
- motorengine · crankL / crack, cylinder / scratch, sparkcap / tangle, stator / bare, kickstarter / relay
- mower · motorL / burn, board / water, rain / cut, ctrl / glitch
- musicbox · barrel / gunk, board / cut
- oldlamp · bulb / joint
- organ · mainboard / burn, powerboard / burn, contactL / cut, lcd / glitch
- photobooth · flash / pop, board / burn, printer / gunk
- pressurewasher · unloader / gunk, pumphead / gunk, motor / burn, hose / tangle, cord / fray
- propplane · battery / bare, panel / leds
- rainbowcam · flashboard / burn, flex / fray
- rangehood · fanwheel / crack, wiring / swap, motor / relay
- retroconsole · abxy / gunk, membrane / cut, screen / glitch
- satellite · battery / bulge, wheel / relay, board / leds, dish / corrode
- sewingmini · board / burn, spool / tangle, motor / relay
- slimtower · board / joint, antennas / tangle
- smartlock · mainboard / corrode, keyboard / stuck
- tapeconsole · board / pop, capmotor / relay, lampL / leds
- toasteroven · elemTop / burn, elemBot / crack, thermo / relay, knobFunc / stuck
- turntable · belt / torn, motor / gunk, board / pop, preamp / cut
- usbmic · board / pop, jack / fray, cable / tangle
- walkietalkie · batt / leak, board / tuner
- waterheater · thermo / gunk
- waterpump · motor / burn, cord / fray, rotor / relay
- welder · fan / gunk, cord / tangle, transformer / swap
- y2kcdplayer · —
- y2kclearphone · board / pop
- y2kdigicam · board / joint
- y2kdualscreen · board / joint
- y2kjukebox · selector / stuck, crown / leds, changer / relay
- y2kjukecabinet · amp / burn
- y2kjukechanger · relay / burn
- y2kjukeselector · board / pop
- y2kkeyboard · board / corrode
- y2klavalamp · board / burn
- y2kmonitor · powerBoard / burn
- y2kmp3 · board / burn
- y2kpurikura · camera / pop, board / burn
- yellowboombox · batts / bare, board / tuner