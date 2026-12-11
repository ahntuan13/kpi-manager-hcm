/* 41-ppe-iso.js – Xuất phiếu cấp phát / thu hồi ra Excel theo mẫu ISO mới (sheet "Form" của BR-03-F19 Uniform control 2026.0):
     SỔ THEO DÕI CẤP PHÁT (THU HỒI) PPE – một bảng chung đồng phục + PPE, cột A..W giữ nguyên file gốc; số lượng kèm size "2 (M)";
     A4 ngang vừa 1 trang ngang; header logo trái / phải, footer mã biểu mẫu + số trang. ExcelJS + JSZip (gắn logo vào header). */
'use strict';
(self.__mods=self.__mods||[]).push('41-ppe-iso');

const ISO_CODE='AZ-PG-440-A05 Rev.: 2024.0';
const ISO_NOTE_EN='Receiver must sign after receiving exact equipment, quantity and instruction of usage and preservation. Signature is equivalent to commitment of right usage and preservation.';
const ISO_NOTE_VI='Người được cấp phát ký nhận sau khi nhận đúng chủng loại, đủ số lượng và được hướng dẫn sử dụng, bảo quản. Ký nhận tương đương với cam kết sử và bảo quản đúng theo hướng dẫn.';
const ISO_LIBS=['https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'];
const ISO_LOGO={l:'assets/iso/logo-left.png',r:'assets/iso/logo-right.png'};
const ISO_FORM_LOGO={l:'assets/iso/form-left.png',r:'assets/iso/form-right.png'};   /* logo header lấy từ BR-03-F19 (LH 132×43.8pt, RH 98.4×30pt) */
const isoLoad=async()=>{if(!window.ExcelJS)await loadScript(ISO_LIBS[0]);if(!window.JSZip)await loadScript(ISO_LIBS[1])};
const isoImg=async u=>{try{const r=await fetch(u);return r.ok?new Uint8Array(await r.arrayBuffer()):null}catch(e){return null}};
const THIN={style:'thin',color:{argb:'FF000000'}},BOX={top:THIN,left:THIN,bottom:THIN,right:THIN};

