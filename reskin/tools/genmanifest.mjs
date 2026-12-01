import { readFileSync, writeFileSync } from 'node:fs';
const out = process.argv[2];
const A = [];
const add = (file, size, alpha, priority, group, use) => A.push({ file, size, alpha, priority, group, use });
const CH = ['kai','bin','vy','hoang','nina','lena','tuan','sau','ken','hana','long','duc','bao','linh','ha','mai','nhi','tu'];
for (const id of CH) {
  add(`char_${id}_ref.png`, '1024x1536', true, 1, 'character', 'reference sheet; transparent so it can double as the idle image');
  for (const s of ['idle','happy','sad','surprised','hold']) add(`char_${id}_${s}.png`, '1024x1536', true, 1, 'character', `counter bust, state ${s}`);
  for (const s of ['cheer','annoyed','wink']) add(`char_${id}_${s}.png`, '1024x1536', true, 2, 'character', `counter bust, state ${s}`);
}
for (const t of ['morning','noon','evening','night']) add(`bg_street_${t}.png`, '1024x1024', false, 1, 'background', `street seen through the shop window (${t})`);
add('ui_paw_pointer.png', '1024x1024', true, 1, 'ui', 'tutorial pointer (replaces the yellow hand)');
add('logo_title.png', '1536x1024', true, 1, 'brand', 'game logo');
add('app_icon.png', '1024x1024', false, 1, 'brand', 'app / PWA icon');
for (const f of ['tex_wall_interior','tex_counter_wood','tex_bench_wood']) add(`${f}.png`, '1024x1024', false, 2, 'texture', 'seamless tile');
add('bg_collection.png', '1024x1536', false, 2, 'background', 'collection screen wall');
const ui = [['ui_panel','1024x1024','popup / card panel (9-slice)'],['ui_dialog','1536x1024','dialogue box (9-slice)'],
  ['ui_btn_green','1536x1024','main button (9-slice)'],['ui_btn_orange','1536x1024','secondary button'],['ui_btn_blue','1536x1024','info button'],['ui_btn_gray','1536x1024','disabled button'],
  ['ui_btn_round','1024x1024','round icon button'],['ui_hanging_sign','1536x1024','Collection / Renovate hanging sign (9-slice)'],
  ['ui_cash_bar','1536x1024','money bar (9-slice)'],['ui_notepad','1024x1024','task notepad'],['ui_receipt','1024x1536','receipt paper'],
  ['ui_calendar','1024x1024','day calendar'],['ui_badge_broken','1024x1024','broken part badge'],['ui_badge_dirty','1024x1024','dirty part badge'],
  ['ui_shelf_plank','1536x1024','collection shelf plank']];
for (const [f,s,u] of ui) add(`${f}.png`, s, true, 2, 'ui', u);
for (const i of ['coin','settings','hint','collection','renovate','sound','music','vibrate','close','star','check','lock']) add(`icon_${i}.png`, '1024x1024', true, 2, 'icon', `UI icon: ${i}`);
for (const k of ['warmSecret','firstPhoto','summerSong','oneMoreRound','familyMelody','shopStories','photoWall','jasmine','exhibition']) add(`icon_keep_${k}.png`, '1024x1024', true, 3, 'icon', `keepsake ${k}`);
for (const k of ['helpers','sound','time','craft']) add(`icon_album_${k}.png`, '1024x1024', true, 3, 'icon', `album ${k}`);
for (const k of ['workbench','counter','shelf','decor']) add(`icon_track_${k}.png`, '1024x1024', true, 3, 'icon', `interior track ${k}`);
for (const [f, s, u] of [
  ['decal_sticker_paw','1024x1024','sticker on a gadget'],['decal_sticker_heart','1024x1024','sticker on a gadget'],['decal_sticker_star','1024x1024','sticker on a gadget'],
  ['decal_sticker_leaf','1024x1024','sticker on a gadget'],['decal_sticker_fruit','1024x1024','sticker on a gadget'],['decal_brand_badge','1024x1024','brand plaque on gadgets'],
  ['decal_box_label','1536x1024','shipping label on the parcel'],['decal_box_tape','1536x1024','packing tape on the parcel'],
  ['tex_box_cardboard','1024x1024','parcel cardboard (seamless)'],['tex_cutting_mat','1024x1024','workbench cutting mat (seamless)'],
  ['screen_phone','1024x1024','phone screen when powered on'],['screen_handheld','1024x1024','handheld console screen when powered on'],
  ['screen_watch','1024x1024','watch face when powered on'],['screen_camera','1024x1024','camera viewfinder when powered on'],
  ['fx_dust_tile','1024x1024','dust layer to clean (seamless)'],['fx_grime_tile','1024x1024','grime layer to clean (seamless)'],
  ['fx_fingerprint','1024x1024','fingerprints to polish off'],['fx_foam','1024x1024','soap foam left by the sponge'],
  ['tool_brush','1024x1024','cleaning brush (top view)'],['tool_sponge','1024x1024','sponge (top view)'],['tool_cloth','1024x1024','polishing cloth (top view)'],['tool_screwdriver','1024x1024','screwdriver (top view)']]) {
  const opaque = f.startsWith('tex_') || f.startsWith('screen_');
  add(`${f}.png`, s, !opaque, 2, f.startsWith('tool_') ? 'tool' : 'detail', u);
}
// the cleaning and repair tools still drawn in code (section 6.4)
for (const [f, u] of [['tool_foamer','foam spray bottle'],['tool_mister','glass-cleaner spray'],['tool_hose','water spray gun'],['tool_dryer','hair dryer'],['tool_blower','air-blower bulb'],
  ['tool_solder_iron','soldering iron'],['tool_slime_gel','cleaning gel'],['tool_wind_key','winding key'],['tool_pencil','pencil (tape rewind)'],['tool_screw_dish','screw dish']]) add(`${f}.png`, '1024x1024', true, 2, 'tool', u);
// the storefront (home) and the renovation screen (section 6.5): sizes and priorities live in shop_meta.json
const SHOP = JSON.parse(readFileSync(new URL('./shop_meta.json', import.meta.url), 'utf8'));
for (const [f, m] of Object.entries(SHOP)) if (f !== '_cols') add(f, m[0], m[1], m[2], 'shop', `${m[3]} (${m[6]})`);
writeFileSync(out, JSON.stringify({ inbox: 'reskin/inbox', assets: A }, null, 1) + '\n');
const c = p => A.filter(a => a.priority === p).length;
console.log('total', A.length, 'P1', c(1), 'P2', c(2), 'P3', c(3));
