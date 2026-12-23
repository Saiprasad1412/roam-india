type Region = 'Kerala' | 'Andhra Pradesh' | 'Telangana'

function Palm({ x, size }: { x: number; size: number }) {
  return <g transform={`translate(${x} 374) scale(${size})`} fill="#103f39">
    <path d="M-7 0 Q-4 -100 -43 -173 Q5 -105 7 0Z"/>
    {[-83,-48,-15,22,57,93,135].map(angle =>
      <path key={angle} transform={`translate(-42 -168) rotate(${angle})`}
        d="M0 0 Q51 -69 112 9 L88 -6 L93 2 L69 -11 L75 -3 L54 -15 L59 -8 Q30 -17 0 0"/>)}
  </g>
}

export function Landscape({ region, hero = false }: { region: Region; hero?: boolean }) {
  const valley = region === 'Andhra Pradesh'
  const lake = region === 'Telangana'
  const id = hero ? 'cover' : region.split(' ')[0]
  const colors = valley ? ['#86b7bf','#ffedae','#a3bc66','#285d44']
    : lake ? ['#a28ba9','#ffbd89','#df9980','#544b72']
    : ['#73b6b5','#ffdfa5','#86c4b5','#166867']
  return <svg aria-hidden="true" className="absolute inset-0 h-full w-full"
    viewBox={hero ? '0 0 1440 560' : '620 84 770 456'} preserveAspectRatio="xMaxYMid slice">
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        {colors.map((color,i) => <stop key={color} offset={[0,.57,.63,1][i]} stopColor={color}/>)}
      </linearGradient>
    </defs>
    <path fill={`url(#${id})`} d="M0 0H1440V560H0Z"/>
    <circle cx="1010" cy="206" r="71" fill="#fff4cb"/>
    {[0,1,2].map(i => <path key={i} transform={`translate(0 ${i*37})`}
      fill={['#658e90','#38787a','#155857'][i]} opacity={.46+i*.2}
      d={`M0 290V70 Q280 31 522 186 T871 ${200+i*19} Q945 232 1020 242 T1220 ${175-i*22} T1440 130 V290Z`}/>)}
    {valley ? <g>
      <path fill="#68934a" d="M620 255Q970 412 1410 480V570H620Z"/>
      <path fill="#214e39" d="M620 540Q1090 445 1410 246V560H620Z"/>
      {Array.from({length:11},(_,i)=><path key={i} fill="none" stroke="#a5b95e" strokeWidth="6"
        d={`M890 ${540+i*18} Q1180 ${410+i*12} 1410 ${310+i*15}`}/>)}
    </g> : <>
      {Array.from({length:125},(_,i)=><rect key={i} x={i*173%1440} y={366+i*53%194}
        width={14+i%8*9} height={1+i%3} fill="#fff4d2" opacity=".32"/>)}
      {Array.from({length:26},(_,i)=><rect key={i} x={954+i*23%62} y={366+i*6}
        width={94-i*3} height="3" fill="#ffdf9c" opacity=".72"/>)}
      {lake ? <g fill="#553c50">
        <path d="M744 388V277H1260V388ZM710 388H1300V400H710Z"/>
        {[768,865,962,1059,1156].map(x=><g key={x} transform={`translate(${x} 278)`}>
          <path d="M0 0Q-7 -32 35 -58Q77 -32 70 0ZM32 -54L35 -79L38 -54Z"/>
          <path fill="#efae88" d="M10 96V50Q10 27 35 14Q60 27 60 50V96Z"/>
        </g>)}
      </g> : <>
        <path fill="#103f39" d="M1440 297Q1300 305 1230 357L1080 374H1440Z"/>
        <Palm x={1370} size={1.62}/><Palm x={1294} size={1.12}/><Palm x={1223} size={.61}/>
        <g transform="translate(824 408)">
          <path fill="#114c49" opacity=".58" d="M16 20H330L281 32H49L92 40H258L201 49H84Z"/>
          <path fill="#bb6736" d="M42 0Q56 -91 121 -91H225Q279 -91 289 0Z"/>
          <path fill="#ffc26e" d="M49 -49Q81 -91 139 -91Q103 -74 96 -49H276L287 -4H45Z"/>
          {[76,116,156,196,236].map(x=><rect key={x} x={x} y="-42" width="29" height="35" rx="5" fill="#403831"/>)}
          <path fill="#142e2d" d="M-28 -29Q5 -1 57 -3H290Q338 -2 358 -34Q343 16 301 18H32Q-9 15 -28 -29"/>
          <path stroke="#ffbe68" strokeWidth="3" d="M24 6H313"/>
        </g>
      </>}
    </>}
    {[0,1,2].map(i=><path key={i} transform={`translate(${792+i*51} ${132-i%2*34})`}
      d="M0 0Q13 -1 20 10Q26 -3 42 -5Q27 1 21 16Z" fill="#224948"/>)}
  </svg>
}
