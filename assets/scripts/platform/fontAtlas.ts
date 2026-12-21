// 仅解析项目两套内置字库的简单轮廓。生成器使用 BMP format 4、长 loca、逐字 hmtx。
interface Pen {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(x: number, y: number, x2: number, y2: number): void;
  closePath(): void;
  beginPath(): void;
  fill(): void;
}
interface Glyph {
  rect: { x: number; y: number; width: number; height: number };
  xOffset: number; yOffset: number; xAdvance: number;
}
function trace(data: DataView, pos: number, pen: Pen, x: number, y: number, scale: number) {
  const contours = data.getInt16(pos);
  if (contours <= 0) throw Error('Unsupported glyph');
  pos += 10;
  const ends = Array.from({length: contours}, (_,i) => data.getUint16(pos + 2*i));
  pos += contours*2;
  pos += 2 + data.getUint16(pos);
  const flags: number[] = [];
  while (flags.length <= ends[contours-1]) {
    const flag = data.getUint8(pos++);
    let repeat = flag & 8 ? data.getUint8(pos++) : 0;
    do { flags.push(flag); } while (repeat--);
  }
  function axis(short: number, same: number, origin: number, factor: number) {
    let value = 0;
    return flags.map(flag => {
      if (flag & short) value += data.getUint8(pos++) * (flag & same ? 1 : -1);
      else if (!(flag & same)) { value += data.getInt16(pos); pos += 2; }
      return origin + value*factor;
    });
  }
  const xs = axis(2,16,x,scale), ys = axis(4,32,y,-scale);
  pen.beginPath();
  let first = 0;
  for (const last of ends) {
    // 相邻两个离曲线控制点的中点是隐含的曲线上点，包括首尾交界。
    if (flags[first]&1) pen.moveTo(xs[first],ys[first]);
    else if (flags[last]&1) pen.moveTo(xs[last],ys[last]);
    else pen.moveTo((xs[first]+xs[last])/2,(ys[first]+ys[last])/2);
    for (let i=first; i<=last; i++) {
      const j = i===last ? first : i+1;
      if (flags[i]&1) {
        if (i!==first && (flags[i-1]&1)) pen.lineTo(xs[i],ys[i]);
      } else if (flags[j]&1) pen.quadraticCurveTo(xs[i],ys[i],xs[j],ys[j]);
      else pen.quadraticCurveTo(xs[i],ys[i],(xs[i]+xs[j])/2,(ys[i]+ys[j])/2);
    }
    pen.closePath();
    first = last+1;
  }
  pen.fill();
}

export function planAtlas(bytes: ArrayBuffer, numeric: boolean) {
  const data = new DataView(bytes);
  const u = (p:number) => data.getUint16(p), long = (p:number) => data.getUint32(p);
  const t: Record<string,number> = {};
  for (let p=12; p<12+16*u(4); p+=16) {
    t[String.fromCharCode(...new Uint8Array(bytes,p,4))] = long(p+8);
  }
  const c = t.cmap+long(t.cmap+8), n = u(c+6)/2, count = u(t.maxp+4);
  if (u(c)!==4 || u(t.head+50)!==1 || u(t.hhea+34)!==count) throw Error('Unsupported font');
  const fontSize = numeric ? 128 : 56, scale = fontSize/u(t.head+18);
  const width = numeric ? 512 : 2048;
  const fontDefDictionary: Record<number,Glyph> = {};
  const paths: {pos:number; x:number; y:number}[] = [];
  let x=1, y=1, row=0;
  for (let i=0; i<n; i++) {
    if (u(c+16+6*n+2*i)) throw Error('Unsupported cmap');
    const end=u(c+14+2*i), delta=u(c+16+4*n+2*i);
    for (let cp=u(c+16+2*n+2*i); cp<=end && cp<65535; cp++) {
      const id=(cp+delta)&65535;
      if (!id || id>=count) continue;
      const offset=long(t.loca+4*id), pos=t.glyf+offset;
      const ink=offset!==long(t.loca+4*id+4);
      const left=ink ? Math.floor(data.getInt16(pos+2)*scale)-1 : 0;
      const top=ink ? Math.ceil(data.getInt16(pos+8)*scale)+1 : 0;
      const w=ink ? Math.ceil(data.getInt16(pos+6)*scale)-left+1 : 1;
      const h=ink ? top-Math.floor(data.getInt16(pos+4)*scale)+1 : 1;
      if (x+w>=width) { x=1; y+=row+2; row=0; }
      if (ink) paths.push({pos,x:x-left,y:y+top});
      fontDefDictionary[cp]={rect:{x,y,width:w,height:h}, xOffset:left,
        yOffset:Math.round(fontSize*0.88)-top, xAdvance:u(t.hmtx+4*id)*scale};
      row=Math.max(row,h);
      x+=w+2;
    }
  }
  const height=y+row+1;
  if (!paths.length || height>2048) throw Error('Invalid atlas size');
  return {width,height,config:{fontSize,fontDefDictionary,kerningDict:{}},
    draw(pen: Pen) { for (const p of paths) trace(data,p.pos,pen,p.x,p.y,scale); }};
}
