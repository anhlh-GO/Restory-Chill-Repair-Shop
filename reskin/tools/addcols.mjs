import { readFileSync, writeFileSync } from 'node:fs';
const [,, inp, out] = process.argv;
const rows = JSON.parse(readFileSync(inp, 'utf8'));
const BS = String.fromCharCode(92);
const ROOT = ["C:", "Users", "Anhle", "KHO GAME", "restory", "reskin", ""].join(BS);
const REF = n => ({ path: ROOT + '_ref' + BS + n, name: n });
const INB = n => ({ path: ROOT + 'inbox' + BS + n, name: n });
// [attachments, ATTACHED line for the prompt]
function attach(f) {
  let m;
  if ((m = f.match(/^char_([a-z]+)_ref\.png$/))) {
    const a = [REF('ref_counter.jpg')];
    let t = 'ATTACHED: a screenshot of the current game (old art) only to show how the customer bust is framed behind the shop counter. Do NOT copy its art style or the old character; follow the description and STYLE below.';
    if (m[1] === 'nhi') { a.push(INB('char_sau_ref.png')); t += ' Also attached: her bear grandmother (char_sau_ref.png): same bear species, fur color family and art style.'; }
    return [a, t];
  }
  if ((m = f.match(/^char_([a-z]+)_[a-z]+\.png$/))) return [[INB(`char_${m[1]}_ref.png`)], `ATTACHED: char_${m[1]}_ref.png is the reference image of this character.`];
  if (f === 'bg_street_noon.png') return [[REF('ref_counter.jpg')], 'ATTACHED: a screenshot of the current game (old art) showing where this street appears: inside the shop window behind the customer. Use it only for camera angle and composition, not for art style.'];
  if (f.startsWith('bg_street_')) return [[INB('bg_street_noon.png')], 'ATTACHED: bg_street_noon.png. Draw EXACTLY the same street, buildings, camera and composition, only change the time of day and lighting as described.'];
  if (f === 'tex_counter_wood.png' || f === 'tex_wall_interior.png') return [[REF('ref_counter.jpg')], 'ATTACHED: a screenshot of the current game (old art) showing the shop counter and wall this texture will replace. Use it only to understand the use, not for style.'];
  if (f === 'tex_bench_wood.png') return [[REF('ref_bench.jpg')], 'ATTACHED: a screenshot of the current game (old art) showing the workbench. Use it only to understand the use, not for style.'];
  if (f === 'bg_collection.png') return [[INB('bg_street_noon.png')], 'ATTACHED: bg_street_noon.png, another background of this game: match its art style, lighting and palette.'];
  // storefront & renovation (section 6.5)
  const SHOT = 'a screenshot of the current game (old art): the shop front at the start (stage 1), showing where this goes. Use it only for layout and proportions, do NOT copy the old art style';
  if (f === 'bg_shop_day.png') return [[REF('ref_shop_stage1.jpg'), INB('bg_street_noon.png')], `ATTACHED: ${SHOT}; and bg_street_noon.png, another background of this game: match its art style, lighting and palette.`];
  if (f.startsWith('bg_shop_')) return [[INB('bg_shop_day.png')], 'ATTACHED: bg_shop_day.png. Draw EXACTLY the same scene, houses, camera and composition (center kept empty), only change the time of day and lighting as described.'];
  if (f === 'shop_wall_old.png' || f === 'shop_shutter_rust.png' || f === 'shop_sign_old.png' || f === 'shop_junk.png') return [[REF('ref_shop_stage1.jpg'), INB('bg_shop_day.png')], `ATTACHED: ${SHOT}; and bg_shop_day.png (match its art style and palette).`];
  if (/^shop_wall_/.test(f)) return [[INB('shop_wall_old.png')], 'ATTACHED: shop_wall_old.png. Keep exactly the same wall size, framing, plaster texture scale and lighting; change only what is described.'];
  if (/^shop_shutter_/.test(f)) return [[INB('shop_shutter_rust.png')], 'ATTACHED: shop_shutter_rust.png. Keep exactly the same slat count, framing and lighting; change only what is described.'];
  if (/^shop_sign_/.test(f)) return [[INB('shop_sign_old.png'), REF('ref_shop_final.jpg')], `ATTACHED: shop_sign_old.png (keep the same proportions and art style) and ${SHOT.replace('at the start (stage 1)', 'fully upgraded (stage 6)')}.`];
  if (/^shop_icon_(gamepad|camera|laptop)/.test(f)) return [[INB('shop_icon_phone.png')], 'ATTACHED: shop_icon_phone.png. Use exactly the same tile shape, rim, screws, colors and icon style; change only the icon.'];
  if (f.startsWith('shop_')) return [[REF('ref_shop_final.jpg'), INB('shop_sign_basic.png')], `ATTACHED: ${SHOT.replace('at the start (stage 1)', 'fully upgraded (stage 6)')}; and shop_sign_basic.png (match its art style, materials and palette).`];
  if (f === 'ui_reno_banner.png' || f === 'ui_reno_card.png' || f === 'ui_reno_bar_frame.png') return [[INB('ui_panel.png'), REF('ref_shop_stage1.jpg')], 'ATTACHED: ui_panel.png (match its materials and art style) and a screenshot of the current renovation screen (old art) showing where this element sits. Do not copy the old art.'];
  if (/^ui_reno_pin_/.test(f)) return [[INB('ui_reno_pin.png')], 'ATTACHED: ui_reno_pin.png. Use exactly the same pin shape, size, gloss and outline; change only what is described.'];
  if (f === 'ui_reno_arrow.png') return [[INB('ui_btn_round.png')], 'ATTACHED: ui_btn_round.png. Match its shape, bevel, gloss and art style.'];
  if (f.startsWith('fx_reno_')) return [[], ''];
  if (f.startsWith('icon_up_')) return [[INB('icon_coin.png'), INB('shop_sign_basic.png')], 'ATTACHED: icon_coin.png (match its icon style, bevel, gloss and lighting exactly) and shop_sign_basic.png (the shop palette).'];
  if (f === 'ui_panel.png' || f === 'ui_btn_green.png' || f === 'ui_paw_pointer.png' || f === 'icon_coin.png' || f === 'logo_title.png' || f === 'ui_receipt.png') return [[], ''];
  if (/^ui_btn_(orange|blue|gray)\.png$/.test(f) || f === 'ui_btn_round.png') return [[INB('ui_btn_green.png')], 'ATTACHED: ui_btn_green.png. Use exactly the same shape, bevel, gloss and art style; change only what is described.'];
  if (f === 'ui_dialog.png' || f === 'ui_hanging_sign.png') return [[INB('ui_panel.png'), REF('ref_counter.jpg')], 'ATTACHED: ui_panel.png (match its materials and art style) and a screenshot of the current game (old art) showing where this element sits. Do not copy the old art.'];
  if (f === 'ui_cash_bar.png' || f === 'ui_notepad.png') return [[INB('ui_panel.png'), REF('ref_bench.jpg')], 'ATTACHED: ui_panel.png (match its materials and art style) and a screenshot of the current game (old art) showing the HUD element this replaces (top of the screen). Do not copy the old art.'];
  if (f === 'ui_calendar.png') return [[INB('ui_panel.png'), REF('ref_daybreak_storefront.jpg')], 'ATTACHED: ui_panel.png (match its art style) and a screenshot of the current game (old art) showing the day calendar this replaces. Do not copy the old art.'];
  if (f === 'decal_sticker_paw.png' || f === 'tool_brush.png' || f.startsWith('fx_')) return [[], ''];
  if (f.startsWith('decal_sticker_') || f === 'decal_brand_badge.png') return [[INB('decal_sticker_paw.png')], 'ATTACHED: decal_sticker_paw.png. Match its sticker style, border, sheen and colors.'];
  if (f.startsWith('decal_box_') || f === 'tex_box_cardboard.png') return [[REF('ref_bench_open.jpg')], 'ATTACHED: a screenshot of the current game (old art) showing the parcel this goes on. Use it only to understand the use, not for style.'];
  if (f === 'tex_cutting_mat.png') return [[REF('ref_bench.jpg')], 'ATTACHED: a screenshot of the current game (old art) showing the cutting mat this replaces. Keep a similar grid, not the old style.'];
  if (f.startsWith('screen_')) return [[INB('bg_street_noon.png')], 'ATTACHED: bg_street_noon.png, a background of this game: keep the same cozy world and palette.'];
  if (f.startsWith('tool_')) return [[INB('tool_brush.png')], 'ATTACHED: tool_brush.png, another tool from this game. Match its 3D render style, materials, gloss, lighting and level of detail exactly; the viewing angle is given below, not taken from it.'];
  if (f.startsWith('ui_')) return [[INB('ui_panel.png')], 'ATTACHED: ui_panel.png. Match its materials, colors and art style.'];
  if (f.startsWith('icon_')) return [[INB('icon_coin.png')], 'ATTACHED: icon_coin.png. Match its icon style, bevel, gloss and lighting exactly.'];
  if (f === 'app_icon.png') return [[INB('char_kai_ref.png')], 'ATTACHED: char_kai_ref.png, a character from this game: match its 3D render style (do not draw this character).'];
  return [[], ''];
}
// make bg_street_noon come first among the streets
const head = rows[0];
const body = rows.slice(1);
const si = body.findIndex(r => r[0].startsWith('bg_street_'));
const streets = body.filter(r => r[0].startsWith('bg_street_'));
const rest = body.filter(r => !r[0].startsWith('bg_street_'));
streets.sort((a, b) => (b[0] === 'bg_street_noon.png') - (a[0] === 'bg_street_noon.png'));
rest.splice(si, 0, ...streets);
// old cols: 0 file,1 prio,2 status,3 size,4 alpha,5 group,6 item,7 prompt,8 note
const out2 = [['Tên file', 'Ưu tiên', 'Trạng thái', 'Ảnh đính kèm cho ChatGPT', 'Prompt (dán vào ChatGPT)', 'Vị trí lưu file', 'Kích thước', 'Nền trong suốt', 'Nhóm', 'Mục', 'Ghi chú']];
for (const r of rest) {
  const [att, line] = attach(r[0]);
  const prompt = line ? `${line}\n\n${r[7]}` : r[7];
  const attCell = att.length ? att.map(a => a.path).join('\n') : 'Không cần';
  let note = r[8];
  if (att.some(a => a.path.includes(BS + 'inbox' + BS))) note = [note, `Làm trước: ${att.filter(a => a.path.includes(BS + 'inbox' + BS)).map(a => a.name).join(', ')}.`].filter(Boolean).join(' ');
  out2.push([r[0], r[1], r[2], attCell, prompt, ROOT + 'inbox' + BS + r[0], r[3], r[4], r[5], r[6], note]);
}
writeFileSync(out, JSON.stringify(out2));
const esc = v => v == null ? '' : (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v);
writeFileSync(out.replace(/\.json$/, '.csv'), out2.map(r => r.map(esc).join(',')).join('\r\n') + '\r\n');
console.log(out2.length - 1, 'rows');
for (const i of [1, 2, 18*6+1, 18*6+2, 110, 120, 140, 160, 200]) if (out2[i]) console.log(out2[i][0], '|', out2[i][3].replace(/\n/g, ' ; '), '|', out2[i][4].slice(0, 120).replace(/\n/g, ' '));
