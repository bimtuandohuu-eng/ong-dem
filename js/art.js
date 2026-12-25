// Hình vẽ: biểu tượng, Ong Đêm, căn cứ và vũ trụ
const P={
home:'<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" fill="#d91e30"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="3" fill="none"/><path d="M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2H3z" fill="#d91e30"/><path d="M8 3v4M16 3v4M7 14h3M14 14h3M7 17.500h3"/>',
list:'<rect x="4" y="3" width="16" height="18" rx="3" fill="none"/><path d="m7 9 1.500 1.500L11 8M7 15l1.500 1.500L11 14M14 9.500h3M14 15.500h3"/>',
gift:'<path d="M4 11h16v10H4z" fill="#d91e30"/><path d="M3 7h18v4H3z" fill="#d91e30"/><path d="M12 7v14M12 7C8 7 6 2.500 9 2.500S12 7 12 7s0-4.500 3-4.500S16 7 12 7z" fill="none"/>',
bag:'<path d="M8 6V5a4 4 0 0 1 8 0v1" fill="none"/><path d="M4 12a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#d91e30"/><rect x="7.500" y="13" width="9" height="8" rx="1.500" fill="#d91e30"/><path d="M9 9h6M12 13v3"/>',
clock:'<path d="M5 4 2.500 6.500M19 4l2.500 2.500M7 20l-1.500 2M17 20l1.500 2"/><circle cx="12" cy="13" r="8.500" fill="none"/><path d="M12 8v5l3 2"/>',
moon:'<rect x="3" y="4" width="18" height="17" rx="4" fill="none"/><path d="M14 8a5 5 0 1 0 3 8 5 5 0 0 1-3-8z" fill="#d91e30"/>',
star:'<path d="m12 2.500 2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.900z" fill="#d91e30"/>',
fire:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z" fill="#d91e30"/>',
play:'<path d="M8 5v14l11-7z" fill="currentColor"/>',plus:'<path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="3.500"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',ok:'<path d="m5 12.500 5 5L19 7" stroke-width="3.500"/>',
heart:'<path d="M12 20S3 15 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 15 12 20 12 20z" fill="#d91e30"/>',
hand:'<circle cx="8" cy="8" r="4" fill="#d91e30"/><circle cx="17" cy="10" r="3" fill="#d91e30"/><path d="M2 21c0-8 12-8 12 0zM14 21h8c0-5-4-7-7-5" fill="none"/>',
num:'<rect x="4" y="2.500" width="16" height="19" rx="3" fill="none"/><path d="M8 7h8M8 12h1M12 12h1M16 12h.500M8 16.500h1M12 16.500h1M16 16.500h.500"/>',
book:'<path d="M12 6C9 3.500 5 4 2.500 5v14c3-1 6.500-1 9.500 1 3-2 6.500-2 9.500-1V5C19 4 15 3.500 12 6zM12 6v14" fill="none"/>',
abc:'<path d="M3 4h18v12h-9l-5 5v-5H3z" fill="none"/><path d="m8.500 13 3.500-7 3.500 7M10 11h4"/>',
lab:'<path d="M9 3h6M10 3v6L4 19a1.500 1.500 0 0 0 1.500 2h13a1.500 1.500 0 0 0 1.500-2L14 9V3" fill="none"/><path d="M7 15h10"/>',
map:'<circle cx="12" cy="12" r="9" fill="none"/><path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18" fill="none"/>',
art:'<path d="M12 3a9 9 0 1 0 0 18c3 0 1-3 2.500-4.500S21 16 21 12a9 9 0 0 0-9-9z" fill="none"/><path d="M8 9h.100M13 7h.100M7 14h.100M17 11h.100" stroke-width="3"/>',
note:'<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.800" fill="none"/><circle cx="17.500" cy="16" r="2.800" fill="none"/>',
ball:'<circle cx="12" cy="12" r="9" fill="none"/><path d="m12 8 4 3-1.500 4.500h-5L8 11zM12 3v5M16 11l5-1M14.500 15.500l3 4M9.500 15.500l-3 4M8 11l-5-1"/>',
pc:'<rect x="3" y="4" width="18" height="12" rx="2" fill="none"/><path d="M12 16v4M7 21h10"/>'};
Object.assign(P,{lamp:'<path d="M9 3h6M12 3V1M7 7h10l-1 12H8zM6 21h12M8 19v2M16 19v2"/><path d="M12 9c2 3 3 4 3 5.500a3 3 0 0 1-6 0C9 13 11 12 12 9z" fill="#d91e30"/>',skull:'<path d="M12 2.500c-5.500 0-9 3.600-9 8.500 0 3 1.500 5 3.500 6V21h11v-4c2-1 3.500-3 3.500-6 0-4.900-3.500-8.500-9-8.500z"/><path d="m6.500 9.500 4 1.500-1 3-3-.500zM17.500 9.500l-4 1.500 1 3 3-.500z" fill="#d91e30"/><path d="M10 18v3M14 18v3"/>',
planet:'<circle cx="12" cy="12" r="6.500" fill="#d91e30"/><path d="M6 14c-3 2-4 4-3 4.500 2 1 8-1.500 12.500-5S23 6.500 21.500 5.500c-1-.500-3 .300-5 1.500"/>',
cam:'<path d="M3 8h4l2-3h6l2 3h4v11H3z" fill="none"/><circle cx="12" cy="13" r="3.500" fill="#d91e30"/>',
drop:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#d91e30"/>',flag:'<path d="M5 22V3c5-2 8 3 14 0v10c-6 3-9-2-14 0" fill="#d91e30"/>'});
export const I=(n,s=24)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
// Ong Đêm: chú ong trùm mũ đỏ, mắt phát sáng. m: '' thường, 'vui', 'met'
const EYE={'':'<path d="M34 35 47 42l-2 5-9-3zM66 35 53 42l2 5 9-3z" fill="#ffdf5e" stroke="none"/>',vui:'<path d="M35 44q5-8 11 0M54 44q6-8 11 0" stroke="#ffdf5e" stroke-width="4"/>',met:'<path d="M35 45l11-5v5l-9 4zM65 45l-11-5v5l9 4z" fill="#ffdf5e" stroke="none"/>'};
export const bee=(s,m='')=>`<svg width="${s}" height="${s}" viewBox="0 0 100 100" fill="none" stroke="#0a070c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M28 56 3 38l6 13-8 5 11 5-5 9 21 0zM72 56l25-18-6 13 8 5-11 5 5 9-21 0z" fill="#a9b7c9"/><path d="M40 16 34 4l-10 2M60 16 66 4l10 2" stroke="#f5b82e" stroke-width="4"/><path d="M29 54h42l-4 24-17 20-17-20z" fill="#f5b82e"/><path d="M31 67h38l-2 9H33zM39 85h22l-8 9h-6z" fill="#0a070c" stroke="none"/><path d="M50 9c25 1 34 25 30 53l-9-5-6 11-8-7-7 11-7-11-8 7-6-11-9 5C16 34 25 10 50 9z" fill="#d91e30"/><path d="M50 9c25 1 34 25 30 53l-9-5-6 11-8-7-4 6C70 52 72 24 50 9z" fill="#8f1020" stroke="none"/><path d="M50 9c25 1 34 25 30 53l-9-5-6 11-8-7-7 11-7-11-8 7-6-11-9 5C16 34 25 10 50 9z"/><path d="M50 22c17 1 22 13 19 26-4 10-34 10-38 0-3-13 2-25 19-26z" fill="#0a070c"/>${EYE[m]}</svg>`;
export const TH={gar:{n:'Căn cứ',me:'Căn cứ của cậu',i:'lamp',one:'ngọn đèn',jar:'Năng lượng',open:'Mở hồ sơ mật',f:[['Cú mèo','Lông cánh cú mèo có viền mềm nên nó bay gần như không phát ra tiếng động.'],['Dơi','Dơi là loài thú duy nhất biết bay thật sự.'],['Bọ cạp','Bọ cạp phát sáng xanh khi bị chiếu tia cực tím.'],['Đom đóm','Đom đóm nhấp nháy để tìm bạn trong đêm.'],['Mắt mèo','Mắt mèo có một lớp phản chiếu ánh sáng, nên trông như phát sáng trong bóng tối.'],['Bạch tuộc','Bạch tuộc có ba quả tim và máu màu xanh.']]},
spa:{n:'Vũ trụ',me:'Vũ trụ của cậu',i:'planet',one:'hành tinh',jar:'Nhiên liệu',open:'Phóng tàu',f:[['Sao Kim','Một ngày trên Sao Kim dài hơn một năm của chính nó.'],['Sao Thổ','Sao Thổ có khối lượng riêng trung bình nhỏ hơn nước.'],['Mặt Trời','Ánh sáng Mặt Trời mất khoảng 8 phút để tới Trái Đất.'],['Sao Hỏa','Ngọn núi Olympus trên Sao Hỏa cao gấp hơn hai lần Everest.'],['Trạm ISS','Trạm vũ trụ ISS bay một vòng quanh Trái Đất trong khoảng 90 phút.'],['Mặt Trăng','Mặt Trăng không có gió nên dấu chân phi hành gia còn lại rất lâu.']]}};
// Hàng cây thông: y = chân, h = chiều cao, c = màu
const pines=(y,h,c,n,o)=>`<path stroke="none" fill="${c}" d="M-10 ${y}${Array.from({length:n},(_,i)=>{const w=440/n,x=-10+i*w,k=h*(.6+(i*37+o)%10/24);return `L${x+w*.25} ${y-k*.45}h${-w*.12}L${x+w*.5} ${y-k}L${x+w*.87} ${y-k*.45}h${-w*.12}L${x+w} ${y}`}).join('')}V240H-10z"/>`;
// list: [[màu, giai đoạn 1-3]], total: số ngọn đèn hoặc hành tinh đã có
export const scene=(list,theme,total)=>{const sp=theme=='spa',a=list.slice(-24);
 const lamp=(c,g)=>`${g>1?`<circle cy="-27" r="${g==3?25:12}" fill="${c}" opacity=".22" stroke="none"/><circle cy="-27" r="${g==3?15:8}" fill="${c}" opacity=".35" stroke="none"/>`:''}<path d="M0 0v-18" stroke="#75606f" stroke-width="4"/><path d="M-7-19h14l-2-15H-5zM-4-34l4-4 4 4z" fill="${g>1?'#3a2a20':'#1c1520'}" stroke="#a08c98"/>${g>1?`<path d="M0-${g==3?33:29}c4 5 5 6 5 9a5 4 0 0 1-10 0c0-3 3-4 5-9z" fill="${c}" stroke="none"/><circle cy="-23" r="2" fill="#fff" stroke="none"/>`:''}`,
 star=(s,g,i)=>g==1?'<circle cy="-14" r="9" fill="none" stroke="#fff" stroke-dasharray="3 4"/>':`<circle cy="-14" r="${g==3?14:7}" fill="${s}"/>${g==3?(i%3==0?'<path d="M-21-8C-12 0 14-12 22-22" stroke="#fff" stroke-width="3"/>':'<circle cx="-5" cy="-18" r="3" fill="#ffffff90" stroke="none"/><circle cx="5" cy="-9" r="2" fill="#ffffff90" stroke="none"/>'):''}`;
 const at=i=>sp?[44+(i%6)*62+(i/6|0)%2*22,64+(i/6|0)*46]:[34+(i%7)*54+(i/7|0)%2*22,178+(i/7|0)*19];
 return `<svg viewBox="0 0 420 240" stroke="#0a070c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${TH[theme].me}, có ${total} ${TH[theme].one}"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sp?'#0b0920':'#160d20'}"/><stop offset=".75" stop-color="${sp?'#3b1a55':'#8c1424'}"/></linearGradient></defs><path d="M0 0h420v240H0z" fill="url(#sky)" stroke="none"/>${sp?`${Array.from({length:34},(_,i)=>`<circle cx="${i*97%420}" cy="${i*53%200}" r="${i%3?1.200:2.200}" fill="#fff" stroke="none"/>`).join('')}<path d="M0 226Q210 176 420 226v14H0z" fill="#150c22"/>`:`<circle cx="108" cy="66" r="52" fill="#f6d9c8" opacity=".12" stroke="none"/><circle cx="108" cy="66" r="40" fill="#f3ddcf" stroke="none"/><path d="M121 28a40 40 0 0 1-7 78 50 50 0 0 0 7-78z" fill="#d3a99d" stroke="none"/><circle cx="94" cy="54" r="6" fill="#d3a99d" stroke="none"/><circle cx="103" cy="84" r="4" fill="#d3a99d" stroke="none"/>${pines(152,66,'#4a1024',13,3)}${pines(170,58,'#260b19',10,7)}<path d="M322 156l7-62h-8V74h7v8h8v-8h9v8h8v-8h7v20h-8l7 62z" fill="#0f0912" stroke="none"/><path d="M336 104h10v14h-10z" fill="#ffcf5a" stroke="none"/><path d="M-4 152Q110 136 220 150t204-6v100H-4z" fill="#0f0912" stroke="none"/>`}
 ${a.map(([s,g],i)=>`<g transform="translate(${at(i)})">${sp?star(s,g,i):lamp(s,g)}</g>`).join('')}<g transform="translate(${sp?'352 176':'228 48'})">${sp?'<circle cx="24" cy="25" r="29" fill="#ffffff30"/>':''}${bee(sp?48:60)}</g></svg>`};
Object.assign(P,{
plus2:'<path d="M12 5v14M5 12h14" stroke-width="3"/>',
gear:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="#d91e30"/><circle cx="15" cy="17" r="3" fill="#d91e30"/>',
clip:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
edit:'<path d="M4 20l1-5L16 4l4 4L9 19z" fill="#d91e30"/><path d="m13 7 4 4"/>',
print:'<path d="M7 8V3h10v5" fill="none"/><rect x="3" y="8" width="18" height="9" rx="2" fill="#d91e30"/><path d="M7 14h10v7H7z" fill="none"/>',
trash:'<path d="M5 7h14l-1 14H6z" fill="#d91e30"/><path d="M3 7h18M9 7V4h6v3M10 11v6M14 11v6"/>',
vo:'<rect x="5" y="3" width="15" height="18" rx="2" fill="none"/><path d="M3 7h4M3 12h4M3 17h4M11 8h6M11 12h6"/>',
pad:'<rect x="4" y="2.500" width="16" height="19" rx="2.500" fill="#d91e30"/><path d="M11 18.500h2"/>',
left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>'});
