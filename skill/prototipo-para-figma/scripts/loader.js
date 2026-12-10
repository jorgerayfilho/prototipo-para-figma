const __inf=(u8,outLen)=>{let p=2,bb=0,bc=0,o=0;const out=new Uint8Array(outLen);
const bits=n=>{while(bc<n){bb|=u8[p++]<<bc;bc+=8}const v=bb&((1<<n)-1);bb>>>=n;bc-=n;return v};
const build=lens=>{const cnt=new Uint16Array(16),offs=new Uint16Array(16),sym=new Uint16Array(lens.length);for(let i=0;i<lens.length;i++)cnt[lens[i]]++;cnt[0]=0;for(let i=1;i<16;i++)offs[i]=offs[i-1]+cnt[i-1];for(let i=0;i<lens.length;i++)if(lens[i])sym[offs[lens[i]]++]=i;return{cnt,sym}};
const dec=h=>{let code=0,first=0,idx=0;for(let len=1;len<16;len++){code|=bits(1);const c=h.cnt[len];if(code-c<first)return h.sym[idx+(code-first)];idx+=c;first+=c;first<<=1;code<<=1}throw new Error('inflate code')};
const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
let fl=null,fd=null;
for(;;){const fin=bits(1),t=bits(2);
 if(t===0){bb=0;bc=0;const len=u8[p]|u8[p+1]<<8;p+=4;out.set(u8.subarray(p,p+len),o);o+=len;p+=len}
 else{let hl,hd;
  if(t===1){if(!fl){const l=new Uint8Array(288);l.fill(8,0,144);l.fill(9,144,256);l.fill(7,256,280);l.fill(8,280,288);fl=build(l);fd=build(new Uint8Array(30).fill(5))}hl=fl;hd=fd}
  else{const nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,ord=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],cl=new Uint8Array(19);for(let i=0;i<nc;i++)cl[ord[i]]=bits(3);const hc=build(cl),ls=new Uint8Array(nl+nd);let i=0;while(i<nl+nd){const s=dec(hc);if(s<16)ls[i++]=s;else{let rep,v=0;if(s===16){v=ls[i-1];rep=3+bits(2)}else if(s===17)rep=3+bits(3);else rep=11+bits(7);while(rep--)ls[i++]=v}}hl=build(ls.subarray(0,nl));hd=build(ls.subarray(nl))}
  for(;;){const s=dec(hl);if(s<256)out[o++]=s;else if(s===256)break;else{const k=s-257,len=LB[k]+bits(LE[k]),ds=dec(hd),dist=DB[ds]+bits(DE[ds]);for(let j=0;j<len;j++){out[o]=out[o-dist];o++}}}}
 if(fin)break}
return out};
const __load=async hash=>{const b=await figma.getImageByHash(hash).getBytesAsync();const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);let p=8,W=0,H=0,ct=-1;const parts=[];let tot=0;
while(p<b.length){const len=dv.getUint32(p),ty=String.fromCharCode(b[p+4],b[p+5],b[p+6],b[p+7]);if(ty==='IHDR'){W=dv.getUint32(p+8);H=dv.getUint32(p+12);ct=b[p+17]*10+b[p+16]}else if(ty==='IDAT'){parts.push(b.subarray(p+8,p+8+len));tot+=len}p+=12+len}
if(ct!==8)throw new Error('png fmt '+ct+' '+W+'x'+H+' bytes='+b.length);
const z=new Uint8Array(tot);let q=0;for(const a of parts){z.set(a,q);q+=a.length}
const raw=__inf(z,(W+1)*H);const d=new Uint8Array(W*H);for(let y=0;y<H;y++){if(raw[y*(W+1)]!==0)throw new Error('png filter');d.set(raw.subarray(y*(W+1)+1,(y+1)*(W+1)),y*W)}
const n=(d[0]<<24|d[1]<<16|d[2]<<8|d[3])>>>0;let s='';for(let i=4;i<4+n;i+=8192)s+=String.fromCharCode.apply(null,d.subarray(i,Math.min(4+n,i+8192)));return JSON.parse(s)};
