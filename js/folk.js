/* folk.js – kunderna, samlarna och personalen i TCG Card Shop. Figurmodulen är Drömgårdens (figur.js, grafikstilar/dromgarden),
   kopierad enligt stilguiden så att figurerna har exakt Drömgården-stilen. Här ritas den med 1 bildpunkt per pixel i spelets
   egen canvas (som redan förstoras med heltal), därför SKALA = 1.
   Ursprung: figur.js – bonden, byborna och handlaren i Drömgården, i spelets grova pixlar (Café tycoon-stil).
   Figuren ritas i en liten buffert (1 bildpunkt = 2×2 spelpixlar, ca 25 bildpunkter hög) och skalas ×2 med heltal.
   Varje bildruta ritas i platta materialytor; ljus (uppe till vänster), skugga och sel-out-kontur läggs på efteråt,
   så att ljuset stämmer i alla fyra riktningar.
   window.FIGUR: OPT, OPTN, OPT_EN, OPTN_EN, RADER, PRESETS, ANIM, HOJD, norm, rita, portratt, rensa */
(function(){
'use strict';
const SKIN=[['#ffe6c4','#f7c796','#e0a070','#b87850'],['#fff0dc','#fbd8b8','#e8b090','#c08868'],['#f2c898','#dca470','#b87c4c','#8e5836'],['#d09868','#b07848','#8a5630','#643a20'],['#a06c48','#845234','#623a24','#442618']];
const HAIRC=[['#ffb85c','#e8822e','#b4541e','#763018'],['#ffe9a0','#f2c860','#c89438','#8e6424'],['#b88458','#8a5a34','#5e3a20','#3a2212'],['#6a6478','#46405a','#2c2840','#18162a'],['#ff9a8c','#e85a5c','#b0303e','#741c30'],['#f2f0ec','#cfccd4','#a09cac','#6e6a80'],['#a8d8ff','#5a9ae8','#3a64b8','#26407e'],['#c0f0a8','#62c070','#3a8a50','#245a38'],['#e8c0ff','#b07ad8','#7c4caa','#52307c'],['#b0f4ec','#40c8c0','#24948e','#16625e'],['#fff4b0','#f6d050','#c8962c','#8a6420'],['#fffaf0','#f2e8d8','#d4c8b4','#a89a88']];
const TOPC=[['#fffefa','#f6eee0','#d6cabc','#a2929c'],['#ffb0a0','#ec6a58','#c0403c','#8a2838'],['#a8e4b8','#62c084','#3a9462','#246848'],['#ffe9a0','#f6cc5c','#d89e38','#a87028'],['#b8d8ff','#78a8ec','#4a78c8','#2e4e94'],['#e0b8f0','#b884d8','#8a58b0','#5e3a84'],['#ffd0a0','#f6a04a','#d07428','#9a4e1e'],['#ffd0e0','#f592b8','#d0648e','#9a3e66'],['#8a7a86','#5a4c5e','#3c3242','#28202c'],['#b0f4ec','#40c8c0','#24948e','#16625e'],['#fff4b0','#f6d050','#c8962c','#8a6420'],['#ffc0e8','#ff5cc0','#d42c94','#961c68'],
  ['#fff0d8','#ecd4ac','#c8a87c','#94785a'],['#ececf0','#b8b8c4','#88889c','#5e5e72'],['#8a9ad8','#4e5ca8','#343e7c','#222858'],['#ec8a9c','#b04456','#84283c','#5a1828'],['#d4dc9c','#9aa45a','#6e783a','#4a5226']];
const BOTC=[['#8fbcf2','#5a90dc','#3d6cb8','#284a88'],['#a8b4c8','#74829c','#4e5a74','#343c54'],['#d8b088','#b48658','#8a603a','#5e3e26'],['#8ed8a0','#52ac70','#347e52','#22583c'],['#f0a0c0','#d86894','#a8446e','#742c4e'],['#7a6a78','#4e4252','#342a3a','#221a26'],['#ff9c84','#e05a4a','#b03a3a','#7a2430'],['#b0f4ec','#40c8c0','#24948e','#16625e'],['#fff4b0','#f6d050','#c8962c','#8a6420'],
  ['#fff0d8','#ecd4ac','#c8a87c','#94785a'],['#8a9ad8','#4e5ca8','#343e7c','#222858'],['#d4dc9c','#9aa45a','#6e783a','#4a5226'],['#d8ecff','#a4c8f0','#7aa0d0','#54769e']];
const HATC=[['#b8d8ff','#5a90dc','#3d6cb8','#284a88'],['#a8e4b8','#52ac70','#347e52','#22583c'],['#fff3ac','#f6d365','#dba640','#b07a2a'],['#e0b8f0','#a874d0','#7a4ca8','#52307c'],['#ff9c84','#e8604c','#c23e3a','#8c2636'],['#8a8498','#5a546c','#3a3650','#22203a'],['#e0b890','#b48658','#8a603a','#5e3e26'],['#fff0d8','#ecd4ac','#c8a87c','#94785a'],['#8a9ad8','#4e5ca8','#343e7c','#222858']];
const OPT={hatc:['Blå','Grön','Gul','Lila','Röd','Svart','Brun','Beige','Marinblå'],body:['Kille','Tjej'],skin:['Ljus','Blek','Solbränd','Brun','Mörk'],hair:['Kort lugg','Lockigt','Tofsar','Fläta','Hästsvans','Snaggat','Afro','Knut','Långt utsläppt','Page','Tuppkam','Två flätor','Punkspikar','Regnbågshår','Bikupa','Rymdbullar','Elektriskt','Jättelång hästsvans','Sidbena','Långt lockigt','Lugg och långt','Sidofläta'],hcol:['Rött','Blont','Brunt','Svart','Rosa','Silver','Blått','Grönt','Lila','Turkos','Guld','Vitt'],hat:['Halmhatt','Keps','Bandana','Ingen','Blomkrans','Ullmössa','Biodlarhatt','Solhatt','Cowboyhatt','Toppluva','Grodmössa','Krona','Pirathatt','Astronauthjälm','Trollkarlshatt','Vikingahjälm','Dinosauriehuva','Propellerkeps','Kockmössa','Partyhatt','Fiskehatt','Basker','Keps bakochfram','Pannband','Öronlappsmössa','Stjärnmössa'],top:['Skjorta','Flanell','T-shirt','Linne','Stickad tröja','Huvtröja','Regnjacka','Guldväst','Rymddräkt','Smoking','Hawaiiskjorta','Riddarrustning','Discojacka','Ninjadräkt','Randig tröja','Jeansjacka','Täckjacka','Kofta','Pikétröja','Collegetröja','Dunväst','Arbetsjacka'],tcol:['Vit','Röd','Grön','Gul','Blå','Lila','Orange','Rosa','Svart','Turkos','Guld','Neonrosa','Beige','Grå','Marinblå','Vinröd','Olivgrön'],bot:['Snickarbyxor','Jeans','Kjol','Shorts','Arbetsbyxor','Lång kjol','Tutu','Kilt','Utsvängda discobyxor','Pösiga piratbyxor','Mjukisbyxor','Manchesterbyxor','Cargobyxor','Jeansshorts','Veckad kjol'],bcol:['Blå','Grå','Brun','Grön','Rosa','Svart','Röd','Turkos','Guld','Beige','Marinblå','Olivgrön','Ljus jeans'],acc:['Halsduk','Förkläde','Glasögon','Ingen','Ryggsäck','Solglasögon','Blomma i håret','Guldmedalj','Superhjältecape','Ängelvingar','Papegoja på axeln','Stjärnglasögon','Mustasch','Fjärilsvingar','Gitarr på ryggen','Ögonlapp','Axelväska','Halsband','Slips','Hörlurar','Vantar','Örhängen']};
const OPTN={hatc:'Hattfärg',body:'Kropp',skin:'Hud',hair:'Frisyr',hcol:'Hårfärg',hat:'Hatt',top:'Överdel',tcol:'Färg uppe',bot:'Underdel',bcol:'Färg nere',acc:'Extra'};
const PRESETS=[{n:'Elis',hatc:0,body:0,skin:0,hair:0,hcol:0,hat:0,top:0,tcol:0,bot:0,bcol:0,acc:0},{n:'Maja',hatc:1,body:1,skin:1,hair:3,hcol:1,hat:0,top:1,tcol:1,bot:0,bcol:0,acc:3},{n:'Sam',hatc:0,body:0,skin:3,hair:5,hcol:3,hat:1,top:2,tcol:3,bot:1,bcol:1,acc:3},
  {n:'Iris',hatc:3,body:1,skin:4,hair:6,hcol:3,hat:3,top:3,tcol:5,bot:2,bcol:4,acc:1},{n:'Noa',hatc:1,body:0,skin:2,hair:1,hcol:2,hat:2,top:1,tcol:2,bot:1,bcol:2,acc:2},{n:'Tove',hatc:3,body:1,skin:0,hair:2,hcol:4,hat:1,top:2,tcol:4,bot:2,bcol:3,acc:0},
  {n:'Alva',hatc:2,body:1,skin:2,hair:4,hcol:2,hat:3,top:0,tcol:3,bot:0,bcol:3,acc:2},{n:'Olle',hatc:5,body:0,skin:1,hair:0,hcol:5,hat:0,top:1,tcol:4,bot:0,bcol:2,acc:1}];

const H=s=>parseInt(s.slice(1),16);
const mixc=(a,b,t)=>{const ar=(a>>16)&255,ag=(a>>8)&255,ab=a&255;return(((ar+(((b>>16)&255)-ar)*t)|0)<<16)|(((ag+(((b>>8)&255)-ag)*t)|0)<<8)|((ab+((b&255)-ab)*t)|0);};
const mulc=(c,f)=>(Math.min(255,((c>>16)&255)*f|0)<<16)|(Math.min(255,((c>>8)&255)*f|0)<<8)|Math.min(255,(c&255)*f|0);
const R3=a=>[mixc(H(a[0]),H(a[1]),0.45),H(a[1]),H(a[2])],FL=c=>[c,c,c];
const STRAW=[0xfff0a0,0xf2cc5c,0xcc9838],STRAW2=[0xfffaf0,0xf2e6cc,0xd4c0a0],BOOT=[0xc08850,0x94603a,0x664028],WOODR=[0xe8b878,0xc08a52,0x8a5a34],
  IRON=[0xf0f4f8,0xb4c0cc,0x7c8a9c],COPPER=[0xffd0a0,0xe89458,0xb05e2c],LEGG=[0x7a7490,0x56506c,0x3a3650],CREAM=[0xfff8ec,0xf0e4cc,0xd4c4a8],RED=[0xff8a70,0xe8584a,0xb83a38],BELT=[0xc08a52,0x94603a,0x664028];
const WHITE=[0xffffff,0xe6ecf2,0xb4c0cc],DARKC=[0x6a5c70,0x3c3242,0x241c2a],NINJA=[0x4e5070,0x2e3048,0x1a1c30],HORN=[0xfff8e0,0xe8d8b0,0xb09c74],
  DINO=[0x9ae07a,0x4fae4a,0x2e7a3a],SPIKE=[0xffc070,0xf08a28,0xb85a1c],GUIT=[0xf6c070,0xd88a3a,0x9a5424],NECK=[0xb07a48,0x7a4e2a,0x4a2c18],
  PARROT=[0xff8a70,0xe8584a,0xa83030],BFA=[0xffd090,0xf6a038,0xc06a1c],BFB=[0xb8e0ff,0x5aa8e8,0x2e6aac],
  RB=[[0xff9a8a,0xe8584a,0xb83a38],[0xffc888,0xf6a04a,0xc87428],[0xfff0a0,0xf6d050,0xc8962c],[0xb4ec84,0x62b44a,0x3a7a34],[0xa8d0ff,0x5a90dc,0x3a64b8],[0xe0b8f0,0xa874d0,0x7a4ca8]];
// vingarnas form (en sida, utåt åt höger), rad 0 = 4 punkter över axeln. w/a = yta, W = fjäderkant, b = nedre vinge, o = prick
const VINGE={9:['......www','....wwwww','..wwwwwwW','.wwwwwwW.','wwwwwwW..','wwwwwW...','wwwwW....','wwwW.....','wwW......','.w.......'],
  13:['...aaaa.','.aaaaaaa','aaaoaaaa','aaaaaaoa','aaaaaaa.','.aaaaa..','..bbb...','.bbbbb..','bbobbb..','.bbbb...','..bb....']};
const DENIM=[0xa4c8f0,0x5a86c8,0x3a5a94],NAVY=[0x7a8ac8,0x3d4e88,0x283460];
const GOLDV=[0xfff0a0,0xf6d050,0xc8962c],PATCH=[0xe0c09a,0xc09a6c,0x94724a],PACK=[0xd8a070,0xa8703c,0x744826],COWB=[0xd8a070,0xa86e40,0x6e4426],FROG=[0xb4ec84,0x62b44a,0x3a7a34];
const BW=72,BH=64,OX=36,OY=50,K=0.45,SKALA=1;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
function ik(a,b,l1,l2,hint){let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(d[0],d[1],d[2])||0.001;const mx=l1+l2-0.05;
  if(L>mx){b=add(a,mul(d,mx/L));d=mul(d,mx/L);L=mx;}
  const u=mul(d,1/L),k=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-k*k)),dt=hint[0]*u[0]+hint[1]*u[1]+hint[2]*u[2];
  let p=[hint[0]-u[0]*dt,hint[1]-u[1]*dt,hint[2]-u[2]*dt];const pl=Math.hypot(p[0],p[1],p[2])||1;
  return {e:add(add(a,mul(u,k)),mul(p,h/pl)),b:b};}

