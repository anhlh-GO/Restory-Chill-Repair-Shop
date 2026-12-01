# Restory: Chill Repair Shop — Hướng dẫn reskin bằng ChatGPT

Tài liệu này mô tả toàn bộ game, chốt phong cách mới, liệt kê **mọi ảnh cần vẽ** kèm **prompt dán thẳng vào ChatGPT** và **tên file phải lưu**. Bạn vẽ xong, bỏ ảnh vào `reskin/inbox/`. Sau đó tôi chạy `node reskin/check.mjs` để kiểm tra, tối ưu ảnh và thay vào game.

Ảnh chụp game hiện tại (để so sánh, hoặc upload cho ChatGPT làm tham chiếu bố cục) nằm ở `reskin/_ref/`.

---

## 1. Tổng quan game

**Thể loại:** game sửa đồ điện tử thư giãn, màn hình dọc, mobile. Không có thua. 1 level = 1 khách hàng.

**Vòng chơi 1 level:**

| Bước | Cảnh | Hiện tại vẽ bằng | Reskin được bằng ảnh? |
|---|---|---|---|
| 1. Khách vào tiệm, kể chuyện | **Quầy** (`scenes/counter.ts`): tường trên, cửa sổ nhìn ra phố, khách (bán thân), quầy gỗ 3D, hộp thoại | Canvas 2D + quầy 3D | ✅ Nhân vật, phố, tường, hộp thoại, nút |
| 2. Mở hộp | **Bàn làm việc** (`scenes/bench.ts`): thảm cắt xanh, hộp carton, dụng cụ | 3D (Three.js) | ⚠️ Chỉ thay texture gỗ/thảm, HUD |
| 3–6. Tháo, sửa, lau, lắp | Bàn + minigame (mạch điện, hàn, bóc màng, thổi bụi…) | 3D + Canvas | ❌ Giữ nguyên (gameplay cần rõ ràng) |
| 7. Trả đồ, khách thử, trả tiền | Quầy: khách **cầm** món đồ, hóa đơn PAID | Canvas | ✅ Tư thế "hold", hóa đơn |
| Giữa 2 ngày | **Daybreak**: mặt tiền tiệm 3D, lịch ngày, cửa cuốn | 3D | ⚠️ Giai đoạn 2 |
| Meta | **Cải tạo tiệm** (22 nâng cấp mặt tiền 3D), **Bộ sưu tập** (kệ, album, kỷ vật), **Cài đặt**, **Kết quả** | 3D + Canvas | ✅ UI, icon, nền bộ sưu tập |

**Nội dung:** 18 khách quen, 20 thiết bị, 35 level (chương 1: ngày 1–15, chương 2: ngày 16–30 khách cũ quay lại), 22 nâng cấp mặt tiền trong 6 giai đoạn, 4 album, 9 kỷ vật.

**Điều quan trọng về kỹ thuật:** game hiện **không có một file ảnh nào**: mọi thứ được vẽ bằng code (Canvas 2D + Three.js). Vì vậy reskin = tôi thay các hàm vẽ bằng ảnh của bạn, **giữ code vẽ cũ làm dự phòng** khi thiếu ảnh. Bạn có thể giao ảnh dần, thiếu cái nào game vẫn chạy với bản cũ.

**Những thứ giữ nguyên bằng 3D/code:** 20 thiết bị và linh kiện, dụng cụ, minigame. Chúng đã có kiểu "đồ chơi 3D bo tròn", hợp với phong cách mới; tôi sẽ chỉnh ánh sáng/màu cho ấm hơn để khớp.

---

## 2. Phong cách mới (Style bible)

**Thế giới:** một khu phố hoạt hình nơi **con vật, trái cây, hoa** được nhân hóa sống cùng nhau. Tiệm sửa đồ là một góc phố ấm cúng.

**Phong cách hình ảnh (dùng cho MỌI ảnh):**

- Bán hiện thực, kiểu render 3D như phim hoạt hình 3D chiếu rạp.
- Chi tiết lông, tóc, sợi vải cao. Vỏ trái cây có lỗ chân lông, hạt, độ bóng thật.
- Ánh sáng mềm, ấm, đèn chính từ trên bên trái, có viền sáng nhẹ (rim light), đổ bóng mềm.
- Tỉ lệ chibi nhẹ: **đầu to (~40% chiều cao phần nhìn thấy), mắt rất to long lanh có điểm sáng lớn**, thân nhỏ.
- Màu ấm, pastel bão hòa vừa phải. Không viền đen, không chữ, không watermark.

