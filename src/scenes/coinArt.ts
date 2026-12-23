import coin from '../assets/restory/icons/coin.svg?raw';

// One die for the wallet, the basket and every bundle. The symbols stay local
// to each SVG so these also work offline inside the standalone HTML.
const face = coin.slice(coin.indexOf('>') + 1, coin.lastIndexOf('</svg>'));
function art(width: number, body: string) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 116">
    <defs><g id="token">${face}</g>
    <linearGradient id="blue" x2=".18" y2="1"><stop stop-color="#9cefff"/><stop offset=".48" stop-color="#489af6"/><stop offset="1" stop-color="#4853b7"/></linearGradient>
    <linearGradient id="leather" x2=".25" y2="1"><stop stop-color="#ffe8a2"/><stop offset=".6" stop-color="#ec9444"/><stop offset="1" stop-color="#ac5127"/></linearGradient></defs>
    ${body}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
}
function token(x:number, y:number, size:number, height=size, angle=0) {
  return `<use href="#token" transform="translate(${x} ${y}) scale(${size/100} ${height/100}) rotate(${angle} 50 50)"/>`;
}
function pile(x:number, y:number, size:number, count:number) {
  return Array.from({length:count},(_,i)=>token(x,y-i*size*.15,size,size*.65)).join('');
}
const basket = art(132,`
  <g stroke="#fffaf0" stroke-width="9" stroke-linejoin="round" fill="#fffaf0">
    <path d="M10 44 31 32Q34 3 64 10L82 7 110 15 114 36 124 44 112 93 69 110 21 94Z"/>
  </g>
  <g stroke="#233473" stroke-width="3" stroke-linejoin="round">
    <path fill="#263380" d="M8 44 65 25 124 43 110 86 60 102 22 85Z"/>
    <rect x="62" y="11" width="47" height="50" rx="7" fill="url(#blue)" transform="rotate(11 86 36)"/>
    <path d="M71 18 105 25 100 49 67 44Z" fill="#27375a"/>
    <path d="M76 26 97 30" stroke="#f77543" stroke-width="6"/>
  </g>
  ${token(20,6,65)}
  <g stroke="#24367d" stroke-width="3" stroke-linejoin="round">
    <path fill="url(#blue)" d="M12 48 68 61 120 48 111 92 68 109 22 93Z"/>
    <path fill="#323b91" opacity=".52" d="M68 61 120 48 111 92 68 109Z"/>
    <path d="M30 65 34 86M45 69 48 91M59 73 60 96M80 73 78 95M95 69 91 91M108 64 103 85" stroke-width="7" stroke-linecap="round"/>
    <path fill="url(#blue)" d="M8 42 68 55 124 41 122 54 68 69 10 55Z"/>
    <path d="M13 45 68 58 119 45" stroke="#adfaff" fill="none"/>
    <rect x="84" y="40" width="13" height="34" rx="5" fill="#4458b7" transform="rotate(14 91 57)"/>
  </g>`);
const pouch = `<path d="M40 33Q88 50 135 30Q130 49 146 74Q161 114 90 111Q15 115 30 74Z" fill="url(#leather)" stroke="#974421" stroke-width="3"/>
<ellipse cx="88" cy="33" rx="49" ry="15" fill="#783021" stroke="#ffc25e" stroke-width="5"/>
${token(43,4,44)+token(73,0,45)+token(101,13,35)+token(61,49,54)}`;
function caseArt(open:boolean) {
  return `<g stroke="#253950" stroke-width="3" stroke-linejoin="round">
    <path fill="${open?'url(#blue)':'#3bada7'}" d="M43 60 55 13Q57 4 69 5L145 12Q155 13 151 25L141 69Z"/>
    <path fill="${open?'#9b3e32':'#145859'}" d="M54 55 65 15 141 22 132 62Z"/>
    <path fill="${open?'url(#blue)':'#55c5ae'}" d="M18 49 142 55 136 96 69 109 21 93Z"/>
    <path fill="#422739" d="M18 49 77 37 142 55 72 77Z"/>
    </g>${token(50,24,47)+token(86,28,46)+token(26,39,43)+token(60,39,48)}
    <path d="M20 54 72 77 141 57" stroke="#afecff" stroke-width="6" fill="none"/>
    <rect x="62" y="73" width="20" height="16" rx="4" fill="#ffcc63" stroke="#713418" stroke-width="3"/>`;
}
export function registerCoinArt(images:Map<string,string>) {
  images.set('icons/store',basket);
  images.set('shop/coins-1', images.get('icons/coin')!);
  const packs=[
    token(17,42,72)+token(76,42,72)+token(49,0,73),
    pile(10,60,85,5)+token(83,36,72,78,-16),
    pouch+pile(3,84,45,2),
    caseArt(false)+pile(0,83,46,3)+token(38,84,32)+token(116,69,46),
    caseArt(true)+pile(2,82,50,5)+pile(108,80,55,4)+token(76,83,33),
  ];
  packs.forEach((pack,i)=>images.set('shop/coins-'+(i+2),art(166,pack)));
}