function build(look,anim,dir,fi,tier){
  const P=ANIMS[anim].pose(fi),slp=!!P.sleep,v=slp?0:(dir===2?3:dir),L=look,girl=L.body===1;
  const mat=new Int16Array(BW*BH),tint=new Int8Array(BW*BH),MATS=[null];
  const M=(r,flat)=>{MATS.push({r:r,flat:!!flat});return MATS.length-1;};
  const px=(x,y,m)=>{x=Math.floor(x+1e-6);y=Math.floor(y+1e-6);if(m&&x>=0&&y>=0&&x<BW&&y<BH){mat[y*BW+x]=m;tint[y*BW+x]=0;}};
  const rect=(x,y,w,h,m)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)px(x+i,y+j,m);};
  const tn=(x,y,t)=>{x=Math.floor(x+1e-6);y=Math.floor(y+1e-6);if(x>=0&&y>=0&&x<BW&&y<BH&&mat[y*BW+x])tint[y*BW+x]=t;};
  const at=(x,y)=>{x=Math.floor(x+1e-6);y=Math.floor(y+1e-6);return x>=0&&y>=0&&x<BW&&y<BH?mat[y*BW+x]:0;};
  const line=(x0,y0,x1,y1,m,th)=>{x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;for(let i=0;i<=n;i++)rect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),th||1,th||1,m);};
  // world (fram, sida, upp) -> skärm
  const pr=p=>v===3?[OX+p[0],OY-p[2],p[1]]:v===0?[OX-p[1],OY-p[2]+0.4*p[0],p[0]]:[OX+p[1],OY-p[2]-0.4*p[0],-p[0]];
  // material
  const SK=R3(SKIN[L.skin]),hc=HAIRC[L.hcol],HR=L.hair===5?[H(hc[2]),H(hc[2]),H(hc[3])]:R3(hc),TP=R3(TOPC[L.tcol]),BT=R3(BOTC[L.bcol]),HC=R3(HATC[L.hatc||0]);
  const skirt=L.bot===2,jshorts=L.bot===13,ov=L.bot===0,scarf=L.acc===0,apron=L.acc===1,glas=L.acc===2,slv=[0.8,0.8,0.42,0,0.85,0.85,0.9,0.8,0.95,0.9,0.42,0.95,0.85,0.95,0.9,0.95,0.95,0.92,0.42,0.95,0.85,0.95][L.top];
  // nya plagg (2026-12-15, butiken): index 4+ i top, 3+ i bot, 4+ i acc
  const knit=L.top===4,hood=L.top===5,coat=L.top===6,vest=L.top===7,shorts=L.bot===3||jshorts,work=L.bot===4,lskirt=L.bot===5,
    pack=L.acc===4,sun=L.acc===5,flower=L.acc===6,medal=L.acc===7;
  // tredje omgången (2026-12-15, «hur knäppt och coolt som helst»)
  const space=L.top===8,tux=L.top===9,hawaii=L.top===10,armor=L.top===11,disco=L.top===12,ninja=L.top===13,
    tutu=L.bot===6,kilt=L.bot===7,flare=L.bot===8,pirate=L.bot===9,A2=L.acc;
  // fjärde omgången (2026-12-15, «vanliga kläder»)
  const strip=L.top===14,denim=L.top===15,puff=L.top===16,cardi=L.top===17,polo=L.top===18,college=L.top===19,dvast=L.top===20,chore=L.top===21,
    sweat=L.bot===10,cord=L.bot===11,cargo=L.bot===12,pleat=L.bot===14;
  const TOPR=vest?GOLDV:space?WHITE:tux?DARKC:armor?IRON:ninja?NINJA:denim?DENIM:TP,ARMR=vest||dvast?CREAM:TOPR;
  const fas=P.fl!==undefined?P.fl:fi/ANIMS[anim].frames*Math.PI*2,gang=P.fl!==undefined;
  const mSk=M(SK),mHr=M(HR),mTop=M(TOPR),mBot=M(BT),mLegR=M(skirt||lskirt||tutu||pleat?LEGG:BT),mLegL=M(skirt||lskirt||tutu||pleat?LEGG:BT),mBootR=M(BOOT),mBootL=M(BOOT),mArmR=M(ARMR),mArmL=M(ARMR),mSkR=M(SK),mSkL=M(SK),
    mSockR=M(CREAM),mSockL=M(CREAM),mSash=M(L.tcol===0&&tux?RED:TP),mCape=M(RED),mWing=M(VINGE[A2]&&A2===9?WHITE:BFA),mWing2=M(BFB),mPar=M(PARROT),mNin=M(NINJA),
    fRed=M(FL(0xe8584a),1),fStar=M(FL(0xd42c94),1),fMust=M(FL(mixc(HR[2],0x3a2218,0.45)),1),fGlit=M(FL(mixc(TP[0],0xffffff,0.6)),1),
    mShR=M(SK),mShL=M(SK),mPaR=M(PATCH),mPaL=M(PATCH),mPack=M(PACK),mStrap=M(FL(0x6a4226),1),mRib=M(FL(0x3d6cb8),1),fGoldD=M(FL(0xc8962c),1),fGoldL=M(FL(0xfff0a0),1),
    fShine=M(FL(mixc(TP[0],0xfffbd0,0.65)),1),fTog=M(FL(mulc(TP[2],0.6)),1),mCowb=M(COWB),mFrog=M(FROG),mCrown=M(GOLDV),
    fPink=M(FL(0xf592b8),1),fLeaf=M(FL(0x52ac70),1),fSun=M(FL(0x2a2434),1),fSunL=M(FL(0x9a9ab8),1),fDark=M(FL(0x2a1c1e),1),fBlue=M(FL(0x5a90dc),1),
    mHat=M(HC),mStraw=M(L.hat===7||L.hat===6?STRAW2:STRAW),mRed=M(RED),mCream=M(CREAM),mBelt=M(BELT,1),
    fEye=M(FL(0x2a1a26),1),fWhite=M(FL(0xffffff),1),fBlush=M(FL(mixc(SK[1],0xf08070,0.55)),1),fMouth=M(FL(0xa8323c),1),fGold=M(FL(0xf6d050),1),fTeal=M(FL(0x35c2a8),1),fLash=M(FL(0x3a2218),1),fSkD=M(FL(SK[2]),1),fHrD=M(FL(HR[2]),1),fHrL=M(FL(HR[0]),1);
  const mStr=M(L.tcol===0||L.tcol===12||L.tcol===13?NAVY:CREAM),fDen=M(FL(0x2e4a80),1),mTie=M(L.tcol===1||L.tcol===15?BFB:RED),mMitR=M(HC),mMitL=M(HC),fCuff=M(FL(mixc(BT[0],0xfff8ec,0.5)),1);
  // skelett
  const cr=Math.round((P.cr||0)*K),ln=(P.ln||0)*K,br=P.br||0,hipZ=6-cr,shZ=hipZ+6+br-Math.round(Math.abs(ln)*0.3),sh=[ln,0,shZ],hd=P.hd||[0,0];
  const headF=ln*1.2+hd[0]*K,headZ=shZ+1+Math.round(hd[1]*K),sw=5,fR=mul(P.fR||[0,0],K),fL=mul(P.fL||[0,0],K);
  const rel=h=>[sh[0]+h[0]*K,h[1]*K*1.1,shZ+h[2]*K+0.6];
  const aR=ik([sh[0],sw,shZ],rel(P.hR||[0,sw/K/1.1,-15]),3.2,3.4,[-0.7,0.5,-0.5]);
  let TL=P.tool,hLt=P.hL||[0,-sw/K/1.1,-15];
  if(TL&&v!==3&&Math.abs(TL.d[1])<0.01&&TL.d[0]>0.2){const q=[TL.d[0],0.45*TL.d[0],TL.d[2]],l=Math.hypot(q[0],q[1],q[2]);TL=Object.assign({},TL,{d:[q[0]/l,q[1]/l,q[2]/l]});}
  let aLt=rel(hLt);if(TL&&TL.two){const g=aR.b;aLt=[g[0]+TL.d[0]*TL.two*K,g[1]+TL.d[1]*TL.two*K-1.2,g[2]+TL.d[2]*TL.two*K];}
  const aL=ik([sh[0],-sw,shZ],aLt,3.2,3.4,[-0.7,-0.5,-0.5]);
  const parts=[],put=(z,f)=>parts.push({z:z,f:f,i:parts.length});
  // ---------- ben ----------
  // benets material längs benet (t 0 = höften, 1 = vristen): shorts visar knä och vad, arbetsbyxor har knälappar
  const legM=(right,t)=>jshorts&&t>0.34&&t<=0.44?fCuff:shorts&&t>0.42?(right?mShR:mShL):work&&t>0.45&&t<0.68?(right?mPaR:mPaL):kilt&&t>0.42?(t<0.78?(right?mShR:mShL):(right?mSockR:mSockL)):(right?mLegR:mLegL);
  // extra bredd: utsvängda byxor nedtill, pösiga piratbyxor på mitten
  const legX=t=>flare&&t>0.62?1:pirate&&t>0.12&&t<0.82?1:0;
  // mjukisbyxornas mudd, manchesterns ränder och cargofickan (oc = benets yttre kolumn)
  const vanl=(x2,y,t,e,oc)=>{if(cord)tn(x2+1,y,1);if(sweat&&t>0.84)for(let i=0;i<3+e;i++)tn(x2+i,y,2);if(cargo&&t>0.3&&t<0.56)tn(oc,y,t<0.37?2:1);};
  const leg=(right,far)=>{const f=right?fR:fL,mB=right?mBootR:mBootL,lift=Math.round(f[1]);
    if(v===3){const hx=OX+ln*0.15-1.5,fx=OX+f[0]-1.5,y0=OY-hipZ+1,y1=OY-lift-2;
      for(let y=y0;y<=y1;y++){const t=y1>y0?(y-y0)/(y1-y0):1,x=Math.round(hx+(fx-hx)*t),e=legX(t),x2=x-(pirate?e:0);rect(x2,y,3+e,1,legM(right,t));
        if(pirate)for(let i=0;i<3+e;i+=2)tn(x2+i,y,1);vanl(x2,y,t,e,x2+1);if(far)for(let i=0;i<3+e;i++)tn(x2+i,y,2);}
      const bx=Math.round(fx),by=OY-lift-1;rect(bx,by,3,2,mB);px(bx+3,by+1,mB);if(far)for(let i=0;i<4;i++){tn(bx+i,by,2);tn(bx+i,by+1,2);}return;}
    const s=v===0?1:-1,xx=right?(v===0?OX-4:OX+1):(v===0?OX+1:OX-4),dy=Math.round(0.4*f[0]*s),y0=OY-hipZ+1,y1=OY-lift-2+dy,ut=xx<OX;
    for(let y=y0;y<=y1;y++){const t=y1>y0?(y-y0)/(y1-y0):1,e=legX(t),x2=ut?xx-e:xx;rect(x2,y,3+e,1,legM(right,t));if(pirate)for(let i=0;i<3+e;i+=2)tn(x2+i,y,1);vanl(x2,y,t,e,ut?x2:x2+2+e);}
    rect(xx,y1+1,3,2,mB);};
  // ---------- armar ----------
  const arm=(A,right,far)=>{const mS=right?mArmR:mArmL,mK=right?mSkR:mSkL,s=pr([sh[0],right?sw:-sw,shZ]),e=pr(A.e),h=pr(A.b),pts=[];
    const seg=(a,b)=>{const n=Math.max(1,Math.round(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))));for(let i=0;i<=n;i++)pts.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);};
    seg(s,e);seg(e,h);
    pts.forEach((q,i)=>{const t=i/(pts.length-1),m=(t<=slv&&slv>0)?mS:mK,x=Math.round(q[0]-1),y=Math.round(q[1]);rect(x,y,2,2,m);if(far){tn(x,y,2);tn(x+1,y,2);tn(x,y+1,2);tn(x+1,y+1,2);}
      if(m===mS&&L.top===1){if((x+y)%3===0)tn(x,y,1);if((x+1+y)%3===0)tn(x+1,y+1,1);}
      if(m===mS&&strip&&y%2)rect(x,y,2,1,mStr);if(m===mS&&puff&&y%3===0){tn(x,y,2);tn(x+1,y,2);}});
    const x=Math.round(h[0]-1),y=Math.round(h[1]);rect(x,y,2,2,A2===20?(right?mMitR:mMitL):mK);if(far){tn(x,y,2);tn(x+1,y,2);tn(x,y+1,2);tn(x+1,y+1,2);}};
  // ---------- bål ----------
  // nya överdelar och tillbehör på en rad i bålen. x0/w = radens vänsterkant och bredd, vy 0 fram, 1 bak, 3 profil (fram = höger)
  const plagg=(i,jb,x0,w,yy)=>{const cx=OX-1;
    if(knit&&i<jb){if(i===0)for(let k=0;k<w;k++)tn(x0+k,yy,2);else if(i===2){for(let k=0;k<w;k++)if((x0+k+yy)%2===0)px(x0+k,yy,mCream);}else if(i>=3)for(let k=0;k<w;k++)if((x0+k)%2)tn(x0+k,yy,1);}
    if(hood&&i<jb){if(v===0){if(i===0)for(let k=0;k<w;k++)tn(x0+k,yy,2);if(i===1||i===2){px(cx-1,yy,mCream);px(cx+2,yy,mCream);}if(i>=jb-2)for(let k=-1;k<=2;k++)tn(cx+k,yy,i===jb-2?2:1);}
      else if(v===1){if(i<=2)for(let k=-2;k<=3;k++)tn(cx+k,yy,(k===-2||k===3||i===2)?2:1);}
      else{if(i<=1){px(x0-1,yy,mTop);tn(x0-1,yy,1);}tn(x0,yy,2);}}
    if(coat){if(i===jb-1||i===jb)for(let k=0;k<w;k++)tn(x0+k,yy,i===jb?2:0);
      if(v===0){if(i===1){px(x0+1,yy,fShine);px(x0+2,yy,fShine);}if(i===2)px(x0+1,yy,fShine);if(i%2&&i<jb)px(cx+1,yy,fTog);}
      else if(v===1){if(i===1||i===2)px(x0+1,yy,fShine);}
      else{if(i===1||i===2)px(x0+1,yy,fShine);if(i%2&&i<jb)px(x0+5,yy,fTog);}}
    if(vest&&i<jb){if(v===0){px(cx,yy,mCream);px(cx+1,yy,mCream);if(i===2||i===4)px(cx-1,yy,fGoldD);if(i===0){px(cx-1,yy,mCream);px(cx+2,yy,mCream);}}
      else if(v===3){px(x0+5,yy,mCream);if(i===2||i===4)px(x0+4,yy,fGoldD);}else if(i===jb-1)for(let k=1;k<w-1;k++)tn(x0+k,yy,1);}
    if(pack){if(v===1&&i>=1&&i<=5){rect(cx-2,yy,6,1,mPack);if(i<=2)for(let k=-2;k<=3;k++)tn(cx+k,yy,i===2?2:0);if(i===3){px(cx,yy,fGold);px(cx+1,yy,fGold);}}
      if(v===0&&i<=4){px(x0+1,yy,mStrap);px(x0+w-2,yy,mStrap);}
      if(v===3){if(i>=1&&i<=5){px(x0-1,yy,mPack);px(x0-2,yy,mPack);if(i>=2&&i<=4)px(x0-3,yy,mPack);if(i===2)tn(x0-2,yy,2);}if(i<=2)px(x0+1,yy,mStrap);}}
    if(medal){if(v===0){if(i===0){px(x0+1,yy,mRib);px(x0+w-2,yy,mRib);}if(i===1){px(cx-1,yy,mRib);px(cx+2,yy,mRib);}if(i===2){px(cx,yy,mRib);px(cx+1,yy,mRib);}
        if(i===3){px(cx,yy,fGoldL);px(cx+1,yy,fGold);}if(i===4){px(cx,yy,fGold);px(cx+1,yy,fGoldD);}}
      else if(v===1){if(i===0)for(let k=1;k<w-1;k++)px(x0+k,yy,mRib);}
      else{if(i===0)px(x0+4,yy,mRib);if(i===1)px(x0+5,yy,mRib);if(i===2){px(x0+5,yy,fGoldL);px(x0+6,yy,fGold);}if(i===3){px(x0+5,yy,fGold);px(x0+6,yy,fGoldD);}}}
    // tredje omgången
    if(space&&i<jb){if(i===2)for(let k=0;k<w;k++)px(x0+k,yy,mSash);if(v===0){if(i===3){px(cx,yy,fRed);px(cx+1,yy,fBlue);}if(i===4)px(cx,yy,fGold);}
      if(v===1&&i>=1&&i<=4){for(let k=-1;k<=2;k++)tn(cx+k,yy,i===1||i===4?2:1);}}
    if(tux&&i<jb){if(v===0){px(cx,yy,mCream);px(cx+1,yy,mCream);if(i===0){px(cx-1,yy,mSash);px(cx,yy,mSash);px(cx+1,yy,mSash);px(cx+2,yy,mSash);}
        if(i===1||i===2){tn(cx-1,yy,2);tn(cx+2,yy,2);}if(i===3||i===5)px(cx,yy,fDark);}
      else if(v===3){px(x0+5,yy,mCream);if(i===0){px(x0+5,yy,mSash);px(x0+6,yy,mSash);}}}
    if(hawaii&&i<jb){for(let k=0;k<w;k++){const h=((x0+k)*7+yy*13)%11;if(h===0)px(x0+k,yy,fGold);else if(h===3)px(x0+k,yy,fWhite);else if(h===7)px(x0+k,yy,fPink);}
      if(v===0&&i===0){px(cx,yy,mSk);px(cx+1,yy,mSk);}}
    if(armor&&i<jb){if(i%2)for(let k=0;k<w;k++)tn(x0+k,yy,2);if(v===0){px(cx,yy,fWhite);if(i===1||i===3){px(x0+1,yy,fGold);px(x0+w-2,yy,fGold);}}if(v===3)px(x0+4,yy,fWhite);}
    if(disco&&i<jb){for(let k=0;k<w;k++){if((x0+k+yy+fi)%5===0)px(x0+k,yy,fGlit);}
      if(i===0&&v!==3){px(x0-1,yy,mTop);px(x0+w,yy,mTop);}
      if(fi%4===1){const sx=x0+2+(fi%3);if(i===2){px(sx-1,yy,fWhite);px(sx,yy,fWhite);px(sx+1,yy,fWhite);}if(i===1||i===3)px(sx,yy,fWhite);}}
    if(ninja&&i===jb-1){for(let k=0;k<w;k++)px(x0+k,yy,mSash);if(v!==1)px(v===3?x0-1:x0+w,yy+1,mSash);}
    if(A2===14&&i<=5){if(v===0)px(x0+1+i,yy,mStrap);if(v===3&&i<=3)px(x0+2,yy,mStrap);}
    if(A2===8&&i===0){if(v===0){px(x0,yy,mCape);px(x0+w-1,yy,mCape);px(x0+1,yy,fGold);px(x0+w-2,yy,fGold);}}
    // fjärde omgången: vanliga kläder
    if(strip&&i<jb-1&&i%2===1)for(let k=0;k<w;k++)px(x0+k,yy,mStr);
    if(denim&&i<jb){if(v===0){if(i>=1){px(cx,yy,mSash);px(cx+1,yy,mSash);if(i%2)px(cx-1,yy,fGoldD);}
        if(i===0){px(cx-1,yy,fDen);px(cx+2,yy,fDen);px(x0+1,yy,fDen);px(x0+w-2,yy,fDen);}
        if(i===2){px(x0+1,yy,fDen);px(x0+2,yy,fDen);px(x0+w-2,yy,fDen);px(x0+w-3,yy,fDen);}}
      else if(v===1){if(i===0)for(let k=1;k<w-1;k++)px(x0+k,yy,fDen);if(i===2)for(let k=0;k<w;k++)tn(x0+k,yy,1);}
      else{if(i>=1)px(x0+5,yy,mSash);if(i===0){px(x0+3,yy,fDen);px(x0+4,yy,fDen);}if(i===2)px(x0+3,yy,fDen);}
      if(i===jb-1)for(let k=0;k<w;k++)tn(x0+k,yy,2);}
    if((puff||dvast)&&i<jb){if(i%2)for(let k=0;k<w;k++)tn(x0+k,yy,2);
      if(v!==3){px(x0-1,yy,mTop);px(x0+w,yy,mTop);if(i%2){tn(x0-1,yy,2);tn(x0+w,yy,2);}}else px(x0-1,yy,mTop);
      if(v===0){tn(cx,yy,2);if(i===1)px(x0+1,yy,fShine);if(i===0&&dvast){px(cx,yy,mCream);px(cx+1,yy,mCream);}}
      else if(v===3){tn(x0+5,yy,2);if(i===1)px(x0+1,yy,fShine);if(i===0&&dvast)px(x0+5,yy,mCream);}else if(i===1)px(x0+1,yy,fShine);}
    if(cardi&&i<jb){if(v===0){px(cx,yy,mCream);px(cx+1,yy,mCream);if(i===0){px(cx-1,yy,mCream);px(cx+2,yy,mCream);}else{tn(cx-1,yy,2);if(i%2)px(cx-1,yy,fTog);}}
      else if(v===3){px(x0+5,yy,mCream);if(i%2)px(x0+4,yy,fTog);}
      if(i===jb-1)for(let k=0;k<w;k++)if((x0+k)%2)tn(x0+k,yy,2);}
    if(polo&&i<jb){const lg=L.tcol===0?fRed:fWhite;
      if(v===0){if(i===0){px(x0+1,yy,fShine);px(x0+2,yy,fShine);px(x0+w-2,yy,fShine);px(x0+w-3,yy,fShine);}if(i===1||i===2)px(cx,yy,fTog);if(i===2)px(x0+w-3,yy,lg);}
      else if(v===1){if(i===0)for(let k=1;k<w-1;k++)px(x0+k,yy,fShine);}
      else{if(i===0){px(x0+3,yy,fShine);px(x0+4,yy,fShine);px(x0+5,yy,fShine);}if(i===1)px(x0+5,yy,fTog);}}
    if(college&&i<jb){if(i===jb-1)for(let k=0;k<w;k++)tn(x0+k,yy,(x0+k)%2?2:1);if(i===0&&v!==3)for(let k=1;k<w-1;k++)tn(x0+k,yy,2);
      if(v===0&&i<jb-1){const mP=L.tcol===0?fRed:fWhite;if(i===1){px(cx-1,yy,mP);px(cx+2,yy,mP);}if(i===2)for(let k=-1;k<=2;k++)px(cx+k,yy,mP);if(i===3){px(cx,yy,mP);px(cx+1,yy,mP);}}}
    if(chore&&i<jb){if(v===0){if(i===0){px(x0+1,yy,fTog);px(x0+2,yy,fTog);px(x0+w-2,yy,fTog);px(x0+w-3,yy,fTog);}
        if(i>0&&i%2)px(cx,yy,fGoldD);if(i===2||i===jb-2)for(const k of [1,2,w-3,w-2])tn(x0+k,yy,2);}
      else if(v===1){if(i===0)for(let k=1;k<w-1;k++)px(x0+k,yy,fTog);if(i===jb-1)for(let k=0;k<w;k++)tn(x0+k,yy,1);}
      else{if(i===0){px(x0+4,yy,fTog);px(x0+5,yy,fTog);}if(i===jb-2){tn(x0+2,yy,2);tn(x0+3,yy,2);}}}
    // mjukisbyxornas resår och snören
    if(sweat&&!coat&&i===jb){for(let k=0;k<w;k++){px(x0+k,yy,mBot);tn(x0+k,yy,2);}}
    if(sweat&&!coat&&i===jb+1&&v===0){px(cx,yy,fWhite);px(cx+1,yy,fWhite);}
    // axelväska, halsband och slips
    if(A2===16){if(v===0){if(i<jb)px(x0+w-2-Math.round(i*(w-3)/Math.max(1,jb-1)),yy,mStrap);if(i>=jb-1){rect(OX-6,yy,3,1,mPack);if(i===jb-1)for(let k=-6;k<-3;k++)tn(OX+k,yy,2);if(i===jb)px(OX-5,yy,fGold);}}
      else if(v===1){if(i<jb)px(x0+1+Math.round(i*(w-3)/Math.max(1,jb-1)),yy,mStrap);if(i>=jb-1){rect(OX+3,yy,3,1,mPack);if(i===jb-1)for(let k=3;k<6;k++)tn(OX+k,yy,2);}}
      else{if(i<jb-1)px(x0+2,yy,mStrap);if(i>=jb-1){rect(x0+1,yy,3,1,mPack);if(i===jb-1)for(let k=1;k<4;k++)tn(x0+k,yy,2);}}}
    if(A2===17){if(v===0){if(i===0){px(cx-1,yy,fGold);px(cx+2,yy,fGold);}if(i===1){px(cx,yy,fGold);px(cx+1,yy,fGold);}if(i===2){px(cx,yy,fTeal);px(cx+1,yy,fTeal);}}
      else if(v===3){if(i===1)px(x0+5,yy,fGold);if(i===2)px(x0+5,yy,fTeal);}}
    if(A2===18&&i<jb){if(v===0){if(i===0){px(cx-1,yy,mCream);px(cx+2,yy,mCream);}px(cx,yy,mTie);if(i<jb-1)px(cx+1,yy,mTie);if(i===0)tn(cx,yy,1);}
      else if(v===3&&i<jb-1)px(x0+5,yy,mTie);}
  };
  // ryggen: cape, vingar, gitarr och den jättelånga hästsvansen. Bakom kroppen framifrån och i profil, framför bakifrån.
  const rygg=()=>{const S=pr([sh[0],0,shZ]),sx=Math.round(S[0]),sy=Math.round(S[1]);
    if(A2===8){if(v===3){const len=OY-2-sy;for(let k=0;k<=len;k++){const t=k/len,fl=Math.round(t*(gang?3+Math.sin(fas*2+t*3):1)),x1=sx-2-fl,w=2+Math.round(t*2);
        rect(x1-w+1,sy+k,w,1,mCape);if(k===len)for(let q=0;q<w;q++)tn(x1-w+1+q,sy+k,2);}}
      else{const len=OY-3-sy;for(let k=0;k<=len;k++){const t=k/len,hw=4+Math.round(t*3),o=Math.round(Math.sin(fas+t*2)*t*(gang?1.5:0.6));rect(OX-hw+o,sy+k,hw*2,1,mCape);
        if(k===len)for(let q=0;q<hw*2;q+=2)tn(OX-hw+o+q,sy+k,2);if(v===1&&k>1&&k%3===0)tn(OX-1+o,sy+k,1);}}}
    if(VINGE[A2]){const map=VINGE[A2],fl=Math.round(Math.sin(fi/ANIMS[anim].frames*Math.PI*2)*1.5),bf=A2===13;
      const cell=(x,y,ch)=>{if(ch==='.')return;px(x,y,ch==='b'?mWing2:ch==='o'?fWhite:mWing);if(ch==='W')tn(x,y,2);};
      map.forEach((row,j)=>{for(let c=0;c<row.length;c++){const ch=row[c],dy=c>=4?-Math.round(fl*(c-3)/(bf?3:4)):0,y=sy-4+j+dy;
        if(v===3)cell(sx-2-c,y,ch);else{cell(OX+2+c,y,ch);cell(OX-3-c,y,ch);}}});}
    if(A2===14){const mG=M(GUIT),mN=M(NECK);
      if(v===1){const gx=OX,gy=sy+8;for(let y=-5;y<=4;y++)for(let x=-4;x<=4;x++){const lo=(x*x)/9.5+((y-1.5)*(y-1.5))/7<=1,hi=(x*x)/5.5+((y+2.5)*(y+2.5))/4<=1;if(lo||hi)px(gx+x,gy+y,mG);}
        px(gx,gy,fDark);px(gx-1,gy,fDark);px(gx,gy-1,fDark);line(gx+2,gy-4,gx+5,sy-5,mN);rect(gx+5,sy-7,2,2,mN);px(gx+4,sy-7,fGold);px(gx+7,sy-6,fGold);}
      else if(v===0){line(OX+3,sy+1,OX+5,sy-5,mN);rect(OX+5,sy-7,2,2,mN);px(OX+7,sy-6,fGold);}
      else{rect(sx-5,sy+5,3,7,mG);px(sx-5,sy+5,0);rect(sx-6,sy+7,1,4,mG);line(sx-4,sy+4,sx-6,sy-5,mN);rect(sx-7,sy-7,2,2,mN);}}
    if(L.hair===17&&v!==1){const pp=pr([headF,0,headZ]),hx=Math.round(pp[0]),hy=Math.round(OY-headZ-8+(v===3?0:0.4*headF)),b=gang?Math.round(Math.abs(Math.sin(fas))*2):0,end=OY-b;
      for(let y=hy+(v===3?10:4);y<=end;y++){const t=(y-hy-4)/Math.max(1,end-hy-4),sw=Math.round(Math.sin(fas+t*2.5)*(gang?2:1)*t),x=(v===3?hx-7-Math.round(t*2):hx-1)+sw;
        rect(x,y,2,1,mHr);if((y-hy)%4===0)tn(x,y,1);if((y-hy)%9===0){px(x,y,mRed);px(x+1,y,mRed);}}}
  };
  // papegojan på axeln: guppar och blinkar
  const papegoja=()=>{if(A2!==10)return;const S=pr([sh[0],0,shZ]),sy=Math.round(S[1]),bob=fi%2&&!slp?1:0,blinkP=fi%6===5,fY=M(FL(0xf6c040),1),fK=M(FL(0xf0a020),1);
    const map=['.RR.','RERK','RRR.','RYR.','RBR.','.BB.','.B..'],pal={R:mPar,E:blinkP?mPar:fEye,K:fK,Y:fY,B:fBlue},sp=v===1,bx=v===0?OX-8:v===1?OX+4:Math.round(S[0])-9,by=sy-6-bob;
    map.forEach((row,j)=>{for(let i=0;i<4;i++){const ch=row[sp?3-i:i];if(pal[ch])px(bx+i,by+j,pal[ch]);}});};
  const torso=()=>{const n=shZ-hipZ+1,jb=n-2,ov2=ov&&!coat;
    for(let i=0;i<n;i++){const z=shZ-i,t=n>1?i/(n-1):0,f=sh[0]*(1-t)+ln*0.15*t,m=(i<jb||coat)?mTop:mBot,y=OY-z,ov=ov2;
      if(v===3){const x=Math.round(OX+f-3);rect(x,y,6,1,m);if(i<jb&&L.top===1)for(let k=0;k<6;k++)if((x+k)%3===0||(y%3===0))tn(x+k,y,1);
        if(L.top===3&&i<2){rect(x,y,2,1,mSk);rect(x+4,y,2,1,mSk);}
        if(ov&&i>=2&&i<jb)rect(x+3,y,3,1,mBot);if(ov&&i<2)px(x+3,y,mBot);if(ov&&i===2)px(x+4,y,fGold);
        if(!ov&&!coat&&i===jb){rect(x,y,6,1,mBelt);px(x+5,y,fGold);}plagg(i,jb,x,6,y);
        if(apron&&i>=1){px(x+5,y,mCream);px(x+6,y,mCream);}
        if(scarf&&i===0){rect(x,y,6,1,mRed);const fl=P.fl===undefined?0:Math.round(Math.sin(P.fl)*0.9);px(x-1,y,mRed);px(x-2,y+(P.fl===undefined?1:fl),mRed);if(P.fl===undefined)px(x-2,y+2,mRed);else px(x-3,y+fl,mRed);}
      }else{const dy=Math.round(0.4*f*(v===0?1:-1)),ins=(girl&&i>=2&&i<jb)?1:0,x=OX-4+ins,w=8-ins*2,yy=y+dy;rect(x,yy,w,1,m);
        if(i<jb&&L.top===1)for(let k=0;k<w;k++)if((x+k)%3===0||(yy%3===0))tn(x+k,yy,1);
        if(L.top===3&&i<2){px(OX-4,yy,mSk);px(OX+3,yy,mSk);if(i===0){px(OX-2,yy,mSk);px(OX-1,yy,mSk);px(OX,yy,mSk);px(OX+1,yy,mSk);}}
        if(v===0){if(ov){if(i<2){px(OX-3,yy,mBot);px(OX+2,yy,mBot);}else if(i<jb){rect(OX-3,yy,6,1,mBot);if(i===2){px(OX-3,yy,fGold);px(OX+2,yy,fGold);}}}
          else if(i===jb&&!coat){rect(x,yy,w,1,mBelt);px(OX-1,yy,fGold);px(OX,yy,fGold);}else if(i<jb&&L.top<2&&i>0){px(OX-1,yy,0);px(OX-1,yy,mTop);tn(OX,yy,i%2?1:0);}
          if(apron&&i>=1)rect(OX-2,yy,4,1,mCream);
          if(scarf&&i===0){rect(OX-3,yy,6,1,mRed);}if(scarf&&i===1){px(OX-3,yy,mRed);px(OX-2,yy,mRed);}if(scarf&&i===2)px(OX-3,yy,mRed);}
        else{if(ov){if(i<jb-1){px(OX-3,yy,mBot);px(OX+2,yy,mBot);}else if(i<jb)rect(OX-3,yy,6,1,mBot);}else if(i===jb&&!coat)rect(x,yy,w,1,mBelt);
          if(apron&&i===jb-1){rect(OX-4,yy,8,1,mCream);}if(apron&&i===jb){px(OX-1,yy,mCream);px(OX,yy,mCream);}
          if(scarf&&i===0)rect(OX-3,yy,6,1,mRed);if(scarf&&(i===1||i===2)){px(OX-1,yy,mRed);if(i===1)px(OX,yy,mRed);}}
        plagg(i,jb,x,w,yy);}}
    // kjol / förkläde under höften
    const yb=OY-hipZ+1+(v===3?0:Math.round(0.4*ln*0.15*(v===0?1:-1)));
    if(skirt){if(v===3){rect(Math.round(OX+ln*0.15-4),yb,8,2,mBot);rect(Math.round(OX+ln*0.15-4),yb+2,9,1,mBot);}else{rect(OX-5,yb,10,3,mBot);for(let k=-4;k<5;k+=3)tn(OX+k,yb+1,1);}}
    // lång kjol ända ner till stövlarna, lite vidare nedtill och med veck
    if(lskirt){const ye=OY-2;if(v===3){const sx=Math.round(OX+ln*0.15-4);for(let y=yb;y<=ye;y++){const e=y-yb>3?1:0;rect(sx-e,y,8+e*2,1,mBot);if(y-yb>1)tn(sx+3,y,1);}}
      else for(let y=yb;y<=ye;y++){const e=y-yb>3?1:0;rect(OX-5-e,y,10+e*2,1,mBot);if(y-yb>1)for(const q of [-3,0,3])tn(OX+q,y,1);}}
    // tutu: tyll som står rakt ut från höften · kilt: rutigt i bcol till knät, med sporran framtill
    if(tutu){if(v===3){const sx=Math.round(OX+ln*0.15-4);rect(sx-2,yb,12,1,mBot);rect(sx-3,yb+1,14,1,mBot);for(let k=0;k<14;k+=2)tn(sx-3+k,yb+1,2);}
      else{rect(OX-7,yb,14,1,mBot);rect(OX-8,yb+1,16,1,mBot);for(let k=0;k<16;k+=2)tn(OX-8+k,yb+1,2);}}
    if(kilt){const x0=v===3?Math.round(OX+ln*0.15-4):OX-5,w=v===3?8:10;for(let y=yb;y<yb+4;y++){rect(x0,y,w,1,mBot);for(let k=0;k<w;k++){const a=(x0+k)%3===0,b=y%3===0;if(a||b)tn(x0+k,y,a&&b?2:1);}}
      if(v===0){rect(OX-1,yb+1,2,2,mPack);px(OX-1,yb+1,fGold);}}
    // veckad kjol till knäna
    if(pleat){const x0=v===3?Math.round(OX+ln*0.15-4):OX-5,w=v===3?8:10;for(let y=yb;y<yb+5;y++){const e=y-yb>2?1:0;rect(x0-e,y,w+e*2,1,mBot);
      for(let k=0;k<w+e*2;k++)if((x0-e+k)%2)tn(x0-e+k,y,y===yb+4?2:1);}}
    // regnjackan räcker en rad nedanför höften
    if(coat&&!skirt&&!lskirt){if(v===3)rect(Math.round(OX+ln*0.15-3),yb,6,1,mTop);else{rect(OX-4,yb,8,1,mTop);for(let k=-4;k<4;k++)tn(OX+k,yb,2);}}
    if(apron){if(v===0)rect(OX-3,yb,6,2,mCream);else if(v===3){rect(Math.round(OX+ln*0.15)+2,yb,2,2,mCream);}}
  };
  // ---------- huvud ----------
  const head=()=>{const pp=pr([headF,0,headZ]),cx=Math.round(pp[0]),ty=Math.round(OY-headZ-8+(v===3?0:0.4*headF*(v===0?1:-1))),hat=L.hat,st=({13:8,17:4,18:0,19:8,20:8,21:0})[L.hair]??L.hair,blink=P.blink||slp,buzz=st===5||st===10,bare=hat===3||hat===4||hat===23;
    const hp=(x,r,m)=>px(cx+x,ty+r,m),hr=(x0,x1,r,m)=>{for(let x=x0;x<=x1;x++)hp(x,r,m);};
    // tredje omgången: hår, ansikte och hattar. prof = profil (tittar åt höger), back = bakifrån.
    // Rader [r, a, b] i framvyns koordinater; i profil flyttas högerkanten ett steg in (huvudet är x −5..3 där).
    const ny=(prof,back)=>{const H0=L.hair,rows=(list,m)=>list.forEach(q=>hr(q[1],prof?q[2]-1:q[2],q[0],m)),fT=M(FL(0x2e5a2a),1);
      // --- hår som står upp (syns bara utan hatt eller med blomkrans) ---
      if(bare&&H0===12){(prof?[[-4,-1],[-5,-2],[-6,-3],[-2,-1],[-3,-2],[-3,-3],[0,-1],[0,-2],[-1,-3],[2,-1],[2,-2],[-6,1],[-7,1],[-7,3],[-8,3],[-6,5]]
          :[[-5,-1],[-4,-2],[-4,-1],[-3,-1],[-2,-3],[-2,-2],[-2,-1],[-1,-1],[0,-4],[0,-3],[0,-2],[0,-1],[1,-1],[2,-3],[2,-2],[2,-1],[3,-1],[4,-2],[4,-1],[5,0]]).forEach(q=>hp(q[0],q[1],mHr));
        (prof?[[-6,-3],[-3,-3],[-1,-3]]:[[-4,-2],[-2,-3],[0,-4],[2,-3],[4,-2]]).forEach(q=>hp(q[0],q[1],fHrL));}
      if(bare&&H0===14){rows([[-6,-2,1],[-5,-3,2],[-4,-4,3],[-3,-4,3],[-2,-4,3],[-1,-4,3]],mHr);hp(prof?-3:-2,-5,fHrL);hp(prof?-4:-3,-4,fHrL);hr(-1,prof?0:1,-2,fHrD);hr(-3,-2,-3,fHrD);}
      if(bare&&H0===15){if(prof){hr(-3,-1,-3,mHr);hr(-4,0,-2,mHr);hr(-4,0,-1,mHr);hp(-3,-3,fHrL);}
        else[-5,2].forEach(x=>{hr(x,x+2,-3,mHr);hr(x-1,x+3,-2,mHr);hr(x-1,x+3,-1,mHr);hr(x,x+2,0,mHr);hp(x,-2,fHrL);});}
      if(H0===16){(prof?[[-7,0],[-8,1],[-7,2],[-8,4],[-7,6],[-6,-1],[-5,-2],[-4,-3],[-2,-2],[-1,-3],[1,-2],[2,-1],[-6,8]]
          :[[-7,0],[-8,-1],[-6,-1],[-7,2],[-8,3],[-7,5],[6,0],[7,-1],[5,-1],[6,2],[7,3],[6,5],[-4,-2],[-3,-3],[-1,-2],[0,-3],[2,-2],[3,-3]]).forEach(q=>{if(bare||q[1]>2)hp(q[0],q[1],mHr);});
        if(bare&&fi%4<2){hp(prof?0:4,-4,fGold);hp(prof?1:5,-5,fGold);}}
      if(L.hair===17&&back){const sw=Math.round(Math.sin(fas)*2),b=gang?Math.round(Math.abs(Math.sin(fas))*2):0,end=OY-ty-b;
        for(let r=12;r<=end;r++){const t=(r-12)/Math.max(1,end-12),x=Math.round(-1+sw*t);hp(x,r,r%4?mHr:fHrD);hp(x+1,r,r%4?fHrD:mHr);if(r%9===0){hp(x,r,mRed);hp(x+1,r,mRed);}}}
      // --- ansiktet ---
      if(!back){if(prof){if(ninja){hr(-1,3,7,mNin);hr(-2,2,8,mNin);}
          if(A2===11){hp(1,4,fGold);hp(2,4,fGold);hp(0,5,fGold);hp(3,5,fGold);hr(1,2,5,fStar);hr(1,2,6,fStar);hp(0,7,fGold);hp(3,7,fGold);}
          if(A2===12){hr(1,3,7,fMust);hp(4,7,fMust);hp(0,6,fMust);}
          if(A2===15){hr(1,2,5,fDark);hr(1,2,6,fDark);hr(-5,0,4,fDark);}}
        else{if(ninja){hr(-5,4,7,mNin);hr(-4,3,8,mNin);hr(-5,4,6,mNin);hr(-4,-3,6,fEye);hr(2,3,6,fEye);}
          if(A2===11)[-4,2].forEach(ex=>{hr(ex,ex+1,3,fGold);hr(ex-2,ex+3,4,fGold);hr(ex,ex+1,5,fStar);hr(ex,ex+1,6,fStar);hp(ex-1,5,fGold);hp(ex+2,5,fGold);hp(ex-1,7,fGold);hp(ex+2,7,fGold);});
          if(A2===12){hr(-4,3,7,fMust);hp(-5,6,fMust);hp(4,6,fMust);}
          if(A2===15){hr(-5,-2,5,fDark);hr(-4,-3,6,fDark);hr(-5,-2,4,fDark);hr(-1,4,3,fDark);}}}
      else if(A2===15)hr(-5,4,3,fDark);
      // --- hattar 12–19 ---
      if(hat===12){const mPi=M(DARKC);rows([[-2,-3,2],[-1,-4,3],[0,-4,3],[1,-6,5],[2,-7,6]],mPi);hp(-7,1,mPi);hp(-7,0,mPi);hp(prof?5:6,1,mPi);hp(prof?5:6,0,mPi);
        hp(-7,-1,fGold);hp(prof?5:6,-1,fGold);if(!back){const sx=prof?0:-1;hp(sx,-1,fWhite);hp(sx+1,-1,fWhite);hp(sx,0,fWhite);hp(sx+1,0,fWhite);hp(sx,0,fDark);if(!prof){hp(-2,1,fWhite);hp(1,1,fWhite);}}}
      if(hat===13){const mH=M(WHITE),c0=prof?-1:-0.5;
        for(let y=-4;y<=10;y++)for(let x=-9;x<=8;x++){const d=Math.hypot(x-c0,(y-4)*1.05);if(d>7.6)continue;if(d>6.3||back||(prof&&x<-1)||y>=9)hp(x,y,mH);}
        if(!back)[[-4,0],[-5,1],[-3,-1],[2,7]].forEach(q=>hp(prof?q[0]+3:q[0],q[1],fWhite));hp(prof?-3:3,-4,fDark);hp(prof?-3:3,-5,fRed);}
      if(hat===14){const tipp=prof?-1:1;hr(-7,prof?5:6,2,mHat);if(back)hr(-6,prof?4:5,3,mHat);
        for(let r=1;r>=-9;r--){const k=1-r,w=Math.max(1,Math.round(5-k*0.45)),c=r<-5?(-5-r)*tipp:0;hr(-w+c+(prof?-1:0),w-1+c+(prof?-1:0),r,mHat);}
        hr(-5,prof?3:4,1,fGold);[[-2,-1],[1,-3],[-1,-5],[2,-7]].forEach(q=>hp(prof?q[0]-1:q[0],q[1],fGold));}
      if(hat===15){const mSt=M(IRON),mHo=M(HORN);rows([[-2,-3,2],[-1,-4,3],[0,-5,4],[1,-5,4]],mSt);rows([[2,-5,4]],fGoldD);hp(-3,1,fWhite);hp(prof?1:2,1,fWhite);
        if(prof){[[2,0],[3,0],[3,-1],[4,-1],[4,-2],[4,-3],[3,-4]].forEach(q=>hp(q[0],q[1],mHo));[[-6,0],[-7,0],[-7,-1],[-8,-2],[-8,-3]].forEach(q=>{hp(q[0],q[1],mHo);tn(cx+q[0],ty+q[1],2);});}
        else{[[-6,1],[-7,1],[-7,0],[-8,0],[-8,-1],[-8,-2],[-8,-3],[-7,-4]].forEach(q=>{hp(q[0],q[1],mHo);hp(-1-q[0],q[1],mHo);});hp(-7,-1,mHo);hp(6,-1,mHo);if(!back){hr(-1,0,3,mSt);hr(-1,0,4,mSt);hr(-1,0,5,mSt);}}}
      if(hat===16){const mD=M(DINO),mSp=M(SPIKE);
        for(let r=-1;r<=9;r++){const w=r<0?4:r<1?5:6;for(let x=-w;x<=w-1;x++){const xx=prof?x-1:x;
          if(!back&&!prof&&r>=3&&r<=8&&x>=-4&&x<=3)continue;if(prof&&r>=3&&r<=8&&xx>=0)continue;hp(xx,r,mD);}}
        if(!back)for(let x=prof?0:-4;x<=3;x++)if(x%2===0)hp(x,3,fWhite);
        (prof?[[-1,-2],[-3,-2],[-3,-3],[-5,-1],[-6,-1],[-8,1],[-8,2],[-8,4],[-8,5],[-8,7]]:back?[[-1,-3],[0,-3],[-1,-2],[0,-2],[-1,1],[0,1],[-1,4],[0,4],[-1,7],[0,7]]:[[-1,-3],[0,-3],[-1,-2],[0,-2],[-4,-2],[3,-2]]).forEach(q=>hp(q[0],q[1],mSp));}
      if(hat===17){const p4=fi%4,c=prof?-1:-0.5;hp(Math.floor(c),-3,fDark);
        if(p4===0){hr(Math.floor(c)-4,Math.floor(c)-1,-4,fRed);hr(Math.floor(c)+1,Math.floor(c)+4,-4,fBlue);}else if(p4===2){hr(Math.floor(c)-4,Math.floor(c)-1,-4,fBlue);hr(Math.floor(c)+1,Math.floor(c)+4,-4,fRed);}
        else{hr(Math.floor(c)-2,Math.floor(c)-1,-4,p4===1?fRed:fBlue);hr(Math.floor(c)+1,Math.floor(c)+2,-4,p4===1?fBlue:fRed);}hp(Math.floor(c),-4,fGold);}
      if(hat===18){const mW=M(WHITE);rows([[-5,-3,2],[-4,-5,4],[-3,-6,5],[-2,-6,5],[-1,-6,5],[0,-5,4],[1,-5,4],[2,-5,4]],mW);for(let r=-4;r<=-1;r++)[-3,0,3].forEach(x=>tn(cx+(prof?x-1:x),ty+r,1));for(let x=-5;x<=4;x++)tn(cx+x,ty+1,1);}
      if(hat===19){for(let r=1;r>=-5;r--){const w=Math.max(1,Math.round(4-(1-r)*0.55));hr(-w+(prof?-1:0),w-1+(prof?-1:0),r,mHat);}
        [[-2,0],[1,-1],[-1,-3],[2,1]].forEach((q,i)=>hp(prof?q[0]-1:q[0],q[1],i%2?fGold:fWhite));hr(prof?-2:-1,prof?-1:0,-6,fPink);hr(prof?-2:-1,prof?-1:0,-7,fPink);if(!back&&!prof){hp(-5,3,fDark);hp(4,3,fDark);}}
      // --- fjärde omgången: vanliga frisyrer (bara där huden syns, så hattbrättet ligger kvar) ---
      const hs=(x,r)=>{if(at(cx+x,ty+r)===mSk)hp(x,r,mHr);},hh=(x,r,m)=>{if(at(cx+x,ty+r)===mHr)hp(x,r,m);};
      if(H0===18){if(prof){hs(2,3);hs(3,3);hs(2,4);hh(-1,1,fHrL);hh(0,1,fHrL);}
        else if(!back){for(let x=-4;x<=1;x++)hs(x,3);hs(-5,4);hs(-4,4);hh(1,1,fHrD);hh(2,0,fHrD);hh(-2,2,fHrL);hh(-1,2,fHrL);}else{hh(1,0,fHrD);hh(1,1,fHrD);}}
      if(H0===19){for(let r=4;r<=12;r+=2){let a=null,b=null;for(let x=-9;x<=8;x++)if(at(cx+x,ty+r)===mHr){if(a===null)a=x;b=x;}
          if(a!==null&&a<-4)hp(a-1,r,mHr);if(!prof&&b!==null&&b>3)hp(b+1,r,mHr);}
        for(let y=0;y<=13;y++)for(let x=-9;x<=8;x++)if(((x+y*2)%4+4)%4===0)hh(x,y,fHrD);}
      if(H0===20){if(prof){hs(2,3);hs(3,3);}else if(!back){for(let x=-5;x<=4;x++)hs(x,3);for(let x=-5;x<=4;x+=2)hh(x,3,fHrD);}}
      if(H0===21){if(prof){for(let r=7;r<=12;r++){hp(-5,r,r%2?mHr:fHrD);hp(-4,r,r%2?fHrD:mHr);}hp(-5,13,mRed);hp(-4,13,mRed);}
        else{const bx=back?-6:4;hp(bx,3,mHr);for(let r=4;r<=12;r++){hp(bx,r,r%2?mHr:fHrD);hp(bx+1,r,r%2?fHrD:mHr);}hp(bx,13,mRed);hp(bx+1,13,mRed);}}
      // --- hattar 20–24 ---
      if(hat===20){rows([[-2,-3,2],[-1,-4,3],[0,-4,3],[1,-5,4],[2,-6,5],[3,-7,6]],mHat);for(let x=-4;x<=(prof?2:3);x++)tn(cx+x,ty+1,2);for(let x=-7;x<=(prof?5:6);x++)tn(cx+x,ty+3,2);}
      if(hat===21){rows([[-1,-4,2],[0,-6,3],[1,-6,4],[2,-5,4]],mHat);hp(prof?-2:-1,-2,mHat);for(let x=-5;x<=(prof?3:4);x++)tn(cx+x,ty+2,2);}
      if(hat===22){if(prof){hr(-3,1,-1,mHat);hr(-4,2,0,mHat);hr(-5,3,1,mHat);hr(-5,3,2,mHat);hr(-9,-5,3,mHat);for(let x=-9;x<=-5;x++)tn(cx+x,ty+3,2);hp(-1,-2,mHat);}
        else{rows([[-1,-3,2],[0,-4,3],[1,-5,4],[2,-5,4]],mHat);hp(-1,-2,mHat);hp(0,-2,mHat);
          if(back){hr(-5,4,3,mHat);for(let x=-5;x<=4;x++)tn(cx+x,ty+3,2);hp(-1,1,fWhite);hp(0,1,fWhite);}else{hr(-1,0,2,mHr);hp(-1,1,fDark);hp(0,1,fDark);}}}
      if(hat===23){hr(-5,prof?3:4,2,mHat);for(let x=-5;x<=4;x+=2)tn(cx+x,ty+2,1);if(back){hp(-1,3,mHat);hp(0,3,mHat);hp(-2,4,mHat);hp(1,4,mHat);}if(prof){hp(-6,3,mHat);hp(-7,4,mHat);}}
      if(hat===24){rows([[-2,-3,2],[-1,-4,3],[0,-5,4],[1,-5,4]],mHat);rows([[2,-5,4]],mCream);hp(prof?-2:-1,-3,mCream);
        if(prof){for(let r=3;r<=7;r++)hr(-4,-3,r,mHat);hp(-4,8,mCream);hp(-3,8,mCream);}
        else[-7,5].forEach(x=>{for(let r=3;r<=6;r++)hr(x,x+1,r,mHat);hp(x,7,mCream);hp(x+1,7,mCream);});}
      // Stjärnmössa (Festpasset, rapporten p6): stickad mössa med vit snöflingsrand, uppvikt kant och en guldstjärna i toppen
      if(hat===25){const o=prof?-1:0;rows([[-2,-3,2],[-1,-4,3],[0,-5,4],[1,-5,4]],mHat);rows([[2,-5,4]],mCream);
        for(let x=-4;x<=3;x+=2)hp(x+o,0,mCream);for(let x=-5;x<=4;x+=3)tn(cx+x+o,ty+2,1);
        hr(-2+o,1+o,-3,mHat);hr(-1+o,0+o,-4,mHat);
        hp(o,-5,fGold);hp(o-1,-6,fGold);hp(o,-6,fGold);hp(o+1,-6,fGold);hp(o,-7,fGold);}
      // --- hörlurar och örhängen ---
      if(A2===19){const mPh=M([0x8a8498,0x5a546c,0x3a3650]),topp=bare||hat===3;
        if(prof){if(topp)for(let r=-1;r<=3;r++)hp(-2,r,mPh);for(let r=4;r<=6;r++)hr(-3,-1,r,mPh);hp(-2,5,fRed);}
        else{if(topp){hr(-3,2,-1,mPh);hp(-4,0,mPh);hp(3,0,mPh);hp(-5,1,mPh);hp(4,1,mPh);hp(-6,2,mPh);hp(5,2,mPh);}
          for(let r=3;r<=6;r++){hr(-7,-6,r,mPh);hr(5,6,r,mPh);}hp(back?6:-7,4,fRed);hp(back?-7:6,4,fRed);}}
      if(A2===21){if(prof)hp(-3,8,fGold);else{hp(-6,7,fGold);hp(5,7,fGold);}}
      // regnbågshåret: färga om allt hår rad för rad
      if(L.hair===13){const RBm=RB.map(r=>M(r));for(let y=-8;y<=16;y++)for(let x=-10;x<=10;x++){const m=at(cx+x,ty+y);if(m===mHr||m===fHrD||m===fHrL)hp(x,y,RBm[(((y+8)>>1)%6+6)%6]);}}
    };
    if(v===3){ // profil, tittar åt höger
      if(st===4){[[-6,3],[-7,4],[-7,5],[-7,6],[-6,7],[-6,8],[-7,9]].forEach(q=>{hp(q[0],q[1],mHr);hp(q[0]+1,q[1],mHr);});hp(-5,3,mRed);}
      if(st===2){rect(cx-7,ty+5,2,4,mHr);hp(-6,9,mHr);hp(-6,4,mRed);}
      if(st===6)for(let r=-2;r<=6;r++){const w=r<-1?3:r<0?5:r>5?4:6;hr(-1-w,-1+w-(r>3?4:0),r,mHr);}
      if(st===1){[[-6,2],[-6,4],[-6,6],[-5,8]].forEach(q=>{hp(q[0],q[1],mHr);hp(q[0],q[1]+1,mHr);});}
      if(st===8)for(let r=3;r<=11;r++){hr(r>8?-7:-6,-4,r,mHr);if(r%3===0)hp(-5,r,fHrD);}
      if(st===9){for(let r=2;r<=8;r++)hr(-6,-3,r,mHr);hp(-5,9,mHr);hp(-4,9,mHr);}
      hr(-3,1,0,mHr);hr(-4,2,1,mHr);hr(-5,3,2,mHr);
      hr(-5,buzz?-3:1,3,mHr);hr(buzz?-2:2,3,3,mSk);hr(-5,buzz?-4:-2,4,mHr);hr(buzz?-3:-1,3,4,mSk);
      hr(-5,buzz?-5:-3,5,mHr);hr(buzz?-4:-2,3,5,mSk);hr(-5,buzz?-6:-3,6,mHr);hr(buzz?-4:-2,3,6,mSk);hp(4,6,mSk);
      hr(-4,3,7,mSk);if(!buzz)hp(-4,7,mHr);hr(-3,2,8,mSk);hp(-2,5,fSkD);
      if(blink){hp(2,6,fEye);hp(1,6,fEye);}else{hp(2,5,fEye);hp(2,6,fEye);hp(1,5,fWhite);}
      hp(0,7,fBlush);hp(3,7,P.open?fWhite:fMouth);if(girl&&!blink)hp(3,4,fLash);if(glas){const fG=M(FL(0x8a9ab8),1);hp(1,4,fG);hp(2,4,fG);hp(3,4,fG);hp(0,5,fG);hp(-1,5,fG);hp(3,5,fG);}
      if(st===3){for(let r=8;r<=13;r++){hp(-5,r,r%2?mHr:fHrD);hp(-4,r,r%2?fHrD:mHr);}hp(-5,14,mRed);hp(-4,14,mRed);}
      if(st===11){for(let r=7;r<=12;r++){hp(-5,r,r%2?mHr:fHrD);hp(-4,r,r%2?fHrD:mHr);}hp(-5,13,mRed);hp(-4,13,mRed);}
      if(st===9)hr(-5,3,3,mHr);
      if(st===10){hr(-4,2,1,fHrD);hr(-5,3,2,fHrD);if(bare){hr(-4,1,-1,mHr);[-4,-3,-1,0].forEach(x=>hp(x,-2,mHr));hp(-3,-3,mHr);hp(0,-3,fHrL);}}
      if(st===7&&bare){hr(-4,-3,-2,mHr);hr(-5,-2,-1,mHr);hp(-4,-2,fHrL);hp(-3,0,mRed);}
      if(st===0&&(hat===3||hat===4)){hp(2,-1,mHr);hp(3,0,mHr);}
      // hattar
      if(hat===0||hat===7||hat===6){hr(-4,1,-2,mStraw);hr(-5,2,-1,mStraw);hr(-5,2,0,mStraw);hr(-5,2,1,hat===0?mRed:mHat);hr(-8,6,2,mStraw);hr(-7,5,3,mStraw);if(hat===0){hp(-5,-3,fTeal);hp(-6,-4,fTeal);hp(-5,-2,fTeal);}
        if(hat===6)for(let r=4;r<=9;r++)for(let x=-6;x<=5;x++)if((x+r)%2===0&&(x<-4||x>3||r>8))hp(x,r,fWhite);}
      if(hat===1||hat===17){hr(-3,1,-1,mHat);hr(-4,2,0,mHat);hr(-5,3,1,mHat);hr(-5,3,2,mHat);hr(2,7,3,mHat);hp(-1,-2,mHat);}
      if(hat===2){hr(-4,2,0,mHat);hr(-5,3,1,mHat);hr(-5,3,2,mHat);hp(-2,1,fWhite);hp(1,1,fWhite);hp(-4,2,fWhite);hp(-6,2,mHat);hp(-7,3,mHat);hp(-6,3,mHat);hp(-7,4,mHat);}
      if(hat===5){hr(-3,1,-1,mHat);hr(-4,2,0,mHat);hr(-5,3,1,mHat);hr(-5,3,2,mCream);hp(-1,-2,fWhite);hp(0,-2,fWhite);hp(-1,-3,fWhite);hp(0,-3,fWhite);}
      if(hat===4){[[-5,1,0xf06090],[-3,1,0xffffff],[-1,1,0xf6d050],[1,1,0xf06090],[3,2,0xffffff]].forEach(q=>hp(q[0],q[1],M(FL(q[2]),1)));hp(-4,1,fTeal);hp(-2,1,fTeal);hp(0,1,fTeal);hp(2,1,fTeal);}
      if(hat===8){hr(-3,-2,-3,mCowb);hr(0,1,-3,mCowb);for(let r=-2;r<=0;r++)hr(-4,2,r,mCowb);hr(-5,3,1,mHat);hr(-8,6,2,mCowb);hp(-8,1,mCowb);hp(6,1,mCowb);}
      if(hat===9){const mP=M(CREAM);hr(-2,0,-2,mHat);hr(-3,1,-1,mHat);hr(-4,2,0,mCream);hr(-5,3,1,mHat);hr(-5,3,2,mCream);hr(-3,-2,-5,mP);hr(-4,-1,-4,mP);hr(-4,-1,-3,mP);}
      if(hat===10){hr(-3,1,-1,mFrog);hr(-4,2,0,mFrog);hr(-5,3,1,mFrog);hr(-5,3,2,mFrog);hr(0,1,-3,mFrog);hr(-1,2,-2,mFrog);hp(0,-2,fWhite);hp(1,-2,fEye);
        hr(-4,-3,-3,mFrog);hr(-5,-2,-2,mFrog);for(let x=-5;x<=-2;x++){tn(cx+x,ty-2,2);tn(cx+x,ty-3,2);}hp(2,1,fPink);}
      if(hat===11){hr(-4,1,0,mCrown);hr(-4,1,1,mCrown);[-4,1].forEach(x=>{hp(x,-1,mCrown);hp(x,-2,fGoldL);});hp(-2,-1,mCrown);hp(-2,-2,mCrown);hp(-2,-3,fGoldL);hp(-1,0,M(FL(0xe8584a),1));hp(-3,1,fBlue);}
      if(sun){hr(0,3,5,fSun);hp(1,6,fSun);hp(2,6,fSun);hr(-2,-1,5,fSun);hp(2,5,fSunL);}
      if(flower){[[-2,1],[-3,2],[-1,2],[-2,3]].forEach(q=>hp(q[0],q[1],fPink));hp(-2,2,fGold);hp(-3,3,fLeaf);}
      ny(true,false);
      return;}
    const back=v===1;
    // hår bakom huvudet
    if(st===6)for(let r=-2;r<=6;r++){const w=r<-1?4:r<0?6:r>5?5:7;hr(-w,w-1,r,mHr);}
    if(st===1){[-6,5].forEach(x=>{for(let r=2;r<=7;r+=2){hp(x,r,mHr);hp(x,r+1,mHr);}});}
    if(st===2){[-7,5].forEach(x=>{rect(cx+x,ty+5,2,4,mHr);hp(x+(x<0?1:0),4,mRed);});}
    if(st===4&&!back){hp(5,6,mHr);hp(5,7,mHr);hp(6,8,mHr);hp(5,8,mHr);}
    if(st===8)for(let r=3;r<=11;r++){hp(-6,r,mHr);hp(5,r,mHr);if(r>=7){hp(-5,r,mHr);hp(4,r,mHr);}}
    if(st===9)for(let r=3;r<=8;r++)hr(-6,5,r,mHr);
    hr(-3,2,0,mHr);hr(-4,3,1,mHr);hr(-5,4,2,mHr);
    if(back){for(let r=3;r<=7;r++)hr(r>6?-4:-5,r>6?3:4,r,mHr);hr(-2,1,8,mSk);if(buzz){for(let r=5;r<=7;r++)hr(-4,3,r,mSk);hp(-5,5,mSk);hp(4,5,mSk);hr(-5,4,4,mHr);}else{hp(-3,5,fHrD);hp(0,6,fHrD);hp(2,4,fHrD);hp(-1,3,fHrL);}
      if(st===3){for(let r=8;r<=13;r++){hp(-1,r,r%2?mHr:fHrD);hp(0,r,r%2?fHrD:mHr);}hp(-1,14,mRed);hp(0,14,mRed);}
      if(st===4){hp(-1,3,mRed);hp(0,3,mRed);for(let r=4;r<=11;r++){hp(-1,r,mHr);hp(0,r,mHr);if(r>5&&r<10){hp(-2,r,mHr);hp(1,r,mHr);}}}
    }else{
      hr(-5,4,3,mHr);if(buzz)hr(-4,3,3,mSk);else if(st!==9){hp(-2,3,mSk);hp(-1,3,mSk);hp(2,3,mSk);}
      for(let r=4;r<=6;r++){hr(-5,4,r,mSk);if(!buzz&&r<6){hp(-5,r,mHr);hp(4,r,mHr);}}
      hr(-4,3,7,mSk);hr(-3,2,8,mSk);
      if(blink){hr(-4,-3,6,fEye);hr(2,3,6,fEye);}else{hp(-4,5,fWhite);hp(-3,5,fEye);hr(-4,-3,6,fEye);hp(2,5,fWhite);hp(3,5,fEye);hr(2,3,6,fEye);}
      hp(-4,7,fBlush);hp(3,7,fBlush);if(P.open){hp(-1,7,fMouth);hp(0,7,fMouth);hp(-1,8,fWhite);hp(0,8,fMouth);}else{hp(-1,7,fMouth);hp(0,7,fMouth);}
      if(girl&&!blink){hp(-5,4,fLash);hp(4,4,fLash);hp(-4,4,fLash);hp(3,4,fLash);}
      if(glas){const fG=M(FL(0x8a9ab8),1);hr(-5,-2,4,fG);hr(1,4,4,fG);hp(-2,5,fG);hp(1,5,fG);hp(-1,4,fG);hp(0,4,fG);hp(-5,5,fG);hp(4,5,fG);}
      if(st===3){for(let r=8;r<=12;r++){hp(-5,r,r%2?mHr:fHrD);hp(-4,r,r%2?fHrD:mHr);}hp(-5,13,mRed);hp(-4,13,mRed);}
      if(st===0&&(hat===3||hat===4)){hp(1,-1,mHr);hp(2,-1,mHr);hp(2,-2,mHr);}
      if(st===8||st===9){hp(-5,6,mHr);hp(4,6,mHr);}
      if(sun){hr(-5,-2,5,fSun);hr(-4,-3,6,fSun);hr(1,4,5,fSun);hr(2,3,6,fSun);hp(-1,5,fSun);hp(0,5,fSun);hp(-4,5,fSunL);hp(2,5,fSunL);}
    }
    if(back&&st===8)for(let r=8;r<=11;r++){hr(r>10?-4:-5,r>10?3:4,r,mHr);if(r<11){hp(-3,r,fHrD);hp(1,r,fHrD);}}
    if(back&&st===9){for(let r=3;r<=8;r++)hr(-6,5,r,mHr);hp(-2,4,fHrL);hp(1,6,fHrD);}
    if(back&&sun){hp(-5,5,fSun);hp(4,5,fSun);}
    if(st===11){[-7,5].forEach(x=>{for(let r=5;r<=12;r++){hp(x,r,r%2?mHr:fHrD);hp(x+1,r,r%2?fHrD:mHr);}hp(x,13,mRed);hp(x+1,13,mRed);});hp(-6,4,mHr);hp(5,4,mHr);}
    if(st===10){for(let r=0;r<=(back?4:2);r++){const a=r===0?-3:r===1?-4:-5;hr(a,-a-1,r,fHrD);hr(-1,0,r,mHr);}if(!back){hp(-5,3,fHrD);hp(4,3,fHrD);}
      if(bare){hr(-1,0,-1,mHr);hr(-1,0,-2,mHr);hp(0,-3,mHr);hp(-1,-3,fHrL);}}
    if(st===7&&bare){hr(-1,0,-3,mHr);hr(-2,1,-2,mHr);hr(-2,1,-1,mHr);hp(-1,-3,fHrL);hp(-1,0,mRed);hp(0,0,mRed);}
    if(hat===0||hat===7||hat===6){hr(-4,3,-2,mStraw);hr(-5,4,-1,mStraw);hr(-5,4,0,mStraw);hr(-5,4,1,hat===0?mRed:mHat);hr(-8,7,2,mStraw);if(back)hr(-7,6,3,mStraw);else{hr(-7,-5,3,mStraw);hr(4,6,3,mStraw);}
      if(hat===0){hp(back?-4:3,-3,fTeal);hp(back?-5:4,-4,fTeal);}
      if(hat===6)for(let r=3;r<=9;r++)for(let x=-7;x<=6;x++)if((x+r)%2===0&&(back||x<-5||x>4||r>8))hp(x,r,fWhite);}
    if(hat===1||hat===17){hr(-3,2,-1,mHat);hr(-4,3,0,mHat);hr(-5,4,1,mHat);hr(-5,4,2,mHat);if(!back){hr(-5,4,3,mHat);for(let x=-5;x<=4;x++)tn(cx+x,ty+3,2);hp(-1,1,fWhite);hp(0,1,fWhite);}else{hp(-1,3,fGold);hp(0,3,fGold);}hp(-1,-2,mHat);hp(0,-2,mHat);}
    if(hat===2){hr(-4,3,0,mHat);hr(-5,4,1,mHat);hr(-5,4,2,mHat);[-3,0,3].forEach(x=>hp(x,1,fWhite));if(back){hp(-1,3,mHat);hp(0,3,mHat);hp(-2,4,mHat);hp(1,4,mHat);hp(-2,5,mHat);}else{hp(5,2,mHat);hp(6,3,mHat);hp(5,3,mHat);}}
    if(hat===5){hr(-3,2,-1,mHat);hr(-4,3,0,mHat);hr(-5,4,1,mHat);hr(-5,4,2,mCream);rect(cx-1,ty-3,2,2,fWhite);}
    if(hat===4){[[-5,2,0xf06090],[-3,1,0xffffff],[-1,1,0xf6d050],[1,1,0xf06090],[3,1,0xffffff],[4,2,0xf6d050]].forEach(q=>hp(q[0],q[1],M(FL(q[2]),1)));hp(-4,1,fTeal);hp(-2,1,fTeal);hp(0,1,fTeal);hp(2,1,fTeal);}
    // nya hattar (2026-12-15): cowboyhatt, toppluva, grodmössa, krona
    if(hat===8){hr(-3,-2,-3,mCowb);hr(1,2,-3,mCowb);for(let r=-2;r<=0;r++)hr(-4,3,r,mCowb);hr(-5,4,1,mHat);hr(-8,7,2,mCowb);hp(-8,1,mCowb);hp(7,1,mCowb);
      if(back)hr(-7,6,3,mCowb);else{hr(-7,-5,3,mCowb);hr(4,6,3,mCowb);}}
    if(hat===9){const mP=M(CREAM);hr(-2,1,-2,mHat);hr(-3,2,-1,mHat);hr(-4,3,0,mCream);hr(-5,4,1,mHat);hr(-5,4,2,mCream);hr(-1,0,-5,mP);hr(-2,1,-4,mP);hr(-2,1,-3,mP);}
    if(hat===10){hr(-3,2,-1,mFrog);hr(-4,3,0,mFrog);hr(-5,4,1,mFrog);hr(-5,4,2,mFrog);hp(-5,3,mFrog);hp(4,3,mFrog);
      hr(-4,-3,-3,mFrog);hr(-5,-2,-2,mFrog);hr(2,3,-3,mFrog);hr(1,4,-2,mFrog);
      if(!back){hp(-4,-2,fWhite);hp(-3,-2,fEye);hp(2,-2,fEye);hp(3,-2,fWhite);hp(-4,1,fPink);hp(3,1,fPink);hr(-2,1,1,M(FL(0x2e5a2a),1));}}
    if(hat===11){hr(-4,3,0,mCrown);hr(-4,3,1,mCrown);[-4,3].forEach(x=>{hp(x,-1,mCrown);hp(x,-2,fGoldL);});hr(-1,0,-1,mCrown);hr(-1,0,-2,mCrown);hp(-1,-3,fGoldL);hp(0,-3,fGoldL);
      if(!back){hp(-1,0,M(FL(0xe8584a),1));hp(0,0,M(FL(0xc23e3a),1));hp(-3,1,fBlue);hp(2,1,fBlue);}}
    if(flower){const fx=back?-5:4;hp(fx,0,fPink);hp(fx-1,1,fPink);hp(fx+1,1,fPink);hp(fx,2,fPink);hp(fx,1,fGold);hp(back?fx-1:fx+1,2,fLeaf);}
    ny(false,back);
  };
  // ---------- verktyg ----------
  const tool=()=>{const T=TL,d=T.d,gw=aR.b,G=pr(gw),A=pr(add(gw,mul(d,T.fwd*K))),Bk=pr(add(gw,mul(d,-T.back*K))),mM=M(tier?COPPER:IRON),mW=M(WOODR),t=T.t;
    let ux=A[0]-G[0],uy=A[1]-G[1],ul=Math.hypot(ux,uy);if(ul<0.6){ux=0;uy=1;ul=1;}ux/=ul;uy/=ul;
    const bd=T.bd||[d[2],0,-d[0]],Bp=pr(add(add(gw,mul(d,T.fwd*K)),mul(bd,4)));let vx=Bp[0]-A[0],vy=Bp[1]-A[1],vl=Math.hypot(vx,vy);if(vl<1.2){vx=-uy;vy=ux;if(vy<0){vx=-vx;vy=-vy;}vl=1;}vx/=vl;vy/=vl;
    const cell=(a,w,m)=>px(Math.round(A[0]+vx*a-ux*w),Math.round(A[1]+vy*a-uy*w),m),cg=(a,w,m)=>px(Math.round(G[0]+vx*a+ux*w),Math.round(G[1]+vy*a+uy*w),m);
    if(t==='hoe'){line(Bk[0],Bk[1],A[0],A[1],mW);for(let a=0;a<=3;a++){cell(a,0,mM);cell(a,1,mM);}}
    else if(t==='pickx'){line(Bk[0],Bk[1],A[0],A[1],mW);for(let a=-4;a<=4;a++){cell(a,Math.round(a*a/7),mM);if(Math.abs(a)<3)cell(a,Math.round(a*a/7)+1,mM);}}
    else if(t==='axe'){line(Bk[0],Bk[1],A[0],A[1],mW);for(let a=0;a<=3;a++)for(let w=(a>1?-1:0);w<=(a>1?2:1);w++)cell(a,w,mM);cell(-1,0,mM);cell(-1,1,mM);}
    else if(t==='scythe'){line(Bk[0],Bk[1],A[0],A[1],mW);for(let a=0;a<=7;a++){cell(a,Math.round(a*a/11),mM);if(a<5)cell(a,Math.round(a*a/11)+1,mM);}}
    else if(t==='shovel'){line(Bk[0],Bk[1],A[0],A[1],mW);const mD=T.dirt?M([0xb98562,0x8f5c40,0x5a3829]):mM;for(let w=1;w<=4;w++)for(let a=-1;a<=1;a++)if(w<4||a===0)cell(a,-w,w<3&&T.dirt?mD:mM);px(Bk[0]-1,Bk[1],mW);px(Bk[0]+1,Bk[1],mW);}
    else if(t==='sword'){const n=Math.round(T.fwd*K)+1;for(let w=2;w<=n;w++){cg(0,w,mM);if(w<n-1)cg(1,w,mM);}cg(0,n+1,fWhite);for(let a=-1;a<=2;a++)cg(a,1,fGold);cg(0,-1,mW);cg(0,0,mW);}
    else if(t==='rod'){const n=Math.max(5,Math.round(ul)),bn=(T.bend||0)*K;let tp=[G[0],G[1]];
      for(let i=-1;i<=n;i++){const q=i/n,x=Math.round(G[0]+ux*ul*q),y=Math.round(G[1]+uy*ul*q+(q>0?bn*q*q:0));px(x,y,mW);tp=[x,y];}
      if(T.line){const E=pr(mul(T.line,K)),sg=(T.sag||0)*K*4,m=Math.max(1,Math.round(Math.max(Math.abs(E[0]-tp[0]),Math.abs(E[1]-tp[1]))));
        for(let i=1;i<=m;i++){const q=i/m;px(Math.round(tp[0]+(E[0]-tp[0])*q),Math.round(tp[1]+(E[1]-tp[1])*q+sg*q*(1-q)),fWhite);}
        if(T.bob!==0){const x=Math.round(E[0]),y=Math.round(E[1]);if(T.rip){const mR=M(FL(0xbfe6ff),1);px(x-2,y+1,mR);px(x+2,y+1,mR);if(T.rip>1){px(x-3,y+1,mR);px(x+3,y+1,mR);}}px(x,y-1,mRed);px(x,y,fWhite);}}}
    else if(t==='can'){const sg=Math.abs(ux)>0.3?(ux>0?1:-1):0,cx0=Math.round(G[0]+ux*2.5),cy0=Math.round(G[1]+uy*1.5);rect(cx0-2,cy0-2,4,4,mM);px(cx0-(sg||1)*3,cy0-1,mM);px(cx0-(sg||1)*3,cy0,mM);
      let ex,ey;if(sg){const dn=T.pour?1:0;px(cx0+sg*2+(sg<0?-1:0),cy0-1+dn,mM);px(cx0+sg*3+(sg<0?-1:0),cy0-2+dn*2,mM);px(cx0+sg*4+(sg<0?-1:0),cy0-2+dn*3,mM);ex=cx0+sg*4+(sg<0?-1:0);ey=cy0-1+dn*3;}
      else{const dd=v===0?1:-1;px(cx0,cy0+(dd>0?2:-3),mM);px(cx0+1,cy0+(dd>0?3:-3),mM);ex=cx0+1;ey=cy0+(dd>0?4:-2);}
      if(T.pour){const mV=M(FL(0x7cc4f0),1),mV2=M(FL(0xdff4ff),1),gy=Math.round(OY+(v===3?0:0.4*(gw[0]+4)*(v===0?1:-1)));for(let y=ey+1,k=0;y<=gy;y++,k++){if((k+T.pour)%3!==2)px(ex,y,(k+T.pour)%3?mV:mV2);if((k+T.pour)%4===1)px(ex+((k&2)?1:-1),y,mV);}px(ex-2,gy,mV2);px(ex+2,gy,mV);px(ex-1,gy+1,mV);}}
  };
  const fxs=()=>{const F=P.fx;if(!F)return;const mC=M(FL(0x8f5c40),1),mC2=M(FL(0x5a3829),1),mS=M(FL(0xfff3ac),1),mW2=M(FL(0xe3ad6b),1);
    if(F.k==='clod')F.pts.forEach((q,i)=>{const s=pr(mul(q,K));px(s[0],s[1],i%2?mC:mC2);});
    if(F.k==='spark')F.pts.forEach((q,i)=>{const s=pr(mul(q,K));px(s[0],s[1],i%2?mS:fWhite);});
    if(F.k==='chip')F.pts.forEach(q=>{const s=pr(mul(q,K));px(s[0],s[1],mW2);});
    if(F.k==='seed'){const mF=M(FL(0xe8cf8a),1),mF2=M(FL(0xa8803e),1);F.pts.forEach((q,i)=>{const s=pr(mul(q,K));px(s[0],s[1],i%2?mF:mF2);});}
    if(F.k==='arc'){const c=mul(F.c,K),r=F.r*K;for(let a=F.a0;a<=F.a1;a+=0.16){const s=pr([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r,c[2]]);px(s[0],s[1],fWhite);}}};
  const up=h=>h&&h[2]>2;
  put(v===1?1.5:v===3?-4:-3,rygg);put(v===3?0.9:2.5,papegoja);
  if(v===3){put(-3,()=>leg(false,true));put(-2,()=>arm(aL,false,true));put(-1,()=>leg(true,false));put(0,torso);put(1,head);const hi=up(P.hR)&&(P.hR[0]<6);put(hi?0.6:7,()=>arm(aR,true,false));if(TL)put(hi?0.5:6.5,tool);}
  else{const s=v===0?1:-1,zR=(up(P.hR)?2.5:0.5)+s*(P.hR?P.hR[0]:0)*0.3,zL=(up(hLt)?2.5:0.5)+s*hLt[0]*0.3;
    put(-2+s*fR[0]*0.05,()=>leg(true,false));put(-2+s*fL[0]*0.05,()=>leg(false,false));put(0,torso);put(2,head);
    put(zL,()=>arm(aL,false,v===0));put(zR,()=>arm(aR,true,v===1));if(TL)put(zR-(v===0?0.1:0.15),tool);}
  parts.sort((a,b)=>a.z-b.z||a.i-b.i).forEach(q=>q.f());fxs();
  // ---------- spegla / lägg ner, ljussätt, kontur ----------
  let w=BW,h=BH,m2=mat,t2=tint;
  if(slp){const nm=new Int16Array(BW*BH),nt=new Int8Array(BW*BH);w=BH;h=BW;for(let y=0;y<BH;y++)for(let x=0;x<BW;x++){const i=y*BW+x,j=(BW-1-x)*BH+y;nm[j]=mat[i];nt[j]=tint[i];}m2=nm;t2=nt;}
  if(slp?(dir===1||dir===3):dir===2){const nm=new Int16Array(w*h),nt=new Int8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){nm[y*w+(w-1-x)]=m2[y*w+x];nt[y*w+(w-1-x)]=t2[y*w+x];}m2=nm;t2=nt;}
  const col=new Int32Array(w*h).fill(-1),g2=(x,y)=>x<0||y<0||x>=w||y>=h?0:m2[y*w+x];let x0=w,x1=0,y0=h,y1=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const m=m2[y*w+x];if(!m)continue;const R=MATS[m];let c=R.r[1];
    if(!R.flat){const lf=g2(x-1,y)!==m,rt=g2(x+1,y)!==m,upn=g2(x,y-1)!==m,dn=g2(x,y+1)!==m;
      if((rt&&!lf)||(dn&&!upn&&!lf))c=R.r[2];else if((lf&&!rt)||(upn&&!dn&&!rt))c=R.r[0];}
    const t=t2[y*w+x];if(t===1)c=mulc(c,0.82);else if(t===2)c=mulc(c,0.78);
    col[y*w+x]=c;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x1<x0){x0=y0=0;x1=y1=1;}x0--;y0--;x1++;y1++;
  const cw=x1-x0+1,ch=y1-y0+1,c=document.createElement('canvas');c.width=cw*SKALA;c.height=ch*SKALA;const g=c.getContext('2d'),im=g.createImageData(cw*SKALA,ch*SKALA),D=im.data;
  const cg=(x,y)=>x<0||y<0||x>=w||y>=h?-1:col[y*w+x];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let cc=cg(x,y);
    if(cc<0){let n=cg(x+1,y),lit=1;if(n<0)n=cg(x,y+1);if(n<0){lit=0;n=cg(x-1,y);if(n<0)n=cg(x,y-1);}if(n<0)continue;cc=mixc(mulc(n,lit?0.5:0.38),0x2a1c1e,0.35);}
    for(let j=0;j<SKALA;j++)for(let i=0;i<SKALA;i++){const o=(((y-y0)*SKALA+j)*cw*SKALA+(x-x0)*SKALA+i)*4;D[o]=(cc>>16)&255;D[o+1]=(cc>>8)&255;D[o+2]=cc&255;D[o+3]=255;}}
  g.putImageData(im,0,0);
  if(slp)return {c:c,ox:cw*SKALA/2,oy:ch*SKALA-SKALA};
  return {c:c,ox:((dir===2?BW-OX:OX)-x0)*SKALA,oy:(OY+1-y0+(P.up|0))*SKALA};
}
/* ---------- animationer: en pose per bildruta (måtten är i den gamla figurens skala och räknas om med K) ---------- */
const sw0=10,U=(o,p)=>Object.assign({},o,p);
function TT(t,d,back,fwd,o){const l=Math.hypot(d[0],d[1],d[2])||1;return Object.assign({t:t,d:[d[0]/l,d[1]/l,d[2]/l],back:back,fwd:fwd},o||{});}
const frona=pts=>({k:'seed',pts:pts}),clods=pts=>({k:'clod',pts:pts}),arc=(c,r,a0,a1)=>({k:'arc',c:c,r:r,a0:a0,a1:a1});
function walkPose(i,n,carry){const ph=i/n*Math.PI*2,s=Math.sin(ph),c=Math.cos(ph),P={cr:Math.round(Math.abs(s)*1.4),fR:[5*s,Math.max(0,c)*3],fL:[-5*s,Math.max(0,-c)*3],fl:ph};
  if(carry){P.hR=[1,6,12+(i%2?0:1)];P.hL=[1,-6,12+(i%2?1:0)];}else{P.hR=[-4.5*s,sw0,-15+Math.abs(s)*1.5];P.hL=[4.5*s,-sw0,-15+Math.abs(s)*1.5];}return P;}