**Bảng màu UI:** gỗ mật ong (#C9874A), kem (#FBF2DC), xanh bạc hà (#7CCFA0), cam đào (#FFA94D), nâu sô-cô-la cho chữ (#3B2A1E). Nút bo tròn dày như kẹo/đồ chơi, có độ nổi 3D nhẹ.

### Khối STYLE (dán vào cuối MỌI prompt)

```
STYLE: high-end stylized 3D animated feature film render, semi-realistic, soft global illumination,
warm soft key light from the upper left, gentle warm rim light, soft contact shadows, subsurface
scattering, highly detailed fur / hair / fabric fibers, light chibi proportions: big head (about 40%
of the visible height), very large glossy sparkling eyes with big catchlights, small body, cute and
friendly, warm cozy pastel palette. No outlines, no text, no letters, no watermark, no logo.
```

> Không ghi tên hãng phim hay nhân vật có bản quyền vào prompt. Prompt trên mô tả phong cách chung là đủ.

---

## 3. Quy trình làm với ChatGPT

1. **Mỗi nhân vật dùng 1 cuộc chat riêng.** Ảnh đầu tiên luôn là **ảnh tham chiếu** (`char_<id>_ref.png`).
2. Khi đã ưng ảnh tham chiếu, **trong cùng cuộc chat đó**, gửi từng prompt trạng thái (idle, happy, …). Nếu chat bị "trôi" phong cách, mở chat mới, **upload lại file `_ref`** rồi dán prompt trạng thái.
3. Chọn khung ảnh **dọc 2:3 (1024×1536)** cho nhân vật, **vuông (1024×1024)** cho icon/nền phố, **ngang 3:2 (1536×1024)** cho nút/logo. Đây đúng là 3 kích thước ChatGPT xuất được, nên ảnh tải về dùng thẳng, không cần co/cắt.
   Mỗi prompt kết thúc bằng một dòng **OUTPUT** chốt kích thước và nền (bản ghép sẵn đầy đủ cho từng file nằm trong `Restory_Reskin_Tracker.xlsx`):
   ```
   OUTPUT: exactly <W>x<H> pixels (<portrait 2:3 | square 1:1 | landscape 3:2>), PNG file,
   <fully transparent background with a real alpha channel (no checkerboard pattern, no white or
   colored background) | full opaque background filling the whole image>. <Keep exactly the framing
   described in FRAME | Keep the whole subject inside the frame>; do not add borders, padding or extra canvas.
   ```
4. **Nền trong suốt** cho nhân vật, UI và icon: thêm câu `transparent background, PNG with real alpha channel`.
   - Nếu ChatGPT vẽ **nền ca-rô giả** (ô xám trắng in vào ảnh) hoặc không ra nền trong: yêu cầu lại `solid flat pure magenta #FF00FF background, nothing else`. Tôi sẽ tự tách nền. (Không dùng nền trắng vì thỏ, gấu trúc và đồ kem sẽ bị ăn mất viền.)
5. **Ảnh đính kèm:** cột "Ảnh đính kèm cho ChatGPT" trong `Restory_Reskin_Tracker.xlsx` ghi đường dẫn các ảnh cần upload kèm prompt, và đầu prompt có dòng `ATTACHED:` giải thích cho ChatGPT từng ảnh dùng để làm gì. Có 2 loại:
   - Ảnh chụp game cũ trong `reskin/_ref/`: chỉ để ChatGPT hiểu bố cục và vị trí, không bắt chước nét vẽ cũ.
   - Ảnh bạn đã làm trước trong `reskin/inbox/` (ví dụ `char_kai_ref.png`, `bg_street_noon.png`, `ui_panel.png`, `ui_btn_green.png`, `icon_coin.png`): để giữ đồng nhất. Cột "Ghi chú" ghi rõ ảnh nào phải làm trước.
6. Tải về dạng **PNG**, lưu đúng đường dẫn ở cột "Vị trí lưu file", tức `restory/reskin/inbox/<tên file>`.
7. Báo tôi. Tôi chạy `node reskin/check.mjs`, sửa/nén ảnh, gắn vào game và gửi ảnh chụp kết quả.

**Mẹo giữ đồng nhất nhân vật:** luôn nhắc lại `same character as the reference image: identical species, colors, outfit, accessories, proportions, art style, lighting and camera framing. Change ONLY the expression and arms.`

---

## 4. Nhân vật (18 khách)

### 4.1 Khung hình chung cho ảnh nhân vật (rất quan trọng)

Game vẽ khách **bán thân** đứng sau quầy, nhìn từ ngang tầm mắt:

- Ảnh dọc **1024×1536**, nền trong suốt.
- Nhân vật **ở giữa ảnh, nhìn thẳng ra trước (hơi nghiêng 3/4 cũng được)**, cắt ở **ngang eo**. Eo chạm **mép dưới** ảnh.
- Đỉnh đầu (kể cả tai, lá, mũ) cách mép trên khoảng **4–6%**. Không bị cắt mất phần nào ngoài phần dưới eo.
- **Mọi trạng thái của cùng một nhân vật phải cùng khoảng cách camera và cùng kích thước đầu**, kể cả khi giơ tay. Tay giơ cao phải nằm gọn trong khung.
- **~15% dưới cùng của ảnh sẽ bị quầy che.** Đừng đặt thứ quan trọng ở đó.

Dán đoạn FRAME này vào mọi prompt nhân vật:

```
FRAME: vertical 2:3 image (1024x1536), transparent background, PNG with real alpha channel.
Waist-up bust of ONE character, centered, facing the viewer (slight 3/4 turn is fine), cut at the
waist exactly at the bottom edge of the image. Top of the head (including ears / leaves / hat) about
5% below the top edge. Nothing cropped except below the waist. No props, no counter, no floor.
```

### 4.2 Danh sách trạng thái (state)

| State | Ưu tiên | Mô tả | Dùng khi (pose / expr trong code) |
|---|---|---|---|
| `idle` | P1 | Bình thường, mỉm cười nhẹ, tay buông xuống | `idle` + `neutral`; mặc định |
| `happy` | P1 | Cười tươi, vẫy tay chào | `wave`, `happy`, `grin` |
| `sad` | P1 | Buồn/ngại, hai tay đan trước bụng | `sad`, `shy` |
| `surprised` | P1 | Ngạc nhiên, mắt mở to, ngón tay chạm cằm | `surprised`, `think` |
| `hold` | P1 | Hai tay đưa ra trước ngực như đang **cầm** đồ (tay **trống**, game vẽ món đồ vào) | Lúc nhận lại đồ và thử đồ |
| `cheer` | P2 | Mừng rỡ, hai tay giơ cao | `cheer`, `laugh` (thiếu → dùng `happy`) |
| `annoyed` | P2 | Bực bội, phồng má, khoanh tay | `cross`, `annoyed` (thiếu → `sad`) |
| `wink` | P2 | Nháy mắt, giơ tay chữ V | `wink`, `peace`, `rock` (thiếu → `happy`) |

Khi khách nói, game tự nhún nhẹ và thở, nên không cần vẽ khẩu hình.

### 4.3 Prompt trạng thái (dùng chung cho cả 18 nhân vật)

Sau khi có ảnh `_ref`, gửi lần lượt (mỗi lần 1 prompt). Mỗi prompt = dòng mở đầu + STATE + FRAME + STYLE.

Dòng mở đầu (luôn có):
```
Same character as the reference image: identical species, colors, outfit, accessories, proportions,
art style, lighting and camera framing. Change ONLY the facial expression and the arms as described.
```

| File | STATE (dán sau dòng mở đầu) |
|---|---|
| `char_<id>_idle.png` | `STATE: calm and friendly, soft closed-mouth smile, relaxed eyes looking at the viewer, both arms hanging relaxed at the sides, hands below the bottom edge.` |
| `char_<id>_happy.png` | `STATE: big happy open-mouth smile, sparkling eyes, waving hello with the hand on the viewer's right raised beside the head, palm open toward the viewer; the other arm relaxed.` |
| `char_<id>_sad.png` | `STATE: sad and a little shy, eyebrows tilted up, small frown, glossy teary eyes, ears / leaves / hair drooping, both hands clasped together in front of the belly.` |
| `char_<id>_surprised.png` | `STATE: surprised and curious, eyes wide open, small round "o" mouth, eyebrows raised high, the hand on the viewer's right with the index finger touching the chin.` |
| `char_<id>_hold.png` | `STATE: gentle happy smile, looking slightly down, both hands held forward in front of the chest at the same height, fingers curled as if carefully holding a small object between them, but the hands are EMPTY (nothing in them). The two hands are about 35% of the image width apart, at about 72% of the image height.` |
| `char_<id>_cheer.png` | `STATE: overjoyed, eyes closed in happy arcs, wide open smile, both arms raised high above the head in celebration, hands fully inside the frame.` |
| `char_<id>_annoyed.png` | `STATE: annoyed pout, one eyebrow lowered, cheeks puffed, eyes half-lidded looking sideways, arms crossed over the chest.` |
| `char_<id>_wink.png` | `STATE: playful wink (one eye closed), cheeky grin, the hand on the viewer's right raised next to the face making a peace sign (V with two fingers).` |

### 4.4 Dàn nhân vật

Giữ nguyên tên, tính cách, lời thoại và màu nhận diện (màu thẻ tên) của từng khách; chỉ đổi ngoại hình. Gia đình cùng loài: **Bà Sáu và Nhi là gấu**.

| id | Tên | Hiện tại | Nhân vật mới | Màu chủ đạo |
|---|---|---|---|---|
| `kai` | Kai | Teen, tóc dựng nhuộm xanh chuối, hoodie tím, nuôi corgi Mochi | **Cáo đỏ teen** | tím + vàng chanh |
| `bin` | Bin | Bé 8 tuổi, áo vàng, mê game của ông | **Bé quýt** (trái quýt) | cam + vàng |
| `vy` | Vy | Phong cách goth, tóc tết, choker, xưởng đĩa than | **Cô mèo đen goth** | đen + tím mận |
| `hoang` | Ông Hoàng | Ông cụ hói, kính, áo len, nhớ giọng hát của vợ | **Ông rùa già** | nâu + kem |
| `nina` | Nina | Teen tóc đỏ buộc đuôi ngựa, tàn nhang, áo hồng | **Cô dâu tây** | đỏ + hồng |
| `lena` | Lena | Nhà thiết kế tóc bob, áo khoác xanh navy, khuyên tai | **Cô thỏ trắng** | navy + trắng |
| `tuan` | Tuấn | Shipper, áo khoác cam, mũ xanh lá | **Anh sóc giao hàng** | cam + xanh lá |
| `sau` | Bà Sáu | Bà cụ búi tóc bạc, kính, tạp dề, bánh dày | **Bà gấu nâu** | xanh rêu + kem |
| `ken` | DJ Ken | Tóc xoăn, áo khoác đen, dây chuyền, DJ | **Anh dứa DJ** | đen + đỏ hồng |
| `hana` | Hana | Vận động viên chạy bộ, tóc dài, mũ, áo be | **Cô hươu sao chạy bộ** | be + trắng |
| `long` | Thầy Long | HLV quyền anh, râu, áo xanh, còi | **Thầy hổ** | xanh lá + cam |
| `duc` | Đức | Streamer, kính, hoodie xanh dương | **Cậu bơ** (trái bơ) | xanh dương + xanh bơ |
| `bao` | Đầu bếp Bảo | Xe bánh mì, mũ đầu bếp, râu, tạp dề | **Đầu bếp gấu trúc** | trắng + cam |
| `linh` | Linh | Học sinh tóc xoăn, tàn nhang, áo len vàng | **Cô hoa hướng dương** | vàng + kem |
| `ha` | Cô Hà | Cô giáo nghiêm khắc, búi tóc, kính, sơ mi xanh | **Cô cú mèo** | xanh dương + xám |
| `mai` | Mai | Dân văn phòng, đuôi ngựa, son, sơ mi hồng | **Cô đào** (trái đào) | hồng + trắng |
| `nhi` | Nhi | Bé gái, nơ hồng, cháu Bà Sáu | **Bé gấu nâu** | hồng + trắng |
| `tu` | Bác Tư | Ông câu cá đêm, râu, mũ tai bèo | **Bác rái cá** | xanh xám + vàng rơm |

### 4.5 Prompt ảnh tham chiếu từng nhân vật

Mỗi prompt bên dưới = mô tả nhân vật. Khi gửi, dán thêm **FRAME** và **STYLE** ở cuối, và đặt trạng thái `idle` cho ảnh tham chiếu. Lưu là `char_<id>_ref.png`. Nếu ảnh ref đã đạt chuẩn khung hình, bạn có thể lưu thêm một bản y hệt là `char_<id>_idle.png`.

Ảnh ref cũng làm **nền trong suốt**, để nếu đạt chuẩn có thể dùng luôn làm `idle`.

**`char_kai_ref.png` — Kai, cáo đỏ teen**
```
Character design: Kai, a cheeky teenage anthropomorphic red fox boy, about 16. Fluffy orange-red fur
with a cream chest and muzzle, big pointy ears with dark tips, a spiky tuft of head fur dyed lime-yellow
at the tips. Big bright blue-grey eyes, confident lopsided grin. Wears an oversized purple hoodie with
the hood down and white drawstrings. A tiny corgi-shaped keychain clipped to the hoodie. Calm friendly
expression, arms relaxed at the sides.
```

**`char_bin_ref.png` — Bin, bé quýt**
```
Character design: Bin, an energetic 8-year-old boy who is an anthropomorphic mandarin orange. Round
glossy orange peel body-head with realistic peel pores and a soft sheen, two small green leaves and a
short stem on top like a cowlick, big dark brown sparkling eyes, rosy cheeks, gap-tooth smile. Small
cartoon arms with mitten-like hands. Wears a bright yellow T-shirt with a red-orange collar and a small
pixel game-controller print. Calm friendly expression, arms relaxed at the sides.
```

**`char_vy_ref.png` — Vy, mèo đen goth**
```
Character design: Vy, a stylish adult anthropomorphic black cat woman, gentle goth style. Glossy
jet-black fur, long dark head fur in two thick braids tied with small purple bows, large amber-violet
eyes with smoky plum eyeshadow, dark plum lips, tiny silver hoop earrings in her ears. Wears a deep
purple velvet dress with puffed sleeves and lace-up front, a black studded choker and a small silver
cross pendant, black nail polish on her paw fingers. Warm, witty half-smile, arms relaxed at the sides.
```

**`char_hoang_ref.png` — Ông Hoàng, ông rùa già**
```
Character design: Mr. Hoang, a kind elderly anthropomorphic tortoise grandpa, about 75. Wrinkled
olive-green skin, a smooth bald head with a few white wispy eyebrows, round gold-rimmed glasses, warm
gentle brown eyes, soft smile. His patterned brown shell shows behind his shoulders. Wears a cozy brown
knit cardigan over a cream shirt. Calm friendly expression, arms relaxed at the sides.
```

**`char_nina_ref.png` — Nina, cô dâu tây**
```
Character design: Nina, a bubbly teenage girl who is an anthropomorphic strawberry. Glossy red
strawberry body-head with tiny golden seeds that look like freckles on her cheeks, a leafy green
strawberry crown on top shaped like a high ponytail, big green sparkling eyes, pink blush. Small
cartoon arms. Wears a pastel pink oversized T-shirt with a small popcorn print. Calm friendly
expression, arms relaxed at the sides.
```

**`char_lena_ref.png` — Lena, cô thỏ trắng**
```
Character design: Lena, a creative adult anthropomorphic white rabbit woman, a graphic designer.
Soft fluffy white fur, long ears with pale pink insides, head fur styled in a neat chestnut-brown bob,
big hazel eyes with subtle warm eyeshadow, small gold drop earrings on her ears. Wears a navy blue
tailored jacket over a white top, a pencil tucked behind one ear. Calm friendly expression, arms
relaxed at the sides.
```

**`char_tuan_ref.png` — Tuấn, anh sóc giao hàng**
```
Character design: Tuan, a cheerful adult anthropomorphic red squirrel delivery man. Russet-orange fur,
cream belly, tufted ears, a huge fluffy tail curling up behind one shoulder, big dark eyes, friendly
grin. Wears a bright orange delivery jacket over a dark grey shirt and a forest-green cap worn
slightly backwards. Calm friendly expression, arms relaxed at the sides.
```

**`char_sau_ref.png` — Bà Sáu, bà gấu nâu**
```
Character design: Grandma Sau, a warm elderly anthropomorphic brown bear grandmother, about 75. Soft
greying brown fur, silver-white head fur in a neat bun with a wooden hairpin, small round glasses,
kind crinkled eyes, rosy cheeks. Wears a moss-green blouse under a cream apron with a small embroidered
flower. Calm friendly expression, arms relaxed at the sides.
```

**`char_ken_ref.png` — DJ Ken, anh dứa DJ**
```
Character design: DJ Ken, a cool adult man who is an anthropomorphic pineapple. Golden textured
pineapple-skin body-head with realistic diamond pattern, a big spiky green leaf crown styled like
voluminous curly hair, big dark brown eyes, relaxed confident smile, a small gold stud earring. Wears a
black bomber jacket over a hot-pink T-shirt, a gold chain necklace, and over-ear DJ headphones resting
around his neck. Calm friendly expression, arms relaxed at the sides.
```

**`char_hana_ref.png` — Hana, cô hươu sao chạy bộ**
```
Character design: Hana, a sporty adult anthropomorphic sika deer woman, a runner. Warm light-brown fur
with soft white spots, large soft ears, long light-brown head fur in a high ponytail, big brown eyes,
bright energetic smile, slightly flushed cheeks. Wears a beige zip-up running jacket over a white top
and a cream sun visor, a sports smartwatch on her wrist. Calm friendly expression, arms relaxed at the
sides.
```

**`char_long_ref.png` — Thầy Long, thầy hổ**
```
Character design: Coach Long, a strong but kind adult anthropomorphic tiger, a boxing coach, about 50.
Orange fur with black stripes, white muzzle and fluffy white cheek fur like a short beard, broad
shoulders, amber eyes, a confident warm smile. Wears a green track jacket with white stripes over a
white T-shirt and a silver whistle on a cord around his neck. Calm friendly expression, arms relaxed at
the sides.
```

**`char_duc_ref.png` — Đức, cậu bơ**
```
Character design: Duc, a shy teenage boy streamer who is an anthropomorphic avocado. Bumpy dark-green
avocado skin on the back of the head, a smooth light-green face, a tuft of dark leaf-like hair, big
dark eyes behind square black glasses, small nervous smile. Wears a blue hoodie with the hood down and
a gaming headset around his neck. Calm friendly expression, arms relaxed at the sides.
```

**`char_bao_ref.png` — Đầu bếp Bảo, gấu trúc**
```
Character design: Chef Bao, a jolly adult anthropomorphic giant panda, a street-food chef, about 45.
Fluffy black-and-white fur, round belly, small black ears, warm dark eyes in black eye patches, big
friendly grin. Wears a tall white chef hat, a white chef jacket and an orange apron with a small
baguette-sandwich embroidery. Calm friendly expression, arms relaxed at the sides.
```

**`char_linh_ref.png` — Linh, cô hoa hướng dương**
```
Character design: Linh, a studious teenage girl who is an anthropomorphic sunflower. Her face is the
warm brown seed-head center with tiny freckle-like seeds, surrounded by a ring of golden-yellow petals
like curly hair, big brown eyes, hopeful smile. A slim green stem neck. Wears a mustard-yellow knit
cardigan over a cream blouse, a pencil in her hand-pocket. Calm friendly expression, arms relaxed at
the sides.
```

**`char_ha_ref.png` — Cô Hà, cô cú mèo**
```
Character design: Ms. Ha, a strict but caring adult anthropomorphic owl, a schoolteacher. Soft grey
and brown feathers, small feather ear tufts, feather "hair" in a neat bun, huge golden eyes behind
thin rectangular glasses, subtle mauve eyeshadow, small pearl earrings. Wears a crisp light-blue
button-up shirt and a thin gold chain necklace. Composed, slightly stern but kind expression, wings
used as arms with feathered fingers, relaxed at the sides.
```

**`char_mai_ref.png` — Mai, cô đào**
```
Character design: Mai, a busy adult office woman who is an anthropomorphic peach. Soft fuzzy peach
skin from blush-pink to warm yellow, a small leaf and stem on top styled like a high ponytail, big
dark eyes with soft pink eyeshadow, rose-red lipstick, small earrings, bright sparkling smile. Wears a
pink blouse with a white collar, pink nail polish. Calm friendly expression, arms relaxed at the sides.
```

**`char_nhi_ref.png` — Nhi, bé gấu nâu**
```
Character design: Nhi, a sweet 7-year-old anthropomorphic brown bear cub girl, granddaughter of a bear
grandma. Fluffy warm-brown fur, round ears, a big pink bow on one ear, a little dark ponytail tuft,
huge shiny dark eyes, rosy cheeks, gentle smile. Wears a pastel pink T-shirt with a white collar.
Calm friendly expression, arms relaxed at the sides.
```

**`char_tu_ref.png` — Bác Tư, rái cá**
```
Character design: Mr. Tu, a calm elderly anthropomorphic river otter, a night fisherman, about 70.
Sleek dark-brown fur with a grey-white muzzle and long white whiskers like a beard, small round ears,
kind sleepy eyes, quiet smile. Wears a straw-yellow bucket hat, a slate-blue fishing jacket with many
pockets over a cream shirt. Calm friendly expression, arms relaxed at the sides.
```

---

## 5. Bối cảnh

### 5.1 Phố nhìn qua cửa sổ quầy (P1) — 4 ảnh, 1024×1024, KHÔNG cần nền trong

Cửa sổ chiếm phần giữa màn hình, khách đứng trước nó. Game chọn ảnh theo giờ khách đến/về.

Prompt chung (thay `<TIME>`):
```
Background plate for a mobile game. View straight through a big shop window onto a cozy little street
in a town where anthropomorphic animals, fruits and flowers live. Across the street: pastel two- and
three-story shopfronts with round awnings (a bakery shaped with croissant details, a flower shop full
of pots, a tiny noodle stall, a tea house), leafy trees in planters, a bicycle, bunting flags. Eye-level
camera, gentle depth of field (far buildings slightly soft), calm and uncluttered in the CENTER of the
image because a character will stand there. No characters, no window frame, no text, no signs with
letters. <TIME>. Square 1:1 image.
```
+ STYLE (bỏ câu về đầu to/mắt to).

| File | `<TIME>` |
|---|---|
| `bg_street_morning.png` | `Early morning, soft pale-gold sunlight, light blue sky with fluffy clouds, long soft shadows` |
| `bg_street_noon.png` | `Bright midday, clear sky blue, crisp but soft light, cheerful colors` |
| `bg_street_evening.png` | `Golden hour sunset, warm orange-pink sky, shop lights starting to glow, string lights on` |
| `bg_street_night.png` | `Night, deep blue sky with a few stars, warm glowing shop windows, lanterns and string lights, cozy` |

### 5.2 Texture (P2) — 1024×1024, liền mạch (seamless)

Thêm vào cuối mỗi prompt: `Seamless tileable texture, top-down flat view, even lighting, no shadows, no objects, square.`

| File | Prompt |
|---|---|
| `tex_wall_interior.png` | `Cozy shop interior wall: warm honey-colored wooden planks, horizontal, soft wood grain, slightly worn, stylized 3D look.` |
| `tex_counter_wood.png` | `Polished warm caramel wood counter top, smooth grain, slight gloss, stylized 3D look.` |
| `tex_bench_wood.png` | `Workbench wood surface, light oak, a few tiny tool marks, stylized 3D look.` |

### 5.3 Nền bộ sưu tập (P2) — `bg_collection.png`, 1024×1536

```
Background plate for a mobile game collection screen: the cozy back room of a little repair shop in an
animal-and-fruit town. A warm honey-wood wall with a soft cream wallpaper band, a round window with
plants on the sill at the very top, fairy lights along the ceiling. The middle of the image is a calm
empty wall (game shelves will be drawn on top). No objects in the middle, no characters, no text.
Vertical 2:3.
```
+ STYLE.

### 5.4 Mặt tiền cửa hàng & màn nâng cấp tiệm

Xem **mục 6.5** (trang "Cửa tiệm" trong bảng tính): nền trời phía sau tiệm, bề mặt tường / cửa cuốn theo từng giai đoạn, biển hiệu, vật trang trí, UI màn nâng cấp và icon 22 nâng cấp.

---

## 6. UI kit (P2)

Tất cả **nền trong suốt**, **không có chữ** (game tự viết chữ song ngữ lên). Thêm vào cuối mỗi prompt:

```
Game UI asset, isolated on a transparent background (PNG with real alpha), centered, front view,
soft 3D toy-like look with a subtle bevel and soft inner highlight, warm cozy palette, no text,
no letters, no icons unless described, no drop shadow outside the object.
```

Với các khung **9-slice** (co giãn được): `the border thickness is even on all sides, corners identical, the middle area plain and flat so it can be stretched`.

| File | Kích thước | Prompt |
|---|---|---|
| `ui_panel.png` | 1024×1024 | `A rounded-rectangle popup panel: cream paper center (#FBF2DC) inside a thick honey-wood frame (#C9874A) with rounded corners and tiny brass corner studs. 9-slice.` |
| `ui_dialog.png` | 1536×1024 | `A wide rounded dialogue box for subtitles: cream center, soft caramel wooden border, a small leaf sprig decoration at the top-left corner. 9-slice.` |
| `ui_btn_green.png` | 1536×1024 | `A wide pill-shaped candy-like game button, mint green (#7CCFA0) with a darker green bottom edge for 3D depth, glossy highlight on top. Empty, no label. 9-slice horizontally.` |
| `ui_btn_orange.png` | 1536×1024 | `Same button style but peach orange (#FFA94D) with a darker orange bottom edge.` |
| `ui_btn_blue.png` | 1536×1024 | `Same button style but soft sky blue (#6FB7F0) with a darker blue bottom edge.` |
| `ui_btn_gray.png` | 1536×1024 | `Same button style but muted warm grey (disabled state), matte, no gloss.` |
| `ui_btn_round.png` | 1024×1024 | `A round candy-like game button, cream with a caramel rim and darker bottom edge for depth. Empty center.` |
| `ui_hanging_sign.png` | 1536×1024 | `A small wooden hanging sign board on two short ropes from a nail, warm honey wood with rounded corners. Empty face. 9-slice horizontally.` |
| `ui_cash_bar.png` | 1536×1024 | `A horizontal money counter bar: rounded capsule, light mint inner screen, caramel wood rim, a small round coin slot on the left side. Empty. 9-slice horizontally.` |
| `ui_notepad.png` | 1024×1024 | `A small spiral-bound notepad seen from the front, cream lined paper, a cute paw-print doodle in the corner, slightly tilted. Empty lines.` |
| `ui_receipt.png` | 1024×1536 | `A long paper shop receipt with a zigzag torn bottom edge, warm off-white paper, very subtle paper texture. Blank, no text.` |
| `ui_calendar.png` | 1024×1024 | `A small tear-off desk calendar: red-coral top binding with two rings, cream page. Blank page, no numbers.` |
| `ui_badge_broken.png` | 1024×1024 | `A small round alert badge: coral red bubble with a white lightning bolt symbol, glossy.` |
| `ui_badge_dirty.png` | 1024×1024 | `A small round badge: warm orange bubble with three white sparkle stars, glossy.` |
| `ui_paw_pointer.png` (**P1**) | 1024×1024 | `A cute cartoon animal paw pointing with one extended finger (index finger pointing straight UP), soft golden-honey fur, pink paw pads visible, white fluffy cuff at the wrist, like a tutorial pointer cursor.` |
| `ui_shelf_plank.png` | 1536×1024 | `One long horizontal wooden display shelf plank seen from the front, honey wood with two small brass brackets underneath, empty.` |

### 6.1 Icon (P2) — 1024×1024, nền trong

Thêm vào cuối: `Game icon, single object, isolated on a transparent background (PNG with real alpha), centered, chunky soft 3D toy style, glossy, warm colors, no text.`

| File | Prompt |
|---|---|
| `icon_coin.png` | `A shiny gold coin with a small embossed paw print.` |
| `icon_settings.png` | `A rounded cream-and-caramel cog wheel.` |
| `icon_hint.png` | `A glowing yellow light bulb with a tiny leaf on top.` |
| `icon_collection.png` | `An open cardboard box with a little star glowing out of it.` |
| `icon_renovate.png` | `A crossed hammer and paint brush with a wooden handle.` |
| `icon_sound.png` | `A cute speaker with sound waves.` |
| `icon_music.png` | `A pair of musical notes.` |
| `icon_vibrate.png` | `A small phone with vibration lines on both sides.` |
| `icon_close.png` | `A round coral-red button with a white X.` |
| `icon_star.png` | `A plump golden star.` |
| `icon_check.png` | `A round mint-green button with a white check mark.` |
| `icon_lock.png` | `A small brass padlock.` |

### 6.2 Icon kỷ vật, album, khu nội thất (P3) — 1024×1024, nền trong

Cùng đuôi prompt như 6.1.

| File | Prompt (đồ vật) |
|---|---|
| `icon_keep_warmSecret.png` | `A polaroid photo of a half-fluffy, half-wet corgi puppy.` |
| `icon_keep_firstPhoto.png` | `A vintage admission ticket with a vinyl record printed on it.` |
| `icon_keep_summerSong.png` | `A retro cassette tape with a handwritten-looking label (no readable letters).` |
| `icon_keep_oneMoreRound.png` | `A tiny chalk scoreboard with two columns of tally marks.` |
| `icon_keep_familyMelody.png` | `A sheet of handwritten music notes with a heart-shaped tea stain.` |
| `icon_keep_shopStories.png` | `A party invitation envelope with a red heart seal.` |
| `icon_keep_photoWall.png` | `A wooden framed group photo of tiny animal and fruit characters.` |
| `icon_keep_jasmine.png` | `A small pot of white jasmine flowers.` |
| `icon_keep_exhibition.png` | `A little museum display pedestal with a glass dome.` |
| `icon_album_helpers.png` | `A hair dryer and a kettle side by side.` |
| `icon_album_sound.png` | `A small retro radio with musical notes.` |
| `icon_album_time.png` | `A round alarm clock with twin bells.` |
| `icon_album_craft.png` | `A screwdriver and a wrench crossed.` |
| `icon_track_workbench.png` | `A wooden toolbox.` |
| `icon_track_counter.png` | `A shop counter with a service bell.` |
| `icon_track_shelf.png` | `A small wooden display cabinet.` |
| `icon_track_decor.png` | `A potted plant with a heart-shaped leaf.` |

### 6.3 Chi tiết phẳng trên đồ vật 3D (P2)

Đồ vật 3D (20 thiết bị, linh kiện, dụng cụ, hộp) vẫn dựng bằng code, tôi tự chỉnh kiểu dáng cho khớp phong cách mới. Các ảnh dưới đây là **chi tiết phẳng** dán lên chúng: sticker trang trí, nhãn thùng hàng, hình trên màn hình khi máy bật, lớp bụi bẩn, và dụng cụ lau chùi nhìn từ trên xuống.

- **Sticker/nhãn** (`decal_*`): nhìn thẳng từ trước, không phối cảnh, có viền trắng cắt bế như sticker thật, nền trong suốt.
- **Texture** (`tex_*`): lặp liền mạch, nhìn thẳng từ trên xuống.
- **Màn hình** (`screen_*`): hình hiện trên màn hình thiết bị khi bật, nhìn thẳng, kín khung, không có viền máy.
- **Lớp bẩn** (`fx_*`): chỉ có vết bẩn trên nền trong suốt, lặp liền mạch, để tôi phủ lên linh kiện cho người chơi lau.
- **Dụng cụ** (`tool_*`): nhìn từ trên xuống như đặt trên bàn, nền trong suốt, đầu làm việc (lông chải, mặt bọt biển, mũi tua vít) hướng **xuống dưới** ảnh.

| File | Kích thước | Prompt |
|---|---|---|
| `decal_sticker_paw.png` | 1024×1024 | `A cute die-cut vinyl sticker: a round honey-orange paw print with a tiny heart, thick white die-cut border, slight glossy vinyl sheen, flat front view, no perspective.` |
| `decal_sticker_heart.png` | 1024×1024 | `A cute die-cut vinyl sticker: a puffy pink heart with a small smiling face, thick white die-cut border, slight glossy vinyl sheen, flat front view, no perspective.` |
| `decal_sticker_star.png` | 1024×1024 | `A cute die-cut vinyl sticker: a plump golden star with sparkles, thick white die-cut border, slight glossy vinyl sheen, flat front view, no perspective.` |
| `decal_sticker_leaf.png` | 1024×1024 | `A cute die-cut vinyl sticker: two fresh green leaves with a dew drop, thick white die-cut border, slight glossy vinyl sheen, flat front view, no perspective.` |
| `decal_sticker_fruit.png` | 1024×1024 | `A cute die-cut vinyl sticker: a smiling strawberry next to a smiling orange, thick white die-cut border, slight glossy vinyl sheen, flat front view, no perspective.` |
| `decal_brand_badge.png` | 1024×1024 | `A tiny round metal brand plaque for a gadget, brushed silver with a small embossed paw-and-wrench emblem, subtle bevel, flat front view, no letters.` |
| `decal_box_label.png` | 1536×1024 | `A shipping label for a parcel: off-white paper with a coral-red border band, a cute stamp of a raccoon holding a wrench, a few blank lines and a barcode with no digits, slightly wrinkled, flat front view, no readable text.` |
| `decal_box_tape.png` | 1536×1024 | `A long horizontal strip of packing tape with a repeating pattern of tiny paw prints and little hearts on light caramel tape, slightly glossy, flat front view, no text.` |
| `tex_box_cardboard.png` | 1024×1024 | `Brown corrugated cardboard surface, warm kraft paper color, very subtle fibers and a few soft scuffs, stylized 3D look.` |
| `tex_cutting_mat.png` | 1024×1024 | `A self-healing cutting mat: soft muted teal-blue surface with a thin light grid of 1 cm squares and slightly thicker lines every 5 cm, very faint knife marks, stylized 3D look.` |
| `screen_phone.png` | 1024×1024 | `The home screen of a cute retro keypad phone: a pixel-art wallpaper of a sunny animal town street, a small battery and signal icons made of simple shapes, no letters or numbers, flat front view, filling the whole image.` |
| `screen_handheld.png` | 1024×1024 | `A screen of a retro handheld game console: a cheerful pixel-art platformer level with a tiny fox character jumping between grassy blocks and coins, limited 4-color green-tinted palette, flat front view, filling the whole image, no letters or numbers.` |
| `screen_watch.png` | 1024×1024 | `A round sports smartwatch face: a dark background with a cute running deer icon, a heart symbol and simple progress rings in mint and coral, no letters or numbers, flat front view, filling the whole image.` |
| `screen_camera.png` | 1024×1024 | `A vintage camera viewfinder view: a soft-focus photo of a cozy animal-town street with a smiling sunflower character waving, thin focus brackets in the corners, warm film look, flat front view, filling the whole image, no letters or numbers.` |
| `fx_dust_tile.png` | 1024×1024 | `Only a layer of fine household dust: soft grey-beige powder, small fluffy lint balls and a few thin fibers and hairs, thicker in some patches, on a fully transparent background. Seamless tileable texture, top-down flat view, even lighting.` |
| `fx_grime_tile.png` | 1024×1024 | `Only sticky grime stains: irregular translucent brown and amber blotches, dried drips and coffee-ring marks with darker edges, on a fully transparent background. Seamless tileable texture, top-down flat view, even lighting.` |
| `fx_fingerprint.png` | 1024×1024 | `Only a few greasy fingerprints and smudges: faint translucent oily ovals with visible ridge lines, slightly iridescent, on a fully transparent background, top-down flat view.` |
| `fx_foam.png` | 1024×1024 | `Only soapy foam: clusters of small white and pale-blue soap bubbles with glossy highlights, loose at the edges, on a fully transparent background, top-down flat view.` |
| `tool_brush.png` | 1024×1024 | `A small cleaning brush seen from directly above lying on a table: rounded honey-wood handle with a little carved paw print, dense cream-white bristles at the bottom end pointing down in the image.` |
| `tool_sponge.png` | 1024×1024 | `A kitchen sponge seen from directly above: soft yellow sponge block with visible pores and a green scrub pad on top, cute small smiling face pressed into the sponge, slightly damp.` |
| `tool_cloth.png` | 1024×1024 | `A folded microfiber polishing cloth seen from directly above: soft lavender fabric with fine fiber texture and a small stitched paw-print label, one corner slightly lifted.` |
| `tool_screwdriver.png` | 1024×1024 | `A precision screwdriver seen from directly above lying on a table: chunky rounded mint-green handle with grip ridges and a small paw emblem, a shiny silver shaft with the tip pointing down in the image.` |

### 6.4 Dụng cụ làm sạch & sửa chữa (P2) — trang "Dụng cụ" trong bảng tính

Toàn bộ dụng cụ người chơi cầm trong game, cùng phong cách 3D với `tool_brush.png` (đính kèm ảnh đó khi tạo để giữ đồng bộ). Tất cả 1024×1024, nền trong suốt, chỉ một dụng cụ, không tay người cầm.

**Góc nhìn & hướng đặt (để dụng cụ trông như đang được cầm thật, chĩa vào đồ vật):**
- **Góc nhìn chung:** nhìn chéo từ trên xuống khoảng **45°**, giống camera của bàn sửa đang nhìn xuống mặt bàn (không nhìn ngang, không nhìn thẳng từ trên). Không vẽ bóng đổ, game tự thêm bóng và luồng xịt.
- **Dụng cụ xịt / thổi** (`foamer`, `mister`, `hose`, `dryer`, `blower`): **vòi/đầu xịt hướng sang TRÁI**, đầu vòi chạm mép trái ảnh ở khoảng 1/4 từ trên xuống, thân kéo sang phải, đầu dụng cụ hướng lên. Trong game, dụng cụ được đặt bên ngoài linh kiện và xoay quanh nó để vòi luôn chĩa đúng chỗ đang xịt (xịt bên trái thì bình ở bên trái).
- **Bàn chải:** lông ở dưới, cán hướng lên. Game nghiêng cán ra phía ngoài theo tay cầm, lông chạm đúng điểm chà.
- **Dụng cụ dạng bút** (`solder_iron`, `pencil`, `screwdriver`): nằm chéo 45°, **đầu làm việc ở góc DƯỚI-TRÁI**. Game xoay để đầu làm việc chạm điểm đang sửa.
- **Dụng cụ đặt phẳng** (`sponge`, `cloth`, `slime_gel`, `wind_key`, `screw_dish`): nhìn từ trên xuống, nằm giữa ảnh.

| File | Kích thước | Prompt |
|---|---|---|
| `tool_foamer.png` | 1024×1024 | `A cute trigger spray bottle of cleaning foam: rounded glossy white bottle with a pastel pink trigger head and a small label printed with soap bubbles and a heart, three-quarter view from above (camera about 45 degrees above, as if looking down at a workbench), upright, the nozzle pointing to the LEFT with its tip at the left edge.` |
| `tool_mister.png` | 1024×1024 | `A small glass-cleaner spray bottle: rounded translucent mint-teal bottle with liquid inside, a white trigger head and a sparkle label, three-quarter view from above (camera about 45 degrees above, as if looking down at a workbench), upright, the nozzle pointing to the LEFT with its tip at the left edge.` |
| `tool_hose.png` | 1024×1024 | `A garden water spray gun: chunky sky-blue grip, sunny yellow trigger, short shiny silver nozzle, a short coil of blue hose leaving the bottom of the handle, three-quarter view from above (camera about 45 degrees above, as if looking down at a workbench), the nozzle pointing to the LEFT with its tip at the left edge.` |
| `tool_dryer.png` | 1024×1024 | `A cute compact hair dryer: rounded coral-pink glossy body, the barrel pointing to the LEFT with its outlet at the left edge, the handle going straight down, a small round grille at the back, three-quarter view from above (camera about 45 degrees above, as if looking down at a workbench).` |
| `tool_blower.png` | 1024×1024 | `A rubber air-blower bulb used to clean camera lenses and electronics: plump glossy red rubber bulb on the right, a thin black nozzle pointing to the LEFT with its tip at the left edge, three-quarter view from above (camera about 45 degrees above, as if looking down at a workbench).` |
| `tool_solder_iron.png` | 1024×1024 | `A soldering iron pen: chunky rounded mint-green rubber grip with a small paw emblem, a silver metal shaft and a fine copper-gold tip, three-quarter view from above (camera about 45 degrees above, as if looking down at a workbench), lying diagonally with the tip at the bottom-left corner and a short coiled cable leaving the top-right end.` |
| `tool_slime_gel.png` | 1024×1024 | `A blob of translucent keyboard-cleaning gel: soft jelly mint-green color with tiny air bubbles inside, glossy wet highlights, slightly squished, seen from directly above, centered.` |
| `tool_wind_key.png` | 1024×1024 | `A small polished brass winding key for a clock or a music box, butterfly-shaped handle with a heart cut-out, seen from directly above lying flat, centered, the square socket end pointing down in the image.` |
| `tool_pencil.png` | 1024×1024 | `A yellow wooden pencil with a pink eraser and a metal band, used to rewind cassette tape, three-quarter view from above (camera about 45 degrees above, as if looking down at a workbench), lying diagonally with the sharpened tip at the bottom-left corner.` |
| `tool_screw_dish.png` | 1024×1024 | `A small round magnetic parts dish for screws: brushed steel bowl with a soft mint rubber rim and a tiny paw logo, empty, seen from directly above, centered.` |

### 6.5 Cửa tiệm (màn home) & UI nâng cấp tiệm — trang "Cửa tiệm" trong bảng tính

Cửa tiệm xuất hiện ở **màn home / chuyển ngày** (mặt tiền đóng cửa lúc tối, mở lúc sáng, kèm lịch ngày) và ở **màn Cải tạo tiệm** (mặt tiền ở trên, thẻ nâng cấp ở dưới, 22 nâng cấp chia 6 giai đoạn: từ góc phố cũ nát → tiệm sửa chữa cao cấp). Ảnh tham chiếu bố cục: `reskin/_ref/ref_shop_stage1.jpg` (lúc mới, Lv 0/22) và `reskin/_ref/ref_shop_final.jpg` (nâng cấp đủ, Lv 22/22).

**Cách làm (không vẽ lại 22 ảnh mặt tiền):** tôi giữ khối nhà 3D (để camera bay tới từng khu và có hiệu ứng lắp ráp), còn các **bề mặt và chi tiết** thay bằng ảnh của bạn:

- **A. Bầu trời & phố phía sau tiệm** (`bg_shop_*`, 1024×1536, nền đầy): thay nền trời gradient và các khối nhà vuông phía sau. **Giữa ảnh để trống** (chỉ trời và cảnh xa) vì khối tiệm 3D đứng ở đó; 30% dưới cùng bị mặt đường 3D che.
- **B. Bề mặt mặt tiền** (`shop_wall_*`, `shop_shutter_*`, `shop_interior`, `shop_station_screen`): ảnh **nhìn thẳng chính diện, không phối cảnh, kín khung**, tôi dán lên tường / cửa cuốn / màn hình 3D. Mỗi trạng thái nâng cấp là một ảnh riêng, cùng bố cục.
- **C. Biển hiệu & bảng** (`shop_sign_*`, `shop_badge_gear`, `shop_awning`, `shop_icon_*`, `shop_board_services`, `shop_open_sign`, `shop_dropoff_sign`): nhìn thẳng, nền trong suốt. **Chừa trống chỗ chữ**, game tự viết tên tiệm / chữ song ngữ lên.
- **D. Vật trang trí đứng trong cảnh** (`shop_junk`, `shop_plant_*`, `shop_bench`…): nhìn từ trước và hơi từ trên (~15°) giống camera trong ảnh tham chiếu, nền trong suốt, không bóng đổ (game tự thêm bóng).
- **E. UI màn nâng cấp** (`ui_reno_*`, `fx_reno_*`): dải tên giai đoạn, thẻ nâng cấp, thanh cấp tiệm, ghim trên mặt tiền, nút chuyển, huy chương giai đoạn, popup hoàn thành giai đoạn, hiệu ứng bụi thi công / lấp lánh / pháo giấy. Cùng chất liệu với `ui_panel.png`.
- **F. Icon 22 nâng cấp** (`icon_up_*`): hình minh hoạ trên thẻ nâng cấp, cùng kiểu với `icon_coin.png`.

**Bảng màu theo giai đoạn** (để mặt tiền "lớn lên" có chủ đích): GĐ 1 kem phai, gỉ sét, gỗ xám cũ → GĐ 2 kem sáng + chân tường xanh trời, cửa cuốn bạc → GĐ 3 mái che sọc xanh trắng, biển xanh → GĐ 4–5 xanh navy + gỗ mật ong, đèn ấm → GĐ 6 navy + vàng đồng, ánh sáng lung linh. Màu chủ đạo: kem `#F6E7C8`, xanh trời `#4F9BE0`, navy `#1F3B73`, vàng đồng `#E2B04A`, gỗ mật ong `#C9874A`, xanh bạc hà `#7CCFA0`.

#### A. Bầu trời & phố phía sau tiệm (1024×1536, nền đầy)

| File | Kích thước | Prompt |
|---|---|---|
| `bg_shop_day.png` | 1024×1536 | `Vertical background for a mobile game home screen. A cozy anthropomorphic-animal town seen from the sidewalk at eye level, the camera looking straight at an EMPTY plot in the middle of the image where the game will place a 3D repair shop: keep the center third of the image free, showing only sky and the far distance. On the left and right edges: the side walls of neighbouring little houses in pastel peach and lilac with rounded mushroom-like roofs, flower boxes under the windows and a round leafy tree on each side. Far behind: soft rolling green hills, tiny rooftops with chimneys and a little clock tower. Upper half: clear bright blue sky with big fluffy cumulus clouds. Lower 30%: just plain warm-grey pavement fading out (it will be covered by the 3D street). Bright noon sunlight from the upper left, soft long shadows, gentle atmospheric haze in the distance.` |
| `bg_shop_sunset.png` | 1024×1536 | `The same scene, same composition and camera, at golden sunset: peach-orange and pink sky with lilac clouds, a warm low sun on the left, long warm shadows, the windows of the neighbouring houses starting to glow warm yellow.` |
| `bg_shop_night.png` | 1024×1536 | `The same scene, same composition and camera, at night: deep blue night sky with many small stars and a thin crescent moon, warm yellow lights in the windows, a soft glow from a street lamp at the side, cool blue moonlight on the roofs.` |
| `bg_shop_morning.png` | 1024×1536 | `The same scene, same composition and camera, in the early morning: soft pale blue sky with a light pink horizon, the sun just rising on the right, gentle low mist between the houses, fresh dew sparkling on the leaves.` |

#### B. Bề mặt mặt tiền (nhìn thẳng, kín khung)

| File | Kích thước | Prompt |
|---|---|---|
| `shop_wall_old.png` | 1536×1024 | `Flat front texture of the outside wall of a small old corner shop, orthographic front view, no perspective, filling the whole image edge to edge, no doors, no windows, no objects: an old cream plaster wall, faded and stained with vertical water streaks, several thin dark cracks, two patches where the plaster has peeled off showing red bricks underneath, a little moss and grime along the bottom edge, dusty darker corners.` |
| `shop_wall_patched.png` | 1536×1024 | `The same wall, same framing: every crack filled with fresh lighter plaster patches (slightly uneven, clearly freshly repaired), the brick holes plastered over, moss and grime cleaned off, but still faded and unpainted.` |
| `shop_wall_new.png` | 1536×1024 | `The same wall, same framing, freshly renovated: smooth warm cream paint (#F6E7C8) with a very subtle plaster texture, a sky-blue base band (#4F9BE0) along the bottom 15% separated by a thin white trim line, clean and bright.` |
| `shop_shutter_rust.png` | 1024×1024 | `Flat front texture of a closed rolling shutter door, orthographic front view, horizontal slats filling the whole image edge to edge: old galvanized steel slats with patches of orange-brown rust, small dents, two bent slats, peeling grey paint, dirt and dust gathered at the bottom.` |
| `shop_shutter_silver.png` | 1024×1024 | `The same rolling shutter, same framing, repaired: straight even slats painted clean silver-grey with a smooth metallic sheen, small rivets at the slat ends, no rust.` |
| `shop_shutter_premium.png` | 1024×1024 | `The same rolling shutter, same framing, premium: slats painted soft blue-grey (#5C7FA6) with a satin sheen, a thin gold line on the bottom slat, and a small round white emblem in the exact center showing a paw print with a wrench, no letters.` |
| `shop_interior.png` | 1536×1024 | `The inside of a cozy little repair shop seen straight on through its open front, front view, filling the whole image: a wooden counter across the bottom with a brass service bell, shelves on the back wall full of repaired gadgets (retro radios, cameras, alarm clocks, handheld game consoles), a pegboard of neatly hung tools, a warm hanging lamp, a few potted plants, soft warm light, slight depth blur. No characters, no text.` |
| `shop_station_screen.png` | 1536×1024 | `A diagnostic computer screen of a repair test bench, front view, filling the whole image, no bezel: dark navy background, a cute mint line graph, a battery icon, a progress ring and the outline of a small gadget with green check marks next to its parts, soft screen glow. No letters or numbers.` |

#### C. Biển hiệu & bảng (nhìn thẳng, nền trong suốt, chừa trống chỗ chữ)

| File | Kích thước | Prompt |
|---|---|---|
| `shop_sign_old.png` | 1536×1024 | `An old shop sign seen straight from the front, filling the width of the image: a weathered wooden plank sign, grey-brown boards with peeling paint, two rusty nails, chipped corners, wide and short (about 4:1), with a large EMPTY central area for the shop name (the game writes the text), no letters.` |
| `shop_sign_basic.png` | 1536×1024 | `A new simple shop sign seen straight from the front, filling the width of the image: a painted metal panel in sky blue (#4F9BE0) with a white rounded border, a small white wrench icon on the left end, slightly glossy, wide and short (about 4:1), a large EMPTY area for the text, no letters.` |
| `shop_sign_pro.png` | 1536×1024 | `A 3D box shop sign seen straight from the front, filling the width of the image: a deep blue (#2F6FC0) face with a thick raised cream frame, small round light bulbs along the frame (switched off), an empty round socket on the left end for an emblem, wide (about 3.5:1), a large EMPTY area for the text, no letters.` |
| `shop_sign_premium.png` | 1536×1024 | `A premium illuminated shop sign seen straight from the front, filling the width of the image: a navy blue (#1F3B73) face with a polished gold rim and small gold corner ornaments, a soft warm glow around the rim, an empty round socket on the left end for an emblem, wide (about 3.5:1), a large EMPTY area for the text, no letters.` |
| `shop_badge_gear.png` | 1024×1024 | `A round repair shop emblem seen from the front: a golden gear ring around a navy blue enamel disc, a crossed silver wrench and screwdriver in front, a tiny cream paw print in the center, glossy enamel and polished metal. No letters.` |
| `shop_awning.png` | 1536×1024 | `The front of a striped shop awning seen straight on, filling the width of the image: canvas with alternating sky-blue and white vertical stripes, a scalloped wavy bottom edge with a thin blue trim, gentle fabric folds and soft shading under the top edge, wide (about 3.5:1).` |
| `shop_icon_phone.png` | 1024×1024 | `A rounded-square shop sign tile seen from the front: white enamel face with a thick sky-blue rim and two small screws, a bold simple navy-blue icon of a smartphone in the center.` |
| `shop_icon_gamepad.png` | 1024×1024 | `The same rounded-square shop sign tile, with a bold simple navy-blue icon of a game controller in the center.` |
| `shop_icon_camera.png` | 1024×1024 | `The same rounded-square shop sign tile, with a bold simple navy-blue icon of a photo camera in the center.` |
| `shop_icon_laptop.png` | 1024×1024 | `The same rounded-square shop sign tile, with a bold simple navy-blue icon of a laptop in the center.` |
| `shop_board_services.png` | 1024×1536 | `A wooden A-frame sidewalk chalkboard seen straight from the front: honey-wood frame, dark green-black chalk surface with three EMPTY rows for writing (the game adds the words), small cute chalk doodles in the corners: a wrench, a sparkle, a heart and a little leaf. No letters.` |
| `shop_open_sign.png` | 1024×1536 | `A cute hanging shop sign on a short string from a small hook, seen from the front: a rounded wooden board painted mint green with a cream border and a tiny painted flower in one corner, the center left EMPTY for the word (the game writes it). No letters.` |
| `shop_dropoff_sign.png` | 1536×1024 | `A long horizontal sign strip for a drop-off counter, seen from the front, filling the width of the image: sky-blue painted wood with a white rim, a small parcel box icon on the left end, very wide (about 6:1), the rest EMPTY for text. No letters.` |

#### D. Vật trang trí đứng trong cảnh (nhìn từ trước, hơi từ trên ~15°, nền trong suốt)

| File | Kích thước | Prompt |
|---|---|---|
| `shop_junk.png` | 1536×1024 | `A messy pile of old junk in front of a shop, seen from the front and slightly above (about 15 degrees): stacked dented cardboard boxes, a coil of tangled black cables, a broken old radio, an orange traffic cone and a few crumpled papers, dusty.` |
| `shop_plant_big.png` | 1024×1536 | `A big potted plant standing on the sidewalk, seen from the front and slightly above (about 15 degrees): a round glazed terracotta pot, lush glossy monstera leaves, one small leaf heart-shaped.` |
| `shop_plant_small.png` | 1536×1024 | `A small wooden planter box seen from the front and slightly above (about 15 degrees): blooming pink, yellow and white flowers and a little leafy herb spilling over the edge.` |
| `shop_deco_shelf.png` | 1024×1024 | `A small outdoor wooden shelf seen from the front and slightly above (about 15 degrees): a tidy red metal toolbox, two little potted succulents and a mint watering can on its two planks.` |
| `shop_bench.png` | 1536×1024 | `A cozy waiting bench for customers seen from the front and slightly above (about 15 degrees): honey-wood slats on curved navy metal legs, a small cream cushion with a paw print.` |
| `shop_standing_sign.png` | 1024×1536 | `A modern standing sidewalk sign seen from the front and slightly above (about 15 degrees): a navy board with a gold frame on a round heavy base, a small gold gear emblem at the top, the face left EMPTY for text. No letters.` |
| `shop_yard_light.png` | 1024×1536 | `A short garden lamp post seen from the front and slightly above (about 15 degrees): black metal post with a round lantern of warm glowing glass, a soft halo of light.` |
| `shop_bunting.png` | 1536×1024 | `A string of festive triangle bunting flags hanging in a gentle curve across the whole width of the image, seen from the front: alternating sky blue, cream, gold and mint flags, a few small round paper lanterns and tiny warm fairy lights along the string.` |

#### E. UI màn nâng cấp tiệm (nền trong suốt)

| File | Kích thước | Prompt |
|---|---|---|
| `ui_reno_banner.png` | 1536×1024 | `A wide stage title ribbon banner: a navy-blue (#2A4A8A) satin ribbon across the middle with folded tail ends on both sides, a thin gold stitched border, a small gold star near each end, empty center for the title. 9-slice horizontally.` |
| `ui_reno_card.png` | 1536×1024 | `A large upgrade card panel: cream paper center inside a honey-wood frame with rounded corners and small brass corner studs, a sky-blue fabric strip along the inner top edge. 9-slice.` |
| `ui_reno_bar_frame.png` | 1536×1024 | `A horizontal shop-level progress bar frame: a rounded capsule of honey wood with a dark recessed empty groove inside, a round socket on the left end holding a tiny house icon. 9-slice horizontally.` |
| `ui_reno_bar_fill.png` | 1536×1024 | `The filling of a progress bar: a rounded capsule of glossy mint-green jelly (#7CCFA0) with a white highlight strip along the top and faint diagonal stripes. 9-slice horizontally.` |
| `ui_reno_pin.png` | 1024×1024 | `A map pin marker for an upgrade spot: a plump golden-yellow teardrop pin pointing down, with a white circle face showing a small hammer, glossy, a soft white outline.` |
| `ui_reno_pin_done.png` | 1024×1024 | `The same map pin style but mint green, with a white check mark on its white circle face.` |
| `ui_reno_pin_locked.png` | 1024×1024 | `The same map pin style but muted warm grey, with a small brass padlock on its white circle face.` |
| `ui_reno_arrow.png` | 1024×1024 | `A round candy-like game button, sky blue with a darker blue bottom edge for depth, a chunky white arrow pointing RIGHT in the center.` |
| `ui_reno_medal.png` | 1024×1024 | `A round stage medal: a gold rim wrapped with laurel leaves, a sky-blue enamel center left EMPTY for a number, a small navy ribbon hanging at the bottom.` |
| `ui_reno_popup.png` | 1024×1536 | `A celebration popup frame for completing a renovation stage: a cream panel inside a honey-wood frame with rounded corners, a big navy ribbon banner across the top (empty), gold stars and confetti bursting out from the two top corners, the center left empty.` |
| `fx_reno_dust.png` | 1024×1024 | `Only a soft puff cloud of construction dust: warm beige-grey cartoon smoke puffs with small debris specks, round and fluffy, on a fully transparent background.` |
| `fx_reno_sparkle.png` | 1024×1024 | `Only a burst of golden sparkles: four-point stars of different sizes and small glowing dots radiating from the center, on a fully transparent background.` |
| `fx_reno_confetti.png` | 1024×1024 | `Only colorful confetti: small paper rectangles and curls in sky blue, gold, coral, mint and white, scattered evenly over the image, on a fully transparent background.` |

#### F. Icon 22 nâng cấp (1024×1024, nền trong) — cùng đuôi prompt như 6.1

| File | Nâng cấp | Prompt |
|---|---|---|
| `icon_up_yard.png` | U01 Dọn sân trước | `A broom sweeping a small pile of dust next to a crumpled cardboard box.` |
| `icon_up_wall.png` | U02 Trám tường | `A plaster trowel with a dab of fresh plaster over a cracked brick.` |
| `icon_up_lamp.png` | U03 Sửa đèn tường | `A vintage wall lamp with a new glowing light bulb.` |
| `icon_up_paint.png` | U04 Sơn lại tường | `A paint roller with cream paint beside a small sky-blue paint bucket.` |
| `icon_up_shutter.png` | U05 Sửa cửa cuốn | `A small half-open silver rolling shutter with a wrench in front.` |
| `icon_up_sign1.png` | U06 Biển REPAIR | `A small sky-blue shop sign with a white wrench symbol.` |
| `icon_up_awning.png` | U07 Mái che | `A blue and white striped shop awning with a scalloped edge.` |
| `icon_up_icons.png` | U08 Icon thiết bị | `Four tiny round tiles showing a phone, a game controller, a camera and a laptop.` |
| `icon_up_board.png` | U09 Bảng dịch vụ | `A small wooden A-frame chalkboard sign with chalk doodles.` |
| `icon_up_deco.png` | U10 Trang trí | `A potted plant next to a small red toolbox.` |
| `icon_up_sign2.png` | U11 Biển 3D | `A navy 3D box sign with a gold gear-and-wrench emblem.` |
| `icon_up_led.png` | U12 Đèn LED | `A glowing warm LED light strip curling around a small sign.` |
| `icon_up_tools.png` | U13 Bảng dụng cụ | `A pegboard with a hammer, a screwdriver, pliers and a wrench hanging on it.` |
| `icon_up_panel.png` | U14 Panel tường bên | `Two sky-blue wall panels with small screws in the corners.` |
| `icon_up_annex.png` | U15 Mở rộng | `A small side kiosk with a blue roof and a parcel on its counter.` |
| `icon_up_showcase.png` | U16 Tủ trưng bày | `A glass display cabinet with a tiny radio and a camera inside.` |
| `icon_up_station.png` | U17 Bàn kiểm tra | `A compact test bench with a diagnostic screen showing a green check.` |
| `icon_up_trim.png` | U18 Viền tường & mái | `A strip of blue and gold decorative molding with a gold corner ornament.` |
| `icon_up_sign3.png` | U19 Thương hiệu | `A large illuminated navy and gold sign with a round gold badge.` |
| `icon_up_shutter2.png` | U20 Cửa cuốn cao cấp | `A blue-grey rolling shutter with a small paw-and-wrench emblem.` |
| `icon_up_finish.png` | U21 Hoàn thiện | `A cozy wooden bench with a glowing garden lamp post beside it.` |
| `icon_up_grand.png` | U22 Khai trương | `A red ribbon with a big bow being cut by golden scissors, with confetti.` |

**Sau khi nhận ảnh, tôi sẽ:** dán A làm nền trời theo giờ (sáng/trưa/hoàng hôn/đêm) ở màn home và màn nâng cấp, bỏ các khối nhà vuông phía sau; dán B, C lên khối nhà 3D theo đúng trạng thái nâng cấp; dựng D thành tấm ảnh đứng trong cảnh; thay UI màn nâng cấp bằng E (thêm popup hoàn thành giai đoạn) và gắn icon F lên thẻ nâng cấp. Chữ trên biển hiệu vẫn do game viết.

---

## 7. Thương hiệu (P1)

**Linh vật chủ tiệm** (chỉ dùng cho logo và icon app, không xuất hiện trong gameplay): **Gấu mèo (raccoon) thợ sửa**, đeo kính bảo hộ trên trán, tạp dề vải jean, cầm tua vít.

| File | Kích thước | Prompt |
|---|---|---|
| `logo_title.png` | 1536×1024, nền trong | `Game title logo that reads exactly "Restory" in big chunky rounded friendly letters, warm honey-gold with a caramel 3D extrusion and a soft cream outline, a small screwdriver forming the "t", a tiny leaf on the "y", and below it a small mint ribbon with the words "Chill Repair Shop". Transparent background (PNG with real alpha), centered.` + STYLE (bỏ câu "no text"). |
| `app_icon.png` | 1024×1024, nền đầy | `Mobile app icon: a cute anthropomorphic raccoon repair shop owner, goggles pushed up on the forehead, denim apron, holding a screwdriver, big sparkling eyes, friendly grin, head and shoulders filling the frame, warm honey-orange gradient background with soft sparkles. No text. Rounded-square safe area.` + STYLE. |

Từ `app_icon.png` tôi sẽ xuất ra `pwa/icons/` (192, 512, maskable, apple-touch).

---

## 8. Checklist & tên file

Danh sách đầy đủ, máy đọc được: [`manifest.json`](manifest.json) (317 file). Kiểm tra tiến độ bất cứ lúc nào:

```
node reskin/check.mjs
node reskin/check.mjs --missing
```

| Ưu tiên | Nhóm | Số file | Tên file |
|---|---|---|---|
| **P1** | Ảnh ref nhân vật | 18 | `char_<id>_ref.png` |
| **P1** | Nhân vật, trạng thái chính | 90 | `char_<id>_{idle,happy,sad,surprised,hold}.png` |
| **P1** | Phố | 4 | `bg_street_{morning,noon,evening,night}.png` |
| **P1** | Con trỏ hướng dẫn, logo, icon app | 3 | `ui_paw_pointer.png`, `logo_title.png`, `app_icon.png` |
| P2 | Nhân vật, trạng thái phụ | 54 | `char_<id>_{cheer,annoyed,wink}.png` |
| P2 | Texture + nền bộ sưu tập | 4 | `tex_wall_interior`, `tex_counter_wood`, `tex_bench_wood`, `bg_collection` |
| P2 | UI kit | 15 | `ui_*.png` (trừ paw pointer) |
| P2 | Icon UI | 12 | `icon_{coin,settings,hint,collection,renovate,sound,music,vibrate,close,star,check,lock}.png` |
| P2 | Chi tiết phẳng trên đồ vật 3D (mục 6.3) | 22 | `decal_*`, `tex_box_cardboard`, `tex_cutting_mat`, `screen_*`, `fx_*`, `tool_*` |
| P2 | Dụng cụ làm sạch & sửa chữa (mục 6.4, trang "Dụng cụ") | 10 | `tool_{foamer,mister,hose,dryer,blower,solder_iron,slime_gel,wind_key,pencil,screw_dish}` |
| P2 | Cửa tiệm: nền trời, tường, cửa cuốn, biển hiệu, mái che, UI nâng cấp (mục 6.5, trang "Cửa tiệm") | 26 | `bg_shop_*`, `shop_wall_*`, `shop_shutter_*`, `shop_sign_*`, `shop_badge_gear`, `shop_awning`, `ui_reno_*` |
| P3 | Cửa tiệm: nội thất, bảng, vật trang trí, hiệu ứng, icon 22 nâng cấp (mục 6.5) | 42 | `shop_*` còn lại, `fx_reno_*`, `icon_up_*` |
| P3 | Icon kỷ vật / album / nội thất | 17 | `icon_keep_*`, `icon_album_*`, `icon_track_*` |

`<id>` = `kai, bin, vy, hoang, nina, lena, tuan, sau, ken, hana, long, duc, bao, linh, ha, mai, nhi, tu`

**Quy tắc tên:** chữ thường, đúng y như bảng, đuôi `.png`. Ví dụ đúng: `char_kai_happy.png`. Sai: `Kai Happy.png`, `char_kai_happy (1).png`.

**Thứ tự nên làm:** 1 nhân vật đủ 5 ảnh P1 (thử với `kai`) + `bg_street_noon.png` → gửi tôi gắn thử vào game xem khung hình/kích thước có ổn không → rồi mới làm hàng loạt.

---

## 9. Tôi sẽ làm gì khi nhận ảnh

1. Chạy `check.mjs`: báo thiếu, sai tên, sai tỉ lệ, thiếu nền trong.
2. Tách nền magenta nếu có, cắt viền thừa, **căn chỉnh kích thước đầu giữa các trạng thái** của cùng nhân vật, đánh dấu vị trí 2 tay trong ảnh `hold`.
3. Nén sang WebP và thu nhỏ hợp lý: game phải build ra **1 file `dist/index.html`** nên ảnh được nhúng vào file. Ước lượng ~50–70 KB/ảnh nhân vật, tổng ~8–10 MB nếu đủ 8 trạng thái. Nếu quá nặng, tôi sẽ đề xuất giảm số trạng thái hoặc độ phân giải.
4. Thêm lớp nạp ảnh `src/content/skins.ts`: có ảnh thì vẽ ảnh, không có thì dùng code vẽ cũ. Ánh xạ pose/expr → state theo bảng 4.2.
5. Thay: nhân vật ở quầy (kể cả tư thế cầm đồ), phố cửa sổ, tường, gỗ quầy/bàn, khung thoại, nút, HUD, icon, con trỏ, logo, icon PWA. Chỉnh ánh sáng 3D cho ấm hơn.
6. Build, chụp màn hình từng cảnh trên khung điện thoại, gửi bạn duyệt, rồi commit/push (GitHub Pages + APK tự build).
