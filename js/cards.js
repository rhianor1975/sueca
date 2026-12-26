// The card pictures, all drawn in code.
(function (root) {
const COL={h:'#d3142b',d:'#e2660a',c:'#0b7a3c',s:'#17306e'},PTS={A:11,7:10,K:4,J:3,Q:2};
const P={h:'M0 45C-60 5-48-42-22-42-8-42 0-30 0-20 0-30 8-42 22-42 48-42 60 5 0 45Z',d:'M0-48L36 0 0 48-36 0Z',
s:'M0-48C12-22 46-6 46 16 46 38 16 40 6 24 8 38 14 44 20 47L-20 47C-14 44-8 38-6 24-16 40-46 38-46 16-46-6-12-22 0-48Z',
c:'M0-46A21 21 0 0 1 17-12 21 21 0 1 1 7 20C8 36 14 43 20 46L-20 46C-14 43-8 36-7 20A21 21 0 1 1-17-12 21 21 0 0 1 0-46Z'};
const suit=(s,x,y,k,r=0,f=COL[s])=>`<path d="${P[s]}" fill="${f}" transform="translate(${x} ${y}) rotate(${r}) scale(${k})"/>`;
const PIP={2:[[100,75],[100,205]],3:[[100,68],[100,140],[100,212]],4:[[68,75],[132,75],[68,205],[132,205]],5:[[68,75],[132,75],[100,140],[68,205],[132,205]],6:[[68,70],[132,70],[68,140],[132,140],[68,210],[132,210]],7:[[68,66],[132,66],[100,103],[68,140],[132,140],[68,214],[132,214]]};
function bust(r,s){const c=COL[s],hair=r=='K'?'#6b4a2b':r=='Q'?'#8a3b12':'#2e2320';
let g=`<path d="M46 140C46 108 68 98 100 98S154 108 154 140Z" fill="${c}"/><path d="M84 98L100 140 116 98Z" fill="#fff6dc"/><path d="M46 140C46 108 68 98 84 98L92 118 70 140ZM154 140C154 108 132 98 116 98L108 118 130 140Z" fill="#f5b921"/><path d="M52 140C52 115 68 104 82 102L86 116 64 140ZM148 140C148 115 132 104 118 102L114 116 136 140Z" fill="${c}"/>`;
if(r=='Q')g+=`<path d="M74 70C70 45 130 45 126 70L130 104 116 100 84 100 70 104Z" fill="${hair}"/>`;else g+=`<path d="M78 74C74 48 126 48 122 74L122 88 78 88Z" fill="${hair}"/>`;
g+=`<ellipse cx="100" cy="78" rx="18" ry="22" fill="#f3c9a0"/><path d="M90 76h6M104 76h6" stroke="#2a1a12" stroke-width="3" stroke-linecap="round"/><path d="M94 89q6 4 12 0" stroke="#b03a2e" stroke-width="2.5" fill="none"/>`;
if(r=='K')g+=`<path d="M82 82C82 112 118 112 118 82 112 92 88 92 82 82Z" fill="${hair}"/><path d="M74 60L70 34 86 47 100 28 114 47 130 34 126 60Z" fill="#f5b921" stroke="#8d5d00" stroke-width="2"/><circle cx="100" cy="51" r="5" fill="${c}"/>`;
if(r=='Q')g+=`<path d="M79 60Q100 48 121 60L124 44 112 50 100 36 88 50 76 44Z" fill="#f5b921" stroke="#8d5d00" stroke-width="2"/><circle cx="100" cy="112" r="5" fill="#f5b921"/>`;
if(r=='J')g+=`<path d="M72 60C74 38 122 34 130 56Z" fill="${c}"/><path d="M72 60L130 56 131 62 72 66Z" fill="#f5b921"/><path d="M122 50C140 40 146 26 140 20 130 24 120 34 118 50Z" fill="#fff6dc" stroke="${c}" stroke-width="2"/>`;return g}
function face(r,s,ranks){let b='',c=COL[s],t=ranks[r]||r;
if(PIP[r])b=PIP[r].map(([x,y])=>suit(s,x,y,.4,y>140?180:0)).join('');
else if(r=='A')b=`<circle cx="100" cy="140" r="58" fill="none" stroke="#f5b921" stroke-width="4"/>${[...Array(12)].map((_,i)=>`<circle cx="100" cy="74" r="4.5" fill="${c}" transform="rotate(${i*30} 100 140)"/>`).join('')}${suit(s,100,140,.86)}`;
else b=`<rect x="44" y="24" width="112" height="232" rx="8" fill="#fdf3d3" stroke="${c}" stroke-width="3"/>${bust(r,s)}<g transform="rotate(180 100 140)">${bust(r,s)}</g><path d="M46 140H154" stroke="#f5b921" stroke-width="5"/>`;
const ix=`<text x="24" y="44" font-family="Georgia,serif" font-weight="700" font-size="46" text-anchor="middle" fill="${c}">${t}</text>${suit(s,24,67,.33)}`;
const badge=PTS[r]?`<circle cx="24" cy="108" r="17" fill="#f5b921" stroke="#8d5d00" stroke-width="2"/><text x="24" y="116" font-size="22" font-weight="800" text-anchor="middle" fill="#3b2500">${PTS[r]}</text>`:'';
return `<rect x="1" y="1" width="198" height="278" rx="16" fill="#fffefa" stroke="#b9b29c" stroke-width="2"/>${b}${ix}<g transform="rotate(180 100 140)">${ix}</g>${badge}`}
const tile=(id,n)=>`<pattern id="${id}" width="${n}" height="${n}" patternUnits="userSpaceOnUse"><g transform="scale(${n/44})"><rect width="44" height="44" fill="var(--tile)"/><path d="M0 0H44V44H0Z" fill="none" stroke="var(--ink)" stroke-width="1.5"/>${[0,90,180,270].map(a=>`<g transform="rotate(${a} 22 22)"><path d="M22 22C12 14 14 6 22 2 30 6 32 14 22 22Z" fill="var(--ink)"/><path d="M0 0H13A13 13 0 0 1 0 13Z" fill="var(--ink)"/><path d="M0 0H6A6 6 0 0 1 0 6Z" fill="var(--sun)"/></g>`).join('')}<circle cx="22" cy="22" r="5" fill="var(--sun)"/></g></pattern>`;
const back=`<rect x="1" y="1" width="198" height="278" rx="16" fill="#fff" stroke="#0003"/><rect x="11" y="11" width="178" height="258" rx="9" fill="url(#backTile)" stroke="var(--ink)" stroke-width="4"/>`;
const suitIcon=(s)=>`<svg viewBox="-60 -60 120 120"><circle r="58" fill="#fffefa"/>${suit(s,0,3,.88)}</svg>`;
root.SuecaCards={face,back,tile,suitIcon};
})(globalThis);