const H2=(d,o)=>TT('hoe',d,7,20,U({two:-6},o)),PX=(d,o)=>TT('pickx',d,7,19,U({two:-6},o)),AX=(d,o)=>TT('axe',d,7,18,U({two:-6},o));
const SC=(d,o)=>TT('scythe',d,12,13,U({two:-9,bd:[d[1],-d[0],0]},o)),SV=(d,o)=>TT('shovel',d,12,11,U({two:-10},o)),CN=(d,o)=>TT('can',d,0,10,o);
const SW=(d,o)=>TT('sword',d,3,19,U({bd:[d[1],-d[0],0.2]},o)),RD=(d,o)=>TT('rod',d,3,27,o);
const ANIMS={
  idle:{frames:8,fps:4,pose:i=>({br:(i>0&&i<4)?1:0,blink:i===6})},
  walk:{frames:8,fps:11,pose:i=>walkPose(i,8)},
  hoe:{frames:6,fps:11,pose:i=>[
    {cr:1,hR:[7,3,-7],tool:H2([0.55,0,0.83])},{ln:-1,br:1,hR:[5,3,3],tool:H2([-0.15,0,0.99])},{ln:-2,br:1,hR:[3,3,8],tool:H2([-0.55,0,0.83]),fR:[-1,0],fL:[2,0]},
    {cr:4,ln:5,hR:[9,3,-10],hd:[1,-1],tool:H2([0.72,0,-0.69]),fL:[3,0],fR:[-2,0],fx:clods([[20,2,6],[24,-3,9],[27,3,4],[17,-2,8],[23,1,12]])},
    {cr:3,ln:4,hR:[9,3,-8],hd:[1,0],tool:H2([0.78,0,-0.62]),fL:[3,0],fR:[-2,0],fx:clods([[19,3,2],[26,-4,3],[30,2,1]])},{cr:1,ln:1,hR:[7,3,-7],tool:H2([0.6,0,0.5])}][i]},
  pickx:{frames:6,fps:10,pose:i=>[
    {cr:1,hR:[6,3,-6],tool:PX([0.5,0,0.87])},{ln:-1,br:1,hR:[3,3,5],tool:PX([-0.3,0,0.95])},{ln:-3,br:1,hR:[1,3,9],tool:PX([-0.7,0,0.7]),fL:[2,0],fR:[-1,0]},
    {cr:2,ln:4,hR:[10,3,-3],hd:[1,0],tool:PX([0.95,0,-0.3]),fL:[4,0],fR:[-2,0],fx:{k:'spark',pts:[[30,2,12],[33,-2,8],[29,0,16],[34,3,12]]}},
    {cr:1,ln:2,hR:[8,3,-1],tool:PX([0.85,0,0.5]),fL:[4,0],fR:[-2,0]},{cr:1,hR:[6,3,-6],tool:PX([0.5,0,0.87])}][i]},
  axe:{frames:6,fps:11,pose:i=>[
    {cr:1,hR:[4,6,-4],tool:AX([0.3,0.4,0.87])},{br:1,ln:-1,hR:[0,8,4],tool:AX([-0.4,0.5,0.77])},{br:1,ln:-2,hR:[-2,8,7],tool:AX([-0.7,0.4,0.6]),fL:[3,0],fR:[-1,0]},
    {cr:2,ln:4,hR:[9,2,-5],hd:[1,0],tool:AX([0.85,-0.3,-0.42]),fL:[4,0],fR:[-2,0],fx:{k:'chip',pts:[[26,0,8],[29,-3,12],[24,3,13]]}},
    {cr:2,ln:3,hR:[9,2,-4],tool:AX([0.88,-0.3,-0.36]),fL:[4,0],fR:[-2,0]},{cr:1,hR:[6,4,-5],tool:AX([0.5,0.2,0.6])}][i]},
  sickle:{frames:6,fps:11,pose:i=>[
    {cr:2,ln:3,hR:[4,7,-9],tool:SC([0.5,0.85,-0.15])},{cr:2,ln:2,hR:[2,9,-8],tool:SC([0.05,0.99,-0.1]),hd:[0,0]},{cr:2,ln:3,hR:[6,6,-9],tool:SC([0.75,0.6,-0.2]),fL:[3,0]},
    {cr:3,ln:4,hR:[8,1,-10],tool:SC([0.95,-0.2,-0.2]),fL:[4,0],fR:[-2,0],fx:arc([8,0,9],24,-0.2,0.9,'h')},{cr:3,ln:4,hR:[6,-4,-10],tool:SC([0.6,-0.78,-0.15]),fL:[4,0],fR:[-2,0],fx:arc([8,0,9],24,-0.9,0.2,'h','#dff4ff')},
    {cr:2,ln:3,hR:[5,-3,-8],tool:SC([0.7,-0.7,0])}][i]},
  shovel:{frames:6,fps:11,pose:i=>[
    {hR:[6,3,-8],tool:SV([0.15,0,-0.99])},{br:1,hR:[6,3,-3],tool:SV([0.2,0,-0.98]),fR:[3,4]},{cr:3,ln:3,hR:[7,3,-10],tool:SV([0.25,0,-0.97]),fR:[6,3]},
    {cr:4,ln:4,hR:[7,3,-12],hd:[1,-1],tool:SV([0.3,0,-0.95]),fR:[6,1],fx:clods([[13,4,2],[17,-3,3]])},{cr:2,ln:0,hR:[5,3,-10],tool:SV([0.75,0,-0.66],{dirt:1})},
    {ln:-1,hR:[5,3,-6],tool:SV([0.96,0,-0.25],{dirt:2}),fx:clods([[22,2,14],[25,-2,17],[27,1,12]])}][i]},
  water:{frames:7,fps:10,pose:i=>[
    {hR:[6,4,-10],tool:CN([1,0,0.1],{two:3})},{hR:[8,4,-6],tool:CN([1,0,0],{two:3})},{ln:1,hR:[9,4,-5],tool:CN([0.9,0,-0.4],{two:3})},
    {ln:2,cr:1,hR:[9,4,-5],tool:CN([0.8,0,-0.6],{two:3,pour:1})},{ln:2,cr:1,hR:[9,4,-4],tool:CN([0.78,0,-0.63],{two:3,pour:2})},{ln:2,cr:1,hR:[9,4,-5],tool:CN([0.8,0,-0.6],{two:3,pour:3})},
    {hR:[7,4,-8],tool:CN([1,0,0.1],{two:3})}][i]},
  sword:{frames:5,fps:11,pose:i=>[
    {ln:-1,hR:[-3,10,1],tool:SW([-0.5,0.6,0.62]),hL:[3,-8,-9]},{hR:[2,11,3],tool:SW([0.2,0.9,0.4]),hL:[4,-8,-8],fL:[2,0]},
    {cr:1,ln:4,hR:[10,3,-2],tool:SW([0.95,0.2,-0.1]),hL:[-2,-9,-10],fL:[5,0],fR:[-3,0],fx:arc([5,0,31],24,0.1,1.35,'h')},
    {cr:1,ln:4,hR:[9,-5,-5],tool:SW([0.6,-0.75,-0.3]),hL:[-3,-9,-10],fL:[5,0],fR:[-3,0],fx:arc([5,0,29],24,-0.9,0.5,'h','#dff4ff')},
    {ln:2,hR:[6,-2,-8],tool:SW([0.7,-0.3,-0.6]),hL:[-1,-9,-12],fL:[3,0]}][i]},
  pick:{frames:6,fps:11,pose:i=>[
    {cr:1,ln:1},{cr:4,ln:5,hR:[7,5,-13],hL:[7,-5,-13],hd:[1,-1]},{cr:8,ln:8,hR:[8,4,-14],hL:[8,-4,-14],hd:[2,-2],fL:[3,0]},
    {cr:9,ln:8,hR:[7,3,-14],hL:[7,-3,-14],hd:[2,-2],fL:[3,0],blink:true},{cr:4,ln:3,hR:[6,3,-7],hL:[6,-3,-7],hd:[0,0]},{cr:0,br:1,hR:[5,3,-2],hL:[4,-6,-10],open:true}][i]},
  fcast:{frames:6,fps:11,pose:i=>[
    {hR:[5,4,-6],tool:RD([0.6,0,0.8])},{ln:-1,hR:[1,5,2],tool:RD([-0.3,0,0.95],{line:[-12,5,40],bob:0})},{ln:-2,br:1,hR:[-2,5,5],tool:RD([-0.75,0,0.66],{line:[-30,5,36],bob:0,sag:1})},
    {ln:3,cr:1,hR:[8,4,1],tool:RD([0.8,0,0.6],{line:[44,4,44],bob:1,sag:-2,bend:2}),fL:[4,0]},{ln:2,hR:[8,4,-3],tool:RD([0.87,0,0.5],{line:[52,4,16],sag:-1}),fL:[4,0]},
    {hR:[7,4,-5],tool:RD([0.8,0,0.6],{line:[50,4,0],sag:1.5,rip:2})}][i]},
  fwait:{frames:4,fps:3,pose:i=>({br:i===1?1:0,hR:[7,4,-6],hL:[5,0,-9],tool:RD([0.8,0,0.6],{line:[50,4,i%2?0:-1],sag:1.5,rip:i%2?1:0}),blink:i===3})},
  fbite:{frames:4,fps:10,pose:i=>({ln:i%2?-1:1,cr:1,hR:[7,4,-5+(i%2)],hL:[5,0,-8],hd:[0,0],open:true,tool:RD([0.8,0,0.6],{line:[50+(i%2?1:-1),4,-3-(i%2)],sag:-0.5,bend:4+(i%2)*2,rip:2})})},
  freel:{frames:4,fps:10,pose:i=>({ln:-2,hR:[5,4,-3],hL:[6+Math.round(Math.cos(i*1.57)*2),1,-6+Math.round(Math.sin(i*1.57)*2)],tool:RD([0.45,0,0.89],{line:[30-i*2,4,1+(i%2)],sag:-0.3,bend:3,rip:i%2?2:1})})},
  fcatch:{frames:6,fps:10,pose:i=>[
    {ln:-2,hR:[4,4,0],hL:[5,0,-6],tool:RD([0.3,0,0.95],{line:[22,4,6],bend:4,bob:1})},{ln:-3,hR:[3,4,3],hL:[5,-1,-5],tool:RD([0,0,1],{line:[14,3,22],bend:3})},
    {ln:-3,br:1,hR:[2,4,6],hL:[5,-2,-2],tool:RD([-0.2,0,0.98],{line:[9,1,30],bend:1})},{ln:-1,br:1,hR:[1,6,5],hL:[5,-3,3],tool:RD([-0.1,0.15,0.98],{line:[7,-3,38],bob:1}),open:true},
    {br:1,hR:[0,9,-2],hL:[3,-4,11],tool:RD([0,0.2,0.98]),open:true},{hR:[0,9,-3],hL:[3,-4,12],tool:RD([0,0.2,0.98]),open:true}][i]},
  cidle:{frames:4,fps:4,pose:i=>({br:i===1||i===2?1:0,hR:[1,6,12],hL:[1,-6,12],blink:i===3})},
  cwalk:{frames:8,fps:11,pose:i=>walkPose(i,8,true)},
  sleep:{frames:2,fps:1,pose:i=>({sleep:1,br:i,hR:[2,sw0-1,-14],hL:[2,-sw0+1,-14]})},
  // så (rapporten a3): handen till fröpåsen vid höften, böjer sig fram och strör frön som faller ner i fåran
  sa:{frames:6,fps:11,pose:i=>[
    {br:1,hR:[2,7,-3],hL:[2,-5,-8]},{cr:1,ln:1,hR:[1,8,-6],hL:[3,-5,-8],hd:[0,-1]},
    {cr:3,ln:4,hR:[8,4,-6],hd:[1,-1],fL:[3,0],fR:[-2,0]},
    {cr:4,ln:5,hR:[11,2,-9],hd:[1,-1],fL:[3,0],fR:[-2,0],open:true,fx:frona([[22,2,12],[24,-1,10],[21,-3,13]])},
    {cr:4,ln:5,hR:[11,-1,-10],hd:[1,-1],fL:[3,0],fR:[-2,0],fx:frona([[22,3,5],[25,0,3],[20,-2,6],[23,-4,8]])},
    {cr:1,ln:1,hR:[6,4,-7],fx:frona([[22,2,1],[24,-2,0]])}][i]},
  pet:{frames:4,fps:6,pose:i=>({cr:6,ln:4,hR:[9+[0,2,3,1][i],3,-9-[0,1,0,-1][i]],hL:[4,-6,-10],hd:[1,-1],fL:[3,0],open:i===1||i===2})},
  wave:{frames:4,fps:7,pose:i=>({br:i%2,hR:[1,[8,11,13,11][i],[9,10,9,10][i]],open:i===1||i===2})},
  // lek och glädje (2026-12-15). up = hela figuren lyfts så många bildpunkter (hopp)
  dans:{frames:8,fps:8,pose:i=>{const a=i%2,s=i%4<2?1:-1;return {cr:a?2:0,br:a,hR:[1,10+s,a?13:8],hL:[1,-10+s,a?8:13],fR:[s>0?2:0,s>0&&a?2:0],fL:[s<0?2:0,s<0&&a?2:0],open:i%4===1,fl:i*0.8};}},
  fniss:{frames:6,fps:8,pose:i=>({br:i%2,cr:i%2,hR:[6,2,4+(i%2)],hL:[1,-10,-14],hd:[0,i%2?-1:0],blink:i>=1&&i<=4})},
  stracka:{frames:8,fps:5,pose:i=>({br:i>=2&&i<=5?1:0,hR:[[0,10,-15],[2,11,0],[1,8,12],[0,5,20],[0,5,20],[0,6,18],[1,9,5],[0,10,-15]][i],
    hL:[[0,-10,-15],[2,-11,0],[1,-8,12],[0,-5,20],[0,-5,20],[0,-6,18],[1,-9,5],[0,-10,-15]][i],hd:[0,i>=3&&i<=5?1:0],open:i===3||i===4,blink:i>=3&&i<=5})},
  klappa:{frames:6,fps:7,pose:i=>({cr:8,ln:6,hR:[[9,3,-11],[11,3,-11],[13,3,-12],[14,3,-12],[12,3,-11],[10,3,-11]][i],hL:[5,-7,-12],hd:[1,-1],fL:[3,0],open:i===2||i===3,blink:i===3})},
  jubel:{frames:6,fps:10,pose:i=>[
    {cr:4,ln:1,hR:[2,9,-12],hL:[2,-9,-12]},{up:3,br:1,hR:[1,9,12],hL:[1,-9,12],open:true,fR:[0,1],fL:[0,1]},{up:5,br:1,hR:[1,11,14],hL:[1,-11,14],open:true,blink:true,fR:[-1,2],fL:[1,2]},
    {up:4,br:1,hR:[1,10,13],hL:[1,-10,13],open:true,fR:[0,1],fL:[0,1]},{up:1,hR:[1,9,9],hL:[1,-9,9],open:true},{cr:3,hR:[2,10,4],hL:[2,-10,4],open:true}][i]}
};

