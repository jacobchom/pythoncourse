/* Cover illustrations, one per text. Light always falls from the upper left. */
const COVERS = {
  macbeth: `<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="mb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9142f"/><stop offset="1" stop-color="#5d0718"/></linearGradient>
    <linearGradient id="ms" x1="0" x2="1"><stop offset="0" stop-color="#fff3ec"/><stop offset="1" stop-color="#d9c3bd"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#mb)"/>
    <circle cx="205" cy="92" r="58" fill="#e8455a" opacity=".55"/>
    <path d="M0 300C50 262 82 288 120 268s64-46 96-22 52 10 84-14V400H0Z" fill="#470512"/>
    <path d="M0 338c60-26 110 6 160-10s90-32 140-8v80H0Z" fill="#2b030b"/>
    <g transform="rotate(14 150 180)"><path d="M150 330 132 128h18Z" fill="url(#ms)"/><path d="M150 330 168 128h-18Z" fill="#b79f9b"/>
    <path d="M96 114q54 16 108 0l3 13q-57 17-114 0Z" fill="#f2b632"/><path d="M150 119q32 4 54-5l3 13q-26 8-57 9Z" fill="#b97b12"/>
    <rect x="140" y="50" width="20" height="68" rx="5" fill="#2b030b"/><path d="M140 64h20M140 78h20M140 92h20M140 106h20" stroke="#7d1a2b" stroke-width="4"/>
    <circle cx="150" cy="42" r="14" fill="#f2b632"/><path d="M150 28a14 14 0 0 1 0 28Z" fill="#b97b12"/></g>
    <path d="M102 346c-10 15-10 26 0 26s10-11 0-26Z" fill="#e8283f"/></svg>`,
  inspector: `<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="ib" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9688d"/><stop offset="1" stop-color="#a02f57"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#ib)"/>
    <path d="M0 40h300M0 70h300" stroke="#e98fab" stroke-width="3" opacity=".6"/>
    <rect x="74" y="64" width="152" height="262" fill="#5c1531"/><rect x="88" y="78" width="124" height="248" fill="#fffdf0"/>
    <path d="M88 326h124l74 74H14Z" fill="#ffeeb0"/><path d="M0 326h74L0 400ZM226 326h74v74Z" fill="#7c1f42"/>
    <path d="M212 78 262 60v284l-50-18Z" fill="#7c1f42"/><circle cx="222" cy="210" r="5" fill="#f4c542"/>
    <path d="M118 326c-4-62-6-104 6-128 6-12 14-14 26-14s22 4 27 16c10 26 8 66 4 126Z" fill="#26101a"/>
    <path d="M150 186c12 0 22 4 27 16 10 26 8 66 4 124h-24Z" fill="#120609"/>
    <ellipse cx="150" cy="164" rx="17" ry="20" fill="#26101a"/><path d="M116 152q34 12 68 0l-10-6c-2-22-10-30-24-30s-22 8-24 30Z" fill="#120609"/>
    <path d="m118 326 64 0 34 74H60Z" fill="#c9a24c" opacity=".55"/></svg>`,
  jekyll: `<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="jb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2118"/><stop offset="1" stop-color="#8a5637"/></linearGradient>
    <clipPath id="jl"><rect width="150" height="400"/></clipPath><clipPath id="jr"><rect x="150" width="150" height="400"/></clipPath></defs>
    <rect width="300" height="400" fill="url(#jb)"/><rect x="150" width="150" height="400" fill="#1d100c" opacity=".55"/>
    <circle cx="58" cy="78" r="42" fill="#f3d9a0" opacity=".35"/><circle cx="58" cy="78" r="16" fill="#ffeec2"/>
    <g clip-path="url(#jl)"><path d="M60 400c4-70 40-84 66-92v-24c-20-12-30-36-30-66 0-44 22-66 54-66v248Z" fill="#f0dcc0"/>
    <path d="M150 400V318l-26-8c-30 10-58 26-64 90Z" fill="#2a1a15"/><path d="M150 330l-20-16 4 40Z" fill="#fff"/>
    <path d="M78 158h72V62h-46v78l-26 6Z" fill="#17100e"/><path d="M104 122h46v14h-46Z" fill="#9c2a2a"/>
    <path d="M112 212q12-8 24 0-12 8-24 0Z" fill="#2a1a15"/><path d="M126 260q12 4 24 3" stroke="#8d6650" stroke-width="4" fill="none"/></g>
    <g clip-path="url(#jr)"><path d="M150 400V146c40-8 62 20 60 62-2 20 8 26 6 38s-14 10-16 22-12 26-26 30v14c38 10 66 30 70 88Z" fill="#5f7a4e"/>
    <path d="M150 400V146c14-3 30 0 40 10-24 40-8 90-24 140-4 40-6 70-6 104Z" fill="#7f9a66"/>
    <path d="M150 158c20 0 48 8 62 34 8-40-6-74-34-84 2 8 0 12-4 14-4-12-14-18-24-20Z" fill="#120a08"/>
    <path d="M162 204l34 10q-18 14-34-10Z" fill="#ffe27a"/><circle cx="180" cy="211" r="4" fill="#120a08"/>
    <path d="M150 262q24 14 46-6l-6 18q-20 14-40 6Z" fill="#120a08"/><path d="M160 267l5 10 6-9Zm16 0 5 8 5-11Z" fill="#fff"/></g>
    <path d="M0 356c50-22 90 12 150-4s100-22 150 0v48H0Z" fill="#c69a72" opacity=".55"/><path d="M0 120c60-16 120 10 190-6s80 4 110-6v18c-60 14-120-6-180 8S40 124 0 138Z" fill="#c69a72" opacity=".25"/></svg>`,
  poems: `<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="pb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c78bd"/><stop offset=".62" stop-color="#8fd0ea"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#pb)"/><circle cx="92" cy="150" r="50" fill="#ffe16b"/>
    <path d="M168 232v-72h16v-26h18v26h12v-44h22v44h12v-20h20v20h32v72Z" fill="#4c93c1"/>
    <path d="M176 172h6m10 0h6m24-30h6m-6 16h6m24 14h6m14 0h6" stroke="#ffe16b" stroke-width="6"/>
    <path d="M0 232h300v168H0Z" fill="#0b4f86"/><path d="M50 246h84M62 260h60M74 274h36" stroke="#ffe16b" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <path d="M0 292c40-20 70 16 116 0s80-20 122 0 44 4 62-4v112H0Z" fill="#083c68"/>
    <path d="M0 400v-34c60-34 120-30 170-12 50 16 90 18 130 10v36Z" fill="#f2cf8d"/><path d="M0 400v-14c70-24 150-12 210 2 40 8 66 8 90 4v8Z" fill="#d6a95c"/>
    <path d="M118 84c26-22 48-18 62 6 18-20 44-22 70-4-28-2-46 6-62 30-6 8-18 8-24-2-10-20-26-30-46-30Z" fill="#fff"/><path d="M180 90c18-20 44-22 70-4-28-2-46 6-62 30Z" fill="#cfe3ef"/>
    <path d="M40 212c14-10 24-8 30 2 8-10 20-10 32-2-14 0-22 4-28 12-10-10-18-12-34-12Z" fill="#083c68"/></svg>`,
};