/* Mẫu "Form" trong BR-03-F19 Uniform control 2026.0: SỔ THEO DÕI CẤP PHÁT PPE – một bảng chung đồng phục + PPE (A..W), giữ nguyên định dạng file gốc */
/* cột vật tư của mẫu (đúng thứ tự file gốc, bỏ cột Áo đông / cột trống) – app dùng chung để bảng nhập trên app khớp file */
const ISO_FIX=[['pi_uni','Shirts/Áo so mi',12.3],['pi_pant','Trousers/Quần âu',13.3],['pi_jack','Zackets/Áo khoác',12.6],['pi_helm','Safety Helmet/Mũ',9.15],['pi_harn','Safety Belt/Dây AT',9.15],['pi_shoe','Safety Shoes/Giầy',9.15],['pi_glass','Safety Glasses/Kính',9.15],['pi_ear','Ear Plugs/Nút tai',9.15]];
const isoHead=id=>{const f=ISO_FIX.find(x=>x[0]===id);if(f)return f[1];const i=pItem(id)||{};return [i.en,i.name].filter(Boolean).join('/')};
const isoOrd=ids=>{const o=ISO_FIX.map(f=>f[0]),all=pItems('').map(i=>i.id),k=id=>o.includes(id)?o.indexOf(id):100+all.indexOf(id);return [...ids].sort((a,b)=>k(a)-k(b))};
const TNR=(sz,o={})=>({name:'Times New Roman',size:sz,...o});
const HAIR={style:'hair'},MED={style:'medium'};
function isoForm(wb,s){
  const ws=wb.addWorksheet('Form',{views:[{showGridLines:false,zoomScale:90}]});
  const ls=slipLines(s),used=new Set(ls.flatMap(l=>Object.keys(l.q).filter(id=>+l.q[id].n>0)));
  /* 8 cột cố định của mẫu + vật tư khác có cấp trong phiếu */
  const cols=[...ISO_FIX,...isoOrd([...used].filter(id=>!ISO_FIX.some(f=>f[0]===id))).map(id=>[id,isoHead(id),9.15])];
  const NC=5+cols.length+2,SG=NC-1;   /* cột cuối = Allocation JOB, SG = Sign and full name */
  ws.properties.defaultColWidth=9.15;ws.columns=[5.6,31.3,15.6,14.4,18.3,...cols.map(c=>c[2]),18.7,16.6,4.6].map(w=>({width:w}));
  const p=pProj(s.proj),ret=s.kind==='ret';
  const yr=String(s.date||todayStr()).slice(0,4);
  ws.getCell('A2').value=ret?'SỔ THEO DÕI THU HỒI PPE':'SỔ THEO DÕI CẤP PHÁT PPE';ws.getCell('A2').font=TNR(11,{bold:true});
  ws.getCell('C2').value=+yr;ws.getCell('C2').font=TNR(11,{bold:true});
  ws.getCell('A3').value=`Project/Department: ${[p?(p.code||p.name):'',s.dept||''].filter(Boolean).join(' – ')}`;ws.getCell('A3').font=TNR(11);
  ws.getCell('A4').value='Date:';ws.getCell('A4').font=TNR(11);
  const dt=s.date?new Date(s.date+'T00:00:00Z'):null;   /* ngày tạo phiếu trên app */
  const b4=ws.getCell('B4');b4.value=dt;b4.numFmt='[$-409]dd\\-mmm\\-yy;@';b4.font=TNR(11);b4.alignment={horizontal:'center'};
  const v4=ws.getCell(4,SG);v4.value=s.no||'';v4.font=TNR(10,{bold:true,color:{argb:'FFFF0000'}});v4.alignment={horizontal:'center'};
  [2,3].forEach(r=>ws.getRow(r).height=19.5);ws.getRow(4).height=24.75;ws.getRow(5).height=51.75;
  /* tiêu đề bảng */
  const head=['No','Receiver Name','Staff Code','Date','Group/Job/Project',...cols.map(c=>c[1]),'Sign and full name','Allocation JOB '];
  const HF={type:'pattern',pattern:'solid',fgColor:{theme:0,tint:-0.1499984740745262}};
  head.forEach((h,i)=>{const c=ws.getCell(5,i+1);c.value=h;c.font=TNR(9,{bold:true,color:{argb:'FF000000'}});c.fill=HF;c.alignment={horizontal:'center',vertical:'middle',wrapText:true};
    c.border={left:i===0?MED:THIN,right:i===NC-1?MED:THIN,top:MED,bottom:THIN}});
  /* dòng người nhận */
  const n=Math.max(1,ls.length);
  for(let r=0;r<n;r++){const l=ls[r],R=6+r;ws.getRow(R).height=48;
    const vals=[r+1,l?l.name:'',l?(l.code||''):'',l?dt:null,l?slipGrp2(s,l):'',...cols.map(([id])=>{if(!l)return null;const v=l.q[id];return v&&+v.n>0?(v.sz?`${+v.n} (${v.sz})`:+v.n):null}),null,s.job||''];
    vals.forEach((v,i)=>{const c=ws.getCell(R,i+1);c.value=v===''?null:v;c.font=TNR(14,{color:{argb:'FF000000'},bold:i===NC-1});
      c.alignment={horizontal:i===1?'left':'center',vertical:'middle',wrapText:true};if(i===2||i===3)c.numFmt='[$-409]d\\-mmm\\-yy;@';
      c.border={left:i===0?MED:THIN,right:i===NC-1?MED:THIN,bottom:HAIR,...(r?{top:HAIR}:{})}})}
  /* dòng xám đóng bảng */
  const G=6+n;ws.getRow(G).height=30.75;
  for(let i=1;i<=NC;i++){const c=ws.getCell(G,i);c.fill={type:'pattern',pattern:'solid',fgColor:{theme:0,tint:-0.249977111117893},bgColor:{argb:'FFC0C0C0'}};c.font=TNR(14);
    c.border={left:THIN,right:i===NC?MED:THIN,top:HAIR,bottom:MED};if(i>=6&&i<SG)c.alignment={horizontal:'center'}}
  /* bồi thường PPE mất + cam kết ký nhận (giữ nguyên nội dung file gốc) */
  const B=G+2;ws.getRow(B).height=24.75;ws.getRow(B+1).height=30.75;ws.getRow(B+2).height=44.25;[3,4,5,6,7,8,9].forEach(k=>ws.getRow(B+k).height=k<5?27.75:24.75);
  const t1=ws.getCell(B,2);t1.value='PPE lost due to user error or not returned when allocated instead will responsible for payment of compensation as follows:';t1.font=TNR(11,{bold:true,italic:true,underline:true});t1.alignment={vertical:'middle'};
  ws.mergeCells(B+1,2,B+1,6);const t2=ws.getCell(B+1,2);t2.value='PPE bị mất do lỗi của người dùng hoặc không trả lại khi được cấp phát thay thế thì sẽ chịu trách nhiệm thanh toán chi phí bồi thường sau:';t2.font=TNR(11,{bold:true,italic:true,underline:true});t2.alignment={horizontal:'left',vertical:'middle',wrapText:true};
  for(let c=2;c<=6;c++)ws.getCell(B+1,c).border={bottom:THIN};
  const tbl=[['Time from allocation to loss\nThời gian từ khi cấp phát đến khi mất','Less than 6 m\nDưới 6 tháng','6-12 m\nTừ 6 -12 tháng','More than 12 m\nTrên 12 tháng'],
    ['Helmet (Mũ cứng)',1,0.5,0.3],['Safety body belt or harness\n(Đai lưng an toàn)',1,0.3,'Không áp dụng'],['Safety shoes (Giày an toàn)',0.3,0.3,'Không áp dụng']];
  tbl.forEach((row,k)=>{const R=B+2+k;ws.mergeCells(R,2,R,3);
    row.forEach((v,j)=>{const c=ws.getCell(R,j?j+3:2);c.value=v;c.font=TNR(11);c.alignment={horizontal:j||!k?'center':'left',vertical:'middle',wrapText:!(k===3&&j&&j<3)};if(typeof v==='number')c.numFmt='0%';
      c.border=BOX})});   /* kẻ khung đủ mọi ô */
  const N=B+6;ws.mergeCells(N,2,N+3,NC+1);const nt=ws.getCell(N,2);nt.value=ISO_NOTE_EN+'\n'+ISO_NOTE_VI;nt.font={name:'Tahoma',size:10,bold:true,italic:true};nt.alignment={horizontal:'left',vertical:'middle',wrapText:true};
  /* trang in như file gốc: ngang, căn giữa, lề 0, footer mã biểu mẫu + số trang */
  ws.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,printArea:`A1:${ws.getColumn(NC+1).letter}${N+3}`,margins:{left:0,right:0,top:0.595138888888889,bottom:0,header:0,footer:0}};
  ws.headerFooter={oddHeader:'&L&G&R&G',oddFooter:`&L${ISO_CODE}&R&P`};
  return ws;
}
/* gắn 2 logo vào header của mọi sheet (Excel dùng VML cho ảnh trong header/footer) */
async function isoHeaderLogos(buf,nSheets,imgL,imgR,sz=[104,34,104,25.5]){
  if(!imgL&&!imgR)return buf;
  const z=await JSZip.loadAsync(buf);
  z.file('xl/media/hf_logo_l.png',imgL||imgR);z.file('xl/media/hf_logo_r.png',imgR||imgL);
  let ct=await z.file('[Content_Types].xml').async('string');
  if(!/Extension="vml"/.test(ct))ct=ct.replace('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="vml" ContentType="application/vnd.openxmlformats-officedocument.vmlDrawing"/>');
  if(!/Extension="png"/.test(ct))ct=ct.replace('<Default Extension="vml"','<Default Extension="png" ContentType="image/png"/><Default Extension="vml"');
  z.file('[Content_Types].xml',ct);
  const shape=(id,n,rid,w,h)=>`<v:shape id="${id}" o:spid="_x0000_s${1024+n}" type="#_x0000_t75" style="position:absolute;margin-left:0;margin-top:0;width:${w}pt;height:${h}pt;z-index:${n}"><v:imagedata o:relid="${rid}" o:title="${id}"/><o:lock v:ext="edit" rotation="t"/></v:shape>`;
  for(let i=1;i<=nSheets;i++){
    const vml=`<xml xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><o:shapelayout v:ext="edit"><o:idmap v:ext="edit" data="${i}"/></o:shapelayout><v:shapetype id="_x0000_t75" coordsize="21600,21600" o:spt="75" o:preferrelative="t" path="m@4@5l@4@11@9@11@9@5xe" filled="f" stroked="f"><v:stroke joinstyle="miter"/><v:formulas><v:f eqn="if lineDrawn pixelLineWidth 0"/><v:f eqn="sum @0 1 0"/><v:f eqn="sum 0 0 @1"/><v:f eqn="prod @2 1 2"/><v:f eqn="prod @3 21600 pixelWidth"/><v:f eqn="prod @3 21600 pixelHeight"/><v:f eqn="sum @0 0 1"/><v:f eqn="prod @6 1 2"/><v:f eqn="prod @7 21600 pixelWidth"/><v:f eqn="sum @8 21600 0"/><v:f eqn="prod @7 21600 pixelHeight"/><v:f eqn="sum @10 21600 0"/></v:formulas><v:path o:extrusionok="f" gradientshapeok="t" o:connecttype="rect"/><o:lock v:ext="edit" aspectratio="t"/></v:shapetype>${shape('LH',1,'rId1',sz[0],sz[1])}${shape('RH',2,'rId2',sz[2],sz[3])}</xml>`;
    z.file(`xl/drawings/vmlDrawingHF${i}.vml`,vml);
    z.file(`xl/drawings/_rels/vmlDrawingHF${i}.vml.rels`,`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/hf_logo_l.png"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/hf_logo_r.png"/></Relationships>`);
    const rp=`xl/worksheets/_rels/sheet${i}.xml.rels`,rf=z.file(rp);
    let rels=rf?await rf.async('string'):'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
    rels=rels.replace('</Relationships>',`<Relationship Id="rIdHF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/vmlDrawing" Target="../drawings/vmlDrawingHF${i}.vml"/></Relationships>`);z.file(rp,rels);
    const sp=`xl/worksheets/sheet${i}.xml`;let x=await z.file(sp).async('string');
    if(!/xmlns:r=/.test(x))x=x.replace('<worksheet ','<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ');
    const tag='<legacyDrawingHF r:id="rIdHF1"/>',m=x.match(/<(picture|oleObjects|controls|webPublishItems|tableParts|extLst)[\s>]/);
    x=m?x.replace(m[0],tag+m[0]):x.replace('</worksheet>',tag+'</worksheet>');z.file(sp,x)}
  return z.generateAsync({type:'uint8array',compression:'DEFLATE'});
}
async function isoBook(s){
  await isoLoad();
  if(!slipLines(s).length)throw new Error('Phiếu chưa có vật tư nào.');
  const wb=new ExcelJS.Workbook();wb.creator=session?.name||'';wb.created=new Date();
  isoForm(wb,s);
  const buf=await wb.xlsx.writeBuffer(),[l,r]=await Promise.all([isoImg(ISO_FORM_LOGO.l),isoImg(ISO_FORM_LOGO.r)]);
  return isoHeaderLogos(buf,1,l,r,[132,43.8,98.4,30]);
}
ACT['ps-iso']=async el=>{const s=findSlip(el.dataset.id);if(!s)return;
  const b=el.closest('button');if(b)b.disabled=true;toast('Đang tạo file Excel theo mẫu ISO…');
  try{const out=await isoBook(s),blob=new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=`AZ-PG-440-A05_${s.no}${s.job?'_'+String(s.job).replace(/[^\w-]+/g,''):''}.xlsx`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Đã xuất Excel theo mẫu ISO')}
  catch(e){console.error(e);toast('Không tạo được file: '+e.message,'error')}finally{if(b)b.disabled=false}};
if(typeof module!=='undefined')module.exports={isoBook};