const ANIM={};Object.keys(ANIMS).forEach(k=>ANIM[k]={frames:ANIMS[k].frames,fps:ANIMS[k].fps});
/* ---------- public API ---------- */
const RADER=['body','skin','hair','hcol','hat','hatc','top','tcol','bot','bcol','acc'];
const OPT_EN={hatc:['Blue','Green','Yellow','Purple','Red','Black','Brown','Beige','Navy'],body:['Boy','Girl'],skin:['Light','Pale','Tanned','Brown','Dark'],hair:['Short fringe','Curly','Pigtails','Braid','Ponytail','Buzz cut','Afro','Bun','Long and loose','Bob','Mohawk','Two braids','Punk spikes','Rainbow hair','Beehive','Space buns','Electric','Giant ponytail','Side parting','Long curls','Fringe and long','Side braid'],hcol:['Ginger','Blonde','Brown','Black','Pink','Silver','Blue','Green','Purple','Turquoise','Gold','White'],hat:['Straw hat','Cap','Bandana','None','Flower crown','Wool beanie','Beekeeper hat','Sun hat','Cowboy hat','Bobble hat','Frog hat','Crown','Pirate hat','Astronaut helmet','Wizard hat','Viking helmet','Dino hood','Propeller cap','Chef hat','Party hat','Bucket hat','Beret','Backwards cap','Headband','Trapper hat','Star beanie'],top:['Shirt','Flannel','T-shirt','Tank top','Knitted jumper','Hoodie','Raincoat','Gold waistcoat','Space suit','Tuxedo','Hawaiian shirt','Knight armour','Disco jacket','Ninja suit','Striped jumper','Denim jacket','Puffer jacket','Cardigan','Polo shirt','Sweatshirt','Down vest','Work jacket'],tcol:['White','Red','Green','Yellow','Blue','Purple','Orange','Pink','Black','Turquoise','Gold','Neon pink','Beige','Grey','Navy','Burgundy','Olive'],bot:['Overalls','Jeans','Skirt','Shorts','Work trousers','Long skirt','Tutu','Kilt','Disco flares','Puffy pirate trousers','Sweatpants','Corduroys','Cargo trousers','Denim shorts','Pleated skirt'],bcol:['Blue','Grey','Brown','Green','Pink','Black','Red','Turquoise','Gold','Beige','Navy','Olive','Light denim'],acc:['Scarf','Apron','Glasses','None','Backpack','Sunglasses','Flower in hair','Gold medal','Superhero cape','Angel wings','Parrot on shoulder','Star glasses','Moustache','Butterfly wings','Guitar on back','Eye patch','Shoulder bag','Necklace','Tie','Headphones','Mittens','Earrings']};
const OPTN_EN={hatc:'Hat colour',body:'Body',skin:'Skin',hair:'Hairstyle',hcol:'Hair colour',hat:'Hat',top:'Top',tcol:'Top colour',bot:'Bottom',bcol:'Bottom colour',acc:'Extra'};
const OKS=new WeakSet(),OLD=new WeakMap();
function norm(def){if(def&&OKS.has(def))return def;if(def&&typeof def==='object'){const c=OLD.get(def);if(c)return c;}
  const o={},d=def&&typeof def==='object'?def:{};
  if(d.gender!==undefined||d.hairCol!==undefined||d.cloth!==undefined){
    o.body=d.gender==='Female'?1:0;o.skin=[0,2,3,4][Math.max(0,Math.min(3,(d.skin|0)-1))];
    o.hair=({Standard:0,Josh:1,Lyria:4,Fawn:3,Sebastian:5,Silvermist:2,Iridessa:6})[d.hair]||0;o.hcol=({Brown:2,Black:3,Blonde:1,Ginger:0})[d.hairCol]||0;
    const ci=({Blue:4,Red:1,Green:2,Purple:5,Pink:1})[d.cloth];o.tcol=ci===undefined?0:ci;o.top=0;o.hat=o.body?3:0;o.hatc=0;o.bot=d.cloth==='Pink'?2:0;o.bcol=d.cloth==='Pink'?4:0;o.acc=o.body?3:0;}
  else RADER.forEach(k=>{const n=OPT[k].length,x=d[k];o[k]=Number.isInteger(x)&&x>=0&&x<n?x:0;});
  if(typeof d.n==='string')o.n=d.n;OKS.add(o);if(def&&typeof def==='object')OLD.set(def,o);return o;}

