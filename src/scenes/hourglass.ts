let serial = 0;

// Driven solely by the level clock. Suspended scenes cannot keep spilling sand.
export function installHourglass(host: HTMLElement) {
  const id = 'sand-' + serial++;
  host.setAttribute('aria-hidden', 'true');
  host.innerHTML = `<svg viewBox="0 0 64 84" xmlns="http://www.w3.org/2000/svg" focusable="false">
    <defs>
      <linearGradient id="${id}-brass" x2="0" y2="100%">
        <stop stop-color="#fff6a0"/><stop offset=".28" stop-color="#ffcf51"/>
        <stop offset=".68" stop-color="#ef8e22"/><stop offset="1" stop-color="#af4a18"/>
      </linearGradient>
      <linearGradient id="${id}-rod">
        <stop stop-color="#a74819"/><stop offset=".35" stop-color="#fff09c"/>
        <stop offset=".57" stop-color="#ffb538"/><stop offset="1" stop-color="#873514"/>
      </linearGradient>
      <linearGradient id="${id}-glass">
        <stop stop-color="#5da6c6"/><stop offset=".26" stop-color="#d7faff"/>
        <stop offset=".64" stop-color="#fbffff"/><stop offset="1" stop-color="#65b9de"/>
      </linearGradient>
      <linearGradient id="${id}-gold" x2=".25" y2="1">
        <stop stop-color="#fff17c"/><stop offset=".58" stop-color="#ffbf16"/><stop offset="1" stop-color="#f4810d"/>
      </linearGradient>
      <clipPath id="${id}-inside"><path d="M15 13Q15 28 30 40V44Q15 55 15 71H49Q49 55 34 44V40Q49 28 49 13Z"/></clipPath>
    </defs>
    <g stroke="#652a14" stroke-width="2.7" stroke-linejoin="round">
      <rect x="6" y="9" width="7" height="66" rx="3" fill="url(#${id}-rod)"/>
      <rect x="51" y="9" width="7" height="66" rx="3" fill="url(#${id}-rod)"/>
      <path fill="url(#${id}-glass)" d="M13 10Q12 29 28 41V43Q12 55 13 74H51Q52 55 36 43V41Q52 29 51 10Z"/>
    </g>
    <g clip-path="url(#${id}-inside)">
      <g fill="url(#${id}-gold)" stroke="#ee8a0d" stroke-width="1.3">
        <path data-top=""/>
      </g>
      <g data-flow="" stroke-linecap="round">
        <path d="M32 39V70" stroke="#efa526" stroke-width="1.6"/>
        <path data-grains="" d="M32 38V71" stroke="#fff475" stroke-width="3" stroke-dasharray="1.5 5.5"/>
      </g>
      <path data-heap="" fill="url(#${id}-gold)" stroke="#ee8a0d" stroke-width="1.3"/>
    </g>
    <path d="M19 17Q20 25 24 29M20 60L19 64M44 55L46 60" fill="none" stroke="white" stroke-width="3.6" stroke-linecap="round" opacity=".87"/>
    <g fill="url(#${id}-brass)" stroke="#682c12" stroke-width="3">
      <rect x="2" y="2" width="60" height="12" rx="5"/>
      <rect x="2" y="70" width="60" height="12" rx="5"/>
    </g>
    <path d="M8 6H44M49 6H54M8 74H36" stroke="#fff4ae" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
  const top = host.querySelector('[data-top]')!;
  const heap = host.querySelector('[data-heap]')!;
  const flow = host.querySelector('[data-flow]')!;
  const grains = host.querySelector('[data-grains]')!;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let lastFrame = -1, lastAmount = -1;
  return (seconds: number, capacity: number, elapsed: number) => {
    const frame = Math.floor(elapsed * 24);
    const fraction = Math.min(1, Math.max(0, seconds / Math.max(capacity, 1)));
    const amount = Math.ceil(fraction * 1000);
    if (lastAmount !== amount) {
      lastAmount = amount;
      // Account for both bulbs narrowing near the neck.
      const y = 41 - Math.sqrt(fraction) * 25;
      const base = 71 - (1 - Math.sqrt(fraction)) * 24;
      const peak = base - Math.min(6, (71 - base) * 1.3);
      top.setAttribute('d', seconds > 0 ? `M12 ${y}Q32 ${y+3} 52 ${y}V42H12Z` : '');
      heap.setAttribute('d', `M12 ${base+2}Q24 ${base} 32 ${peak}Q40 ${base} 52 ${base+2}V72H12Z`);
      flow.setAttribute('visibility', seconds > 0 ? 'visible' : 'hidden');
      host.classList.toggle('low-sand', seconds <= 15);
    }
    if (lastFrame === frame || reduced || seconds <= 0) return;
    lastFrame = frame;
    grains.setAttribute('stroke-dashoffset', String(-(frame % 6) * 7 / 6));
  };
}
