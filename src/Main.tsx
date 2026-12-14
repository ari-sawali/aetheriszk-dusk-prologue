import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import cues from './cues.json';

const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const prog=(t:number,a:number,b:number)=>clamp((t-a)/(b-a));
const lerp=(a:number,b:number,p:number)=>a+(b-a)*p;
const ease=(p:number)=>1-Math.pow(1-p,3);
const RED='#e5322d', CREAM='#efe6d4', DAY='#d8cdb4', NIGHT='#0b1026', NAVY='#16204a', INK='#11131c';

const Char:React.FC<{x:number;y:number;s?:number;female?:boolean;night?:boolean;expr?:number;flip?:boolean;bob?:number}> = ({x,y,s=1,female,night,expr=0,flip,bob=0})=>{
  const skin=night?'#d9b48f':'#eec39b', hair=female?'#241a2e':'#1c1a24', clothes=female?'#26355e':'#e8e0cc', pants=night?'#10162e':'#4a4a55';
  return <g transform={`translate(${x} ${y+bob}) scale(${(flip?-1:1)*s} ${s})`}>
    {female && <path d="M-62,-150 Q-78,40 -52,150 L52,150 Q78,40 62,-150 Q0,-205 -62,-150Z" fill={hair}/>}
    <path d="M-42,95 L-30,300 L-6,300 L4,150 L18,300 L44,300 L38,95Z" fill={pants}/>
    <path d="M-58,-20 Q0,-48 58,-20 L48,120 Q0,140 -48,120Z" fill={clothes}/>
    <path d="M-54,0 Q-105,80 -88,165" stroke={clothes} strokeWidth="30" fill="none" strokeLinecap="round"/>
    <path d="M54,0 Q105,80 88,165" stroke={clothes} strokeWidth="30" fill="none" strokeLinecap="round"/>
    <circle cx="-88" cy="172" r="17" fill={skin}/><circle cx="88" cy="172" r="17" fill={skin}/>
    <ellipse cx="0" cy="-105" rx="62" ry="72" fill={skin}/>
    {female
      ? <path d="M-64,-118 Q-58,-190 0,-192 Q58,-190 64,-118 Q34,-158 0,-150 Q-38,-160 -64,-118Z" fill={hair}/>
      : <path d="M-62,-122 Q-55,-188 8,-186 Q62,-182 60,-120 Q28,-150 -18,-142 Q-50,-138 -62,-122Z" fill={hair}/>}
    <circle cx="-22" cy="-102" r={expr>0.5?8:6} fill={INK}/><circle cx="22" cy="-102" r={expr>0.5?8:6} fill={INK}/>
    <path d="M-34,-128 Q-22,-136 -10,-128 M10,-128 Q22,-136 34,-128" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round"/>
    {expr>0.5
      ? <ellipse cx="0" cy="-58" rx="13" ry="18" fill="#5b2430"/>
      : <path d={expr<-0.5?"M-18,-52 Q0,-66 18,-52":"M-16,-58 Q0,-50 16,-58"} stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round"/>}
    <circle cx="-40" cy="-74" r="10" fill="#e59a7a" opacity=".45"/><circle cx="40" cy="-74" r="10" fill="#e59a7a" opacity=".45"/>
  </g>;
};

const WindowSun:React.FC<{t:number;night?:boolean;x?:number;y?:number;w?:number;h?:number}> = ({t,night,x=190,y=430,w=700,h=760})=>{
  const p=prog(t%14,0,14);
  return <g>
    <rect x={x} y={y} width={w} height={h} rx="18" fill={night?'#0a1230':'#f2cf9a'}/>
    {!night && <circle cx={x+w*0.5} cy={y+h-120-p*330} r="105" fill="#ffb84d"/>}
    {night && <><circle cx={x+w*0.72} cy={y+150} r="58" fill="#e8ecf7"/><circle cx={x+w*0.72+34} cy={y+132} r="50" fill="#0a1230"/>
      {Array.from({length:36}).map((_,i)=><circle key={i} cx={x+40+((i*173)%(w-80))} cy={y+40+((i*97)%(h-160))} r={i%5===0?4:2.2} fill="#fff" opacity={.45+.4*Math.sin(t*2+i)}/>)}
    </>}
    <path d={`M${x} ${y+h-150} Q ${x+w*.3} ${y+h-260} ${x+w*.55} ${y+h-170} T ${x+w} ${y+h-220} V${y+h} H${x}Z`} fill={night?'#05081a':'#8a7a5c'}/>
    <rect x={x} y={y} width={w} height={h} rx="18" fill="none" stroke={night?'#2a3766':'#6d5b3e'} strokeWidth="18"/>
    <line x1={x+w/2} y1={y} x2={x+w/2} y2={y+h} stroke={night?'#2a3766':'#6d5b3e'} strokeWidth="12"/>
    <line x1={x} y1={y+h/2} x2={x+w} y2={y+h/2} stroke={night?'#2a3766':'#6d5b3e'} strokeWidth="12"/>
  </g>;
};

const Notebook:React.FC<{x:number;y:number;s?:number;lines:string[];redFrom?:number;t:number;start:number}> = ({x,y,s=1,lines,redFrom=99,t,start})=>(
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(-2)`}>
    <rect x="-330" y="-430" width="660" height="860" rx="24" fill="#f4ecd9" stroke="#b9a888" strokeWidth="6"/>
    <line x1="-270" y1="-430" x2="-270" y2="430" stroke="#d99" strokeWidth="4"/>
    {Array.from({length:13}).map((_,i)=><line key={i} x1="-310" y1={-330+i*58} x2="310" y2={-330+i*58} stroke="#c9d2dd" strokeWidth="3"/>)}
    {lines.map((ln,i)=>{
      const p=prog(t,start+i*0.9,start+i*0.9+0.8);
      return <text key={i} x="-235" y={-300+i*82} fontFamily="cursive" fontSize={i>=redFrom?54:46} fontWeight={i>=redFrom?800:600}
        fill={i>=redFrom?RED:'#26304a'} opacity={p} transform={`translate(${lerp(-24,0,ease(p))} 0)`}>{ln}</text>;
    })}
  </g>
);

const RuleCard:React.FC<{n:number;text:string;p:number;y?:number}> = ({n,text,p,y=980})=>(
  <g opacity={p} transform={`translate(540 ${y+lerp(70,0,ease(p))})`}>
    <rect x="-430" y="-150" width="860" height="300" rx="26" fill="#07080f" stroke={RED} strokeWidth="7"/>
    <text textAnchor="middle" y="-62" fontFamily="Arial" fontSize="54" fontWeight="900" letterSpacing="8" fill={RED}>RULE {n}</text>
    {text.split('|').map((ln,i)=><text key={i} textAnchor="middle" y={18+i*62} fontFamily="Arial" fontSize="52" fontWeight="800" fill="#fff">{ln}</text>)}
  </g>
);

export const Poster:React.FC = ()=>(
  <AbsoluteFill style={{background:NIGHT}}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect width="540" height="1920" fill={DAY}/><rect x="540" width="540" height="1920" fill={NIGHT}/>
      <circle cx="270" cy="520" r="130" fill="#ffb84d"/><circle cx="800" cy="470" r="80" fill="#e8ecf7"/><circle cx="842" cy="442" r="68" fill={NIGHT}/>
      <Char x={270} y={1080} s={1.55}/><Char x={810} y={1080} s={1.55} female night expr={1}/>
      <path d="M540,0 L512,420 L566,760 L522,1150 L552,1920" stroke={RED} strokeWidth="12" fill="none"/>
      <g transform="translate(540 210)"><rect x="-190" y="-62" width="380" height="104" rx="52" fill={RED}/>
      <text textAnchor="middle" y="14" fontFamily="Arial" fontSize="58" fontWeight="900" fill="#fff" letterSpacing="6">PROLOGUE</text></g>
      <text x="540" y="1580" textAnchor="middle" fontFamily="Arial" fontSize="128" fontWeight="900" fill="#fff" stroke="#000" strokeWidth="3">SEVEN</text>
      <text x="540" y="1715" textAnchor="middle" fontFamily="Arial" fontSize="128" fontWeight="900" fill="#ffd23e" stroke="#000" strokeWidth="3">MINUTES</text>
      <text x="540" y="1820" textAnchor="middle" fontFamily="Arial" fontSize="44" fontWeight="800" letterSpacing="8" fill="#fff">AETHERISZK</text>
    </svg>
  </AbsoluteFill>
);

export const Main:React.FC = ()=>{
  const frame=useCurrentFrame(); const {fps}=useVideoConfig(); const t=frame/fps;
  const shots=cues.shots as any[]; const shot=shots.find(s=>t>=s.start&&t<s.end)||shots[shots.length-1];
  const segs=cues.segs as any[]; const seg=segs.find(s=>t>=s.start&&t<s.start+s.dur);
  const ev=cues.ev as any;
  const night = shot.id>=4 && shot.id!==6;
  // captions: chunk current seg words into groups of 7
  let capWords:any[]=[];
  if(seg){ const ws=(cues.words as any[]).filter(w=>w.seg===seg.i);
    const cur=ws.findIndex(w=>t>=w.t0&&t<w.t1); const idx=cur<0?ws.length-1:cur;
    const g=Math.floor(idx/7); capWords=ws.slice(g*7,g*7+7); }
  const missing = t<ev.counter_at?1:t<ev.seven_at?lerp(1,7,prog(t,ev.counter_at,ev.seven_at)):7;
  const bob=Math.sin(t*2.2)*7;
  let scene:React.ReactNode=null;

  if(shot.id===1){
    const crack=prog(t,2.5,7.5);
    scene=<>
      <rect width="540" height="1920" fill={DAY}/><rect x="540" width="540" height="1920" fill={NIGHT}/>
      <circle cx="270" cy={520-prog(t,0,8)*140} r="118" fill="#ffb84d"/>
      <circle cx="800" cy="450" r="76" fill="#e8ecf7"/><circle cx="840" cy="424" r="64" fill={NIGHT}/>
      {Array.from({length:28}).map((_,i)=><circle key={i} cx={580+((i*149)%460)} cy={180+((i*83)%760)} r="3" fill="#fff" opacity=".7"/>)}
      <Char x={270} y={1150} s={1.5} bob={bob}/><Char x={810} y={1150} s={1.5} female night expr={.4} bob={-bob}/>
      <path d={`M540,330 L${512} ${330+420*crack} L566 ${330+820*crack} L522 ${330+1250*crack}`} stroke={RED} strokeWidth="11" fill="none" strokeLinecap="round"/>
      <text x="270" y="1600" textAnchor="middle" fontFamily="Arial" fontSize="58" fontWeight="900" fill={INK}>ELIAS · DAY</text>
      <text x="810" y="1600" textAnchor="middle" fontFamily="Arial" fontSize="58" fontWeight="900" fill="#fff">NOA · NIGHT</text>
      <text x="540" y="430" textAnchor="middle" fontFamily="Arial" fontSize="92" fontWeight="900" letterSpacing="10" fill="#fff" stroke="#000" strokeWidth="2">AETHERISZK</text>
      <text x="540" y="512" textAnchor="middle" fontFamily="Arial" fontSize="44" fontWeight="800" letterSpacing="16" fill={RED}>PROLOGUE</text>
    </>;
  } else if(shot.id===2){
    const nb=prog(t,segs[2].start,segs[2].start+1.2);
    scene=<><rect width="1080" height="1920" fill="#e6d9bd"/>
      <WindowSun t={t}/>
      <rect x="90" y="1320" width="900" height="250" rx="30" fill="#7a6a50"/><rect x="90" y="1260" width="330" height="130" rx="42" fill="#fff7e8"/>
      <path d="M90,1400 Q540,1280 990,1400 V1570 H90Z" fill="#a33d38"/>
      <Char x={lerp(360,430,ease(prog(t,shot.start,shot.start+3)))} y={1120} s={1.35} bob={bob}/>
      <g opacity={nb} transform={`translate(0 ${lerp(180,0,ease(nb))})`}>
        <Notebook x={720} y={1420} s={0.52} t={t} start={segs[2].start} lines={['ate at 9. worked late.','the man on the train','asked about you.','DO NOT forget:','lock the blue door.']}/>
      </g>
      <text x="150" y="420" fontFamily="Arial" fontSize="54" fontWeight="900" fill={INK}>06:12 · SUNRISE</text>
    </>;
  } else if(shot.id===3){
    scene=<><rect width="1080" height="1920" fill="#ded2b8"/>
      <rect x="650" y="420" width="330" height="980" rx="28" fill="#cfd6d2" stroke="#8b9690" strokeWidth="10"/>
      <line x1="650" y1="820" x2="980" y2="820" stroke="#8b9690" strokeWidth="10"/><circle cx="700" cy="760" r="14" fill="#555"/>
      {['#b7c4d6','#e8e0cc','#8fa3bf'].map((c,i)=><rect key={i} x={120} y={1180+i*92} width="330" height="72" rx="16" fill={c} stroke="#0003"/>)}
      <Char x={370} y={1100} s={1.45} bob={bob}/>
      <g transform="translate(815 620)"><rect x="-105" y="-70" width="210" height="140" rx="14" fill="#fff8e6" transform="rotate(-4)"/>
      <text textAnchor="middle" y="-8" fontFamily="cursive" fontSize="40" fill="#26304a">dinner</text>
      <text textAnchor="middle" y="42" fontFamily="cursive" fontSize="40" fill="#26304a">for Noa ♡</text></g>
      {t>=ev.rule12_at && <><RuleCard n={1} text="We switch at|sunrise and sunset." p={prog(t,ev.rule12_at,ev.rule12_at+.6)} y={760}/>
      <RuleCard n={2} text="We never meet." p={prog(t,ev.rule12_at+2.6,ev.rule12_at+3.2)} y={1180}/></>}
    </>;
  } else if(shot.id===4){
    const mirror=t<segs[6].start;
    scene=<><rect width="1080" height="1920" fill="#0d1430"/>
      <WindowSun t={t} night x={90} y={400} w={460} h={620}/>
      {mirror ? <>
        <rect x="590" y="400" width="400" height="760" rx="190" fill="#b9c8d6" opacity=".9" stroke="#42507a" strokeWidth="16"/>
        <Char x={790} y={900} s={0.92} female night expr={.3}/>
        <rect x="590" y="400" width="400" height="760" rx="190" fill="#dfe9f2" opacity={.38}/>
        <text x="790" y="650" textAnchor="middle" fontFamily="cursive" fontSize="54" fontWeight="800" fill="#22304f" opacity={prog(t,shot.start+2,shot.start+4)}>DON'T TRUST</text>
        <text x="790" y="725" textAnchor="middle" fontFamily="cursive" fontSize="54" fontWeight="800" fill={RED} opacity={prog(t,shot.start+3,shot.start+5)}>THE MINUTE</text>
      </> : <>
        <Notebook x={540} y={1050} s={0.95} t={t} start={segs[6].start} lines={['Elias —','I read yours first.','Blue door locked.','Dinner was good.','Your turn tomorrow.','— Noa']}/>
        <Char x={170} y={1500} s={0.95} female night bob={bob}/>
      </>}
      <text x="120" y="380" fontFamily="Arial" fontSize="54" fontWeight="900" fill="#fff">18:47 · SUNSET</text>
    </>;
  } else if(shot.id===5){
    const p=prog(t,shot.start,shot.end); const ang=-90+p*360;
    scene=<><rect width="1080" height="1920" fill="#070a1c"/>
      <circle cx="540" cy="900" r="360" fill="none" stroke="#33406e" strokeWidth="34"/>
      <path d={`M540,540 A360,360 0 ${p>.5?1:0} 1 ${540+360*Math.cos(ang*Math.PI/180)} ${900+360*Math.sin(ang*Math.PI/180)}`} fill="none" stroke={RED} strokeWidth="40" strokeLinecap="round"/>
      <circle cx="540" cy="900" r="18" fill="#fff"/>
      <line x1="540" y1="900" x2={540+290*Math.cos(ang*Math.PI/180)} y2={900+290*Math.sin(ang*Math.PI/180)} stroke="#fff" strokeWidth="14" strokeLinecap="round"/>
      <text x="540" y="610" textAnchor="middle" fontFamily="Arial" fontSize="52" fontWeight="900" fill="#ffd9a0">SUNSET</text>
      <text x="540" y="1240" textAnchor="middle" fontFamily="Arial" fontSize="52" fontWeight="900" fill="#bcd0ff">SUNRISE</text>
      <RuleCard n={3} text="The minute between|belongs to no one." p={prog(t,shot.start+.4,shot.start+1)} y={1520}/>
    </>;
  } else if(shot.id===6){
    const months=['JANUARY','MARCH','JUNE','TONIGHT']; const mi=Math.min(3,Math.floor(prog(t,shot.start,shot.end)*4));
    const cyc=Math.sin(t*1.6)>0;
    scene=<><rect width="1080" height="1920" fill={cyc?'#e2d5b8':'#0d1430'}/>
      <circle cx="540" cy="620" r="170" fill={cyc?'#ffb84d':'#e8ecf7'}/>
      {months.map((m,i)=><g key={m} opacity={i===mi?1:.28} transform={`translate(${150+i*260} 1030) rotate(${(i-mi)*4})`}>
        <rect x="-115" y="-150" width="230" height="300" rx="18" fill="#f6efdd" stroke="#999" strokeWidth="5"/>
        <rect x="-115" y="-150" width="230" height="72" rx="18" fill={i===3?RED:'#33406e'}/>
        <text textAnchor="middle" y="-98" fontFamily="Arial" fontSize="34" fontWeight="900" fill="#fff">{m}</text>
        <text textAnchor="middle" y="70" fontFamily="Arial" fontSize="92" fontWeight="900" fill={INK}>{[1,3,5,7][i]}</text>
        <text textAnchor="middle" y="122" fontFamily="Arial" fontSize="30" fontWeight="800" fill="#666">MINUTES</text></g>)}
      <text x="540" y="1450" textAnchor="middle" fontFamily="monospace" fontSize="190" fontWeight="900" fill={RED}>
        {String(Math.floor(missing)).padStart(2,'0')}:{String(Math.floor((missing%1)*60)).padStart(2,'0')}</text>
      <text x="540" y="1560" textAnchor="middle" fontFamily="Arial" fontSize="46" fontWeight="900" letterSpacing="8" fill={cyc?INK:'#fff'}>MISSING EVERY DAY</text>
      <Char x={540} y={850} s={0.9} female={!cyc} night={!cyc} expr={.6}/>
    </>;
  } else if(shot.id===7){
    const playing=t>=segs[11].start;
    scene=<><rect width="1080" height="1920" fill="#0a0f28"/>
      <Char x={200} y={1420} s={1.05} female night expr={.7} bob={bob}/>
      <g transform="translate(620 980) rotate(2)">
        <rect x="-270" y="-560" width="540" height="1120" rx="64" fill="#111827" stroke="#3b4a73" strokeWidth="10"/>
        <rect x="-228" y="-500" width="456" height="1000" rx="40" fill="#18223f"/>
        <text x="0" y="-410" textAnchor="middle" fontFamily="Arial" fontSize="44" fontWeight="900" fill="#fff">VOICE NOTE</text>
        <text x="0" y="-352" textAnchor="middle" fontFamily="Arial" fontSize="34" fill="#9fb0d8">03:33 · 0:07</text>
        {Array.from({length:22}).map((_,i)=>{
          const h=playing?36+Math.abs(Math.sin(t*7+i*1.7))*150:36+((i*37)%90);
          return <rect key={i} x={-200+i*19} y={-h/2} width="11" height={h} rx="6" fill={t>=ev.thanks_at?RED:'#7ea0e8'}/>;})}
        <circle cx="0" cy="300" r="86" fill={RED}/>
        {playing?<><rect x="-34" y="252" width="24" height="96" fill="#fff"/><rect x="12" y="252" width="24" height="96" fill="#fff"/></>
        :<path d="M-26,248 L58,300 L-26,352Z" fill="#fff"/>}
        <text x="0" y="470" textAnchor="middle" fontFamily="Arial" fontSize="36" fontWeight="800" fill={t>=ev.thanks_at?RED:'#c7d4f5'}>
          {t>=ev.thanks_at?'“THANK YOU FOR THE TIME.”':'sender: unknown'}</text>
      </g>
    </>;
  } else if(shot.id===8){
    scene=<><rect width="1080" height="1920" fill="#d9cdb2"/>
      <WindowSun t={t} x={640} y={380} w={360} h={520}/>
      <Notebook x={500} y={1120} s={1.35} t={t} start={segs[13].start} redFrom={3}
        lines={['Elias — blue door locked.','Noa — dinner in fridge.','(a page neither','of us wrote)','I know both your names.','— AETHERISZK']}/>
      <Char x={150} y={1540} s={0.92} expr={1} bob={bob}/>
    </>;
  } else if(shot.id===9){
    const write=prog(t,segs[16].start,segs[16].start+2.4);
    const flick=Math.sin(t*23)>0.72?0.25:1;
    scene=<><rect width="1080" height="1920" fill="#060918"/>
      <rect x="215" y="380" width="650" height="1120" rx="320" fill="#aebfd0" stroke="#35466e" strokeWidth="18"/>
      <g opacity={0.5*flick}><Char x={650} y={1050} s={1.0} night expr={0}/></g>
      <Char x={430} y={1120} s={1.05} female night expr={1} bob={bob}/>
      <rect x="215" y="380" width="650" height="1120" rx="320" fill="#e6eef6" opacity=".30"/>
      <text x="540" y="650" textAnchor="middle" fontFamily="cursive" fontSize="62" fontWeight="900" fill={RED} opacity={write}>DO NOT WASTE</text>
      <text x="540" y="735" textAnchor="middle" fontFamily="cursive" fontSize="62" fontWeight="900" fill={RED} opacity={prog(t,segs[16].start+1,segs[16].start+3)}>MY SEVEN MINUTES</text>
      <text x="540" y="1650" textAnchor="middle" fontFamily="monospace" fontSize="120" fontWeight="900" fill={RED} opacity={flick}>
        {t>=ev.eight_at?'08:00':'07:00'}</text>
    </>;
  } else {
    scene=<>
      <rect width="540" height="1920" fill={DAY}/><rect x="540" width="540" height="1920" fill={NIGHT}/>
      <Char x={270} y={930} s={1.35}/><Char x={810} y={930} s={1.35} female night expr={.5}/>
      <path d="M540,0 L518,520 L562,980 L528,1920" stroke={RED} strokeWidth="11" fill="none"/>
      <rect x="90" y="1320" width="900" height="390" rx="28" fill="#07080fee" stroke={RED} strokeWidth="6"/>
      <text x="540" y="1435" textAnchor="middle" fontFamily="Arial" fontSize="52" fontWeight="900" letterSpacing="10" fill={RED}>EPISODE 1</text>
      <text x="540" y="1555" textAnchor="middle" fontFamily="Arial" fontSize="96" fontWeight="900" fill="#fff">SEVEN MINUTES</text>
      <text x="540" y="1655" textAnchor="middle" fontFamily="Arial" fontSize="38" fontWeight="800" letterSpacing="5" fill="#ffd23e">EVERY NIGHT AT DUSK</text>
    </>;
  }

  return <AbsoluteFill style={{background:'#000'}}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">{scene}
      {/* watermark + HUD */}
      <text x="54" y="84" fontFamily="Arial" fontSize="38" fontWeight="900" letterSpacing="4" fill={night||shot.id===1||shot.id===10?'#ffffffcc':'#11131ccc'}>AETHERISZK</text>
      <text x="1026" y="84" textAnchor="end" fontFamily="monospace" fontSize="40" fontWeight="900" fill={RED}>
        {shot.id===10?'07:00':`${String(Math.floor(missing)).padStart(2,'0')}:00 MISSING`}</text>
      {/* karaoke captions, top band */}
      {capWords.length>0 && <g>
        <rect x="70" y="128" width="940" height="190" rx="28" fill="#000000b8"/>
        <foreignObject x="95" y="140" width="890" height="170">
          <div style={{fontFamily:'Arial',fontSize:54,fontWeight:900,lineHeight:1.18,textAlign:'center',color:'#fff'}}>
            {capWords.map((w:any,i:number)=>{
              const active=t>=w.t0&&t<w.t1; const done=t>=w.t1;
              const hot=/seven|eight|minute|never|thank|Aetheriszk|sunrise|sunset/i.test(w.text);
              return <span key={i} style={{color:active?RED:hot?'#ffd23e':done?'#ffffff':'#cfd6e4'}}>{w.text} </span>;
            })}
          </div>
        </foreignObject>
      </g>}
    </svg>
  </AbsoluteFill>;
};