const CACHE=new Map();
function frame(look,anim,dir,fi,tier){const key=RADER.map(k=>look[k]).join(',');let m=CACHE.get(key);if(!m){if(CACHE.size>80)CACHE.clear();m=new Map();CACHE.set(key,m);}
  const k2=anim+'|'+dir+'|'+fi+'|'+tier;let f=m.get(k2);if(!f){f=build(look,anim,dir,fi,tier);m.set(k2,f);}return f;}
function rita(g,look,anim,dir,fi,x,y,tier){const A=ANIMS[anim]?anim:'idle',n=ANIMS[A].frames;fi=((fi|0)%n+n)%n;dir=dir&3;
  const f=frame(norm(look),A,dir,fi,tier?1:0);g.drawImage(f.c,Math.round(x)-f.ox,Math.round(y)-f.oy);}
function portratt(g,look,x,y,skala){const f=frame(norm(look),'idle',0,0,0),s=Math.max(1,Math.round(skala||1)),sx=f.ox-16,sy=f.oy-54,si=g.imageSmoothingEnabled;g.imageSmoothingEnabled=false;
  g.drawImage(f.c,sx,sy,32,34,Math.round(x),Math.round(y),32*s,34*s);g.imageSmoothingEnabled=si;}
window.FIGUR={OPT:OPT,OPTN:OPTN,OPT_EN:OPT_EN,OPTN_EN:OPTN_EN,RADER:RADER,PRESETS:PRESETS.map(norm),ANIM:ANIM,HOJD:25,norm:norm,rita:rita,ruta:(look,anim,dir,fi)=>{const A=ANIMS[anim]?anim:'idle',n=ANIMS[A].frames;return frame(norm(look),A,dir&3,((fi|0)%n+n)%n,0);},portratt:portratt,rensa:()=>CACHE.clear()};
})();
