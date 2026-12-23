import coin from '../assets/restory/icons/coin.svg?raw';

// Share the wallet's die. Each SVG is self-contained for the offline build.
const face = coin.slice(coin.indexOf('>') + 1, coin.lastIndexOf('</svg>'));
function glaze(id: string, light: string, mid: string, dark: string) {
  return `<linearGradient id="${id}" x2=".12" y2="1">
    <stop stop-color="${light}"/><stop offset=".46" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
  </linearGradient>`;
}
const blue = glaze('blue', '#9ae9ff', '#528af5', '#393da1');
const brass = glaze('brass', '#fff6ad', '#ffc33f', '#ce6414');
const leather = glaze('leather', '#ffeab4', '#ecab57', '#b55423');
const teal = glaze('teal', '#8ff4e3', '#2bb7b2', '#166077');
const enamel = glaze('enamel', '#ffaf77', '#f04e38', '#922342');

function art(width: number, body: string, paints = '') {
  const symbols = body.includes('#token') ? `<g id="token">${face}</g>` : '';
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 116">
    <defs>${symbols}${paints}</defs>
    <g stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
}
function token(x:number, y:number, size:number, height=size, angle=0) {
  return `<use href="#token" transform="translate(${x} ${y}) scale(${size/100} ${height/100}) rotate(${angle} 50 50)"/>`;
}
function pile(x:number, y:number, size:number, count:number) {
  return Array.from({length:count},(_,i)=>token(x,y-i*size*.15,size,size*.62)).join('');
}

// All three layers use the same viewBox, including the moving coin. The lip
// hides the bottom of the coin even on screens with a short Home button.
const back = art(132,`
  <path fill="#222354" stroke="#fff8de" stroke-width="8" d="M8 43 65 25 124 41 110 86 60 102 22 85Z"/>
  <g transform="rotate(13 90 34)">
    <rect x="65" y="8" width="46" height="56" rx="8" fill="url(#blue)" stroke="#fff8de" stroke-width="7"/>
    <rect x="65" y="8" width="46" height="56" rx="8" fill="url(#blue)" stroke="#21295e" stroke-width="3"/>
    <rect x="72" y="15" width="32" height="38" rx="4" fill="#272d59"/>
    <rect x="77" y="20" width="22" height="9" rx="2" fill="url(#enamel)"/>
    <path d="M92 37h7M92 43h7" stroke="#9dceec" stroke-width="3"/>
  </g>`,blue+enamel);
const jumpingCoin = art(132,`
  <circle cx="51" cy="38" r="35" fill="#fff8de"/>${token(17,5,68)}`);
const front = art(132,`
  <path fill="#fff8de" stroke="#fff8de" stroke-width="9" d="M8 43 68 55 124 41 113 93 68 109 20 93Z"/>
  <g stroke="#202965" stroke-width="3">
    <path fill="url(#blue)" d="M12 48 68 61 120 48 112 88Q112 93 107 94L74 107Q68 110 61 107L25 94Q20 92 20 87Z"/>
    <path fill="#252678" opacity=".43" d="M68 61 120 48 111 92 68 109Z"/>
    <path d="M30 65 34 85M45 69 48 90M59 73 60 94M80 73 78 94M95 69 91 90M108 64 103 84" stroke-width="7"/>
    <path fill="url(#blue)" d="M8 42 68 55 124 41 122 54 68 69 10 55Z"/>
    <path d="M13 46 68 58 119 45M27 90 60 102" stroke="#b2f8ff" stroke-width="2.5" fill="none"/>
    <path d="M101 45 94 69Q92 77 85 75Q79 74 81 67L87 48Z" fill="#4254b0"/>
    <circle cx="88" cy="68" r="4" fill="#ffe58d" stroke-width="2"/>
  </g>`,blue);

const pouch = `
  <path d="M48 39Q30 30 39 21Q74 9 125 18Q146 22 126 40Q160 71 143 97Q113 116 50 104Q12 93 48 39Z" fill="url(#leather)" stroke="#853916" stroke-width="3"/>
  <ellipse cx="86" cy="27" rx="49" ry="14" fill="#7a3218" stroke="#ffc662" stroke-width="4"/>
  ${token(42,6,40)+token(73,0,42)+token(101,10,34)+token(64,16,36)}
  <path d="M37 27Q77 46 135 26L127 44Q88 59 46 44Z" fill="url(#leather)" stroke="#974421" stroke-width="3"/>
  <path d="M47 42Q87 56 128 41M122 46Q143 45 151 67M122 46Q133 54 133 72" fill="none" stroke="#99341e" stroke-width="8"/>
  <path d="M47 41Q87 55 128 40M122 45Q143 44 151 66M122 45Q133 53 133 71" fill="none" stroke="#ff6944" stroke-width="4"/>
  <path d="M63 53 54 68M112 52 119 64" stroke="#b9662e" stroke-width="4"/>
  ${token(64,51,49)+pile(5,81,53,3)+token(108,84,54,29,16)}`;
const purse = `
  <path d="M32 45Q28 0 82 6Q135 2 142 52L151 81Q141 112 62 105Q4 100 22 64Z" fill="url(#teal)" stroke="#213858" stroke-width="4"/>
  <path d="M32 51Q28 13 83 15Q139 14 138 53Q106 97 32 51Z" fill="#10394b" stroke="#ffc34c" stroke-width="4"/>
  <circle cx="77" cy="10" r="8" fill="url(#brass)" stroke="#833914" stroke-width="2"/>
  <circle cx="94" cy="10" r="8" fill="url(#brass)" stroke="#833914" stroke-width="2"/>
  ${token(38,25,48)+token(77,21,52)+token(61,36,45)+token(97,44,39)}
  <path d="M25 50Q82 80 139 48Q163 71 140 95Q97 116 48 102Q6 92 25 50Z" fill="url(#teal)" stroke="#213858" stroke-width="3"/>
  <path d="M26 51Q82 81 139 49" fill="none" stroke="#ffe582" stroke-width="7"/>
  <path d="M32 64Q80 91 135 61" fill="none" stroke="#a2fbea" stroke-width="2" stroke-dasharray="4 5"/>
  <rect x="74" y="60" width="24" height="18" rx="6" fill="url(#brass)" stroke="#833914" stroke-width="3"/>
  ${pile(2,79,55,4)+token(39,83,49,31)+token(109,64,55,49,-15)}`;
const toolbox = `
  <g stroke="#462543" stroke-width="3">
    <path d="M66 16 69 6 106 4 109 16" fill="none" stroke-width="8"/>
    <path d="M31 65 38 19Q39 14 47 14L139 9Q149 9 149 20L146 68Z" fill="url(#enamel)"/>
    <path d="M42 61 48 23 139 18 136 58Z" fill="#772440"/>
    <path d="M15 64 45 45 146 46 136 95 106 108 20 97Z" fill="#372141"/>
  </g>
  ${token(46,23,44)+token(84,18,49)+token(67,35,42)+token(28,41,41)+token(103,33,38)}
  <path d="M15 59 108 67 147 47 143 90 107 107 19 98Z" fill="url(#blue)" stroke="#262356" stroke-width="4"/>
  <path d="M108 68 146 49 143 89 107 106Z" fill="#303376"/>
  <path d="M15 59 108 67 147 47" fill="none" stroke="#fece53" stroke-width="6"/>
  <rect x="63" y="59" width="21" height="20" rx="4" fill="url(#brass)" stroke="#833914" stroke-width="3" transform="rotate(5 74 69)"/>
  <circle cx="73" cy="68" r="3" fill="#833914"/>
  ${pile(1,81,53,5)+pile(111,80,54,3)+token(42,84,45,29)+token(76,74,42,41,-17)}`;

export function registerCoinArt(images:Map<string,string>) {
  images.set('icons/store',back);
  images.set('icons/store-coin',jumpingCoin);
  images.set('icons/store-front',front);
  images.set('shop/coins-1', images.get('icons/coin')!);
  images.set('shop/coins-2', art(166,token(17,42,72)+token(76,42,72)+token(49,0,73)));
  images.set('shop/coins-3', art(166,pile(9,59,88,5)+token(83,39,75,73,-16)));
  images.set('shop/coins-4', art(166,pouch,leather));
  images.set('shop/coins-5', art(166,purse,teal+brass));
  images.set('shop/coins-6', art(166,toolbox,blue+enamel+brass));
}
