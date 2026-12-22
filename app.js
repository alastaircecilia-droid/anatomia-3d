import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {STLExporter} from 'three/addons/exporters/STLExporter.js';
import {OBJExporter} from 'three/addons/exporters/OBJExporter.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';

const $=s=>document.querySelector(s), V=(x,y,z=0)=>new THREE.Vector3(x,y,z);
let lang=localStorage.lang||'ar', page='home';
const t=(a,e)=>lang==='ar'?a:e;
const CREDIT={ar:'تم تصميم وبرمجة هذا التطبيق بواسطة الطالبة شهد زهير رحمن، طالبة التجميل والليزر في جامعة قرطبة.',en:'Designed and Programmed by Shahad Zuhair Rahman, Beauty & Laser Student at the University of Córdoba.'};
const WARN=()=>t('أداة بحث وتصميم أولي. النماذج تخطيطية وغير صالحة للتصنيع السريري، ولا تغني عن تقييم الطبيب أو مهندس التعويضات.','Research and preliminary design tool. Models are schematic, not valid for clinical manufacturing, and do not replace a physician or prosthetist.');

// [id, Arabic, English, model start value (null = case entry only), min, max, unit]
const M={
ear:[['h','الارتفاع الكلي للصيوان','Total auricular height',60,40,85],['w','أقصى عرض للصيوان','Maximum auricular width',34,22,50],['lob','ارتفاع شحمة الأذن','Lobule height',17,8,28],['prot','بروز الأذن','Auricular protrusion',18,5,30],['lw','عرض الشحمة','Lobule width'],['ch','ارتفاع المحارة','Conchal height'],['cw','عرض المحارة','Conchal width'],['inc','ميلان الأذن','Auricular inclination',null,,,'°'],['ht','سماكة الحلزون','Helix thickness'],['base','مساحة قاعدة التعويض','Prosthesis base area',null,,,'mm²']],
nose:[['h','ارتفاع الأنف','Nasal height',50,35,70],['w','عرض جناحي الأنف','Alar width',35,25,55],['prot','بروز ذروة الأنف','Nasal tip projection',20,10,35],['len','طول الأنف','Nasal length'],['abw','عرض قاعدة الجناحين','Alar base width'],['col','طول العُمَيد','Columella length'],['nla','الزاوية الأنفية الشفوية','Nasolabial angle',null,,,'°'],['br','أبعاد جسر الأنف','Nasal bridge width'],['nfa','الزاوية الأنفية الجبهية','Nasofrontal angle',null,,,'°']],
hand:[['h','الطول الكلي لليد','Total hand length',180,130,230],['w','عرض اليد','Hand breadth',82,55,110],['palm','طول راحة اليد','Palm length'],['th','طول الإبهام','Thumb length'],['ix','طول السبابة','Index length'],['md','طول الوسطى','Middle length'],['rg','طول الخنصر المجاور','Ring length'],['lt','طول الخنصر','Little length'],['seg','أطوال السلاميات','Finger segment lengths'],['circ','محيط الأصابع','Finger circumference'],['wr','عرض الرسغ','Wrist breadth'],['rom','مدى الحركة (حركي)','Range of motion',null,,,'°']]};
const NAMES={ear:['الأذن','Ear'],nose:['الأنف','Nose'],hand:['اليد','Hand']};
const FINGERS=[['الإبهام','Thumb'],['السبابة','Index'],['الوسطى','Middle'],['البنصر','Ring'],['الخنصر','Little']];

const blank=o=>({organ:o,side:'R',name:'',notes:'',dims:Object.fromEntries(M[o].filter(m=>m[3]!=null).map(m=>[m[0],m[3]])),flex:[0,0,0,0,0],meas:{},created:new Date().toISOString(),history:[]});
let P=blank('ear'), undo=[], redo=[], imported=null, labels=true, ghost=false;
const snap=()=>{undo.push(JSON.stringify([P.dims,P.flex]));redo=[]};
function step(from,to){if(!from.length)return;to.push(JSON.stringify([P.dims,P.flex]));[P.dims,P.flex]=JSON.parse(from.pop());build();render()}

const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(35,1,1,3000);
const gl=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
gl.setPixelRatio(Math.min(devicePixelRatio,2));$('#view').append(gl.domElement);
const ctl=new OrbitControls(cam,gl.domElement);
const key=new THREE.DirectionalLight(0xffffff,2);key.position.set(1,1,2);
const rim=new THREE.DirectionalLight(0xff4058,1);rim.position.set(-2,0,-1);
scene.add(new THREE.HemisphereLight(0xffffff,0x221014,1),key,rim);
const skin=new THREE.MeshStandardMaterial({color:0xc99680,roughness:.65,side:THREE.DoubleSide});
const dark=new THREE.MeshStandardMaterial({color:0x4a2420});
let model=new THREE.Group(), lines=new THREE.Group();scene.add(model,lines);

function add(g,geo,ar,en,pos=[0,0,0],scale=[1,1,1],mat=skin){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.scale.set(...scale);m.name=ar+' | '+en;g.add(m);return m}
const tube=(pts,r)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,r,16);
const ball=r=>new THREE.SphereGeometry(r,32,24);

function ear(d){const g=new THREE.Group(),{h,w,lob}=d,p=(x,y,z=0)=>V(x*w,y*h,z);
 const o=new THREE.Shape();o.moveTo(-.3*w,-.25*h);o.splineThru([[-.38,.05],[-.3,.38],[.05,.5],[.42,.34],[.48,.06],[.3,-.22],[.14,-.4],[-.05,-.5],[-.22,-.42],[-.3,-.25]].map(a=>new THREE.Vector2(a[0]*w,a[1]*h)));
 add(g,new THREE.ExtrudeGeometry(o,{depth:2,bevelThickness:1.5,bevelSize:1,curveSegments:48}),'الحفرة الزورقية','Scapha');
 add(g,tube([p(-.14,.13,5),p(-.34,.3,5),p(-.08,.46,5),p(.26,.42,5),p(.43,.2,5),p(.4,-.06,4),p(.24,-.26,3)],h*.035),'الحلزون','Helix');
 add(g,tube([p(.08,-.2,5),p(.2,-.02,6),p(.16,.18,5),p(.02,.33,4)],h*.04),'مقابل الحلزون','Antihelix');
 add(g,tube([p(.17,.14,4),p(-.04,.2,4),p(-.2,.24,4)],h*.028),'الساق السفلية لمقابل الحلزون','Inferior crus');
 add(g,ball(1),'الحفرة المثلثة','Triangular fossa',[-.07*w,.28*h,3],[w*.1,h*.045,.8],dark);
 add(g,ball(1),'المحارة','Concha',[-.04*w,0,3],[w*.18,h*.14,1],dark);
 add(g,ball(1),'الصماخ السمعي الخارجي','External auditory meatus',[-.13*w,-.04*h,4],[w*.07,h*.045,1],new THREE.MeshStandardMaterial({color:0x160a08}));
 add(g,ball(1),'الوتدة','Tragus',[-.29*w,-.06*h,6],[w*.12,h*.085,3.5]);
 add(g,ball(1),'مقابل الوتدة','Antitragus',[.04*w,-.21*h,5],[w*.11,h*.055,3]);
 add(g,ball(1),'الثلمة بين الوتدتين','Intertragic notch',[-.13*w,-.18*h,3],[w*.07,h*.03,1],dark);
 add(g,ball(1),'شحمة الأذن','Lobule',[-.05*w,-.5*h+lob/2,2],[w*.21,lob/2,3.5]);
 const a=Math.asin(Math.min(d.prot/w,.95));g.children.forEach(c=>c.position.x+=w*.38);
 const pivot=new THREE.Group();g.rotation.y=-a;pivot.add(g);return pivot}

function nose(d){const g=new THREE.Group(),{h,w,prot}=d,geo=new THREE.PlaneGeometry(2,1,64,64),a=geo.attributes.position;
 for(let i=0;i<a.count;i++){const u=a.getX(i),v=.5-a.getY(i);
  const half=w/2*(.38+.62*v**3), tip=Math.exp(-(((v-.82)/.16)**2)), ala=Math.exp(-(((Math.abs(u)-.68)/.2)**2)-(((v-.86)/.1)**2));
  const end=v>.86?Math.sqrt(Math.max(0,1-((v-.86)/.14)**2)):1;
  const z=(prot*(.12+.55*v+.33*tip)*Math.exp(-((u/(.35+.2*tip))**2))*end+prot*.35*ala)*(1-u**6);
  a.setXYZ(i,u*half,h*(.5-v),z)}
 geo.computeVertexNormals();add(g,geo,'ظهر الأنف وذروته وجناحاه','Nasal dorsum, tip and alae');
 add(g,tube([V(0,-.36*h,prot*.85),V(0,-.45*h,prot*.55),V(0,-.5*h,2)],w*.055),'العُمَيد','Columella');
 for(const s of [-1,1])add(g,ball(1),'فتحة الأنف','Nostril',[s*w*.17,-.47*h,prot*.3],[w*.1,1,prot*.18],dark);
 return g}

function hand(d){const g=new THREE.Group(),L=d.h,W=d.w,pl=L*.56,k=(L-pl)/79;
 const s=new THREE.Shape();s.moveTo(-W*.34,0);s.lineTo(W*.34,0);s.quadraticCurveTo(W*.56,pl*.5,W*.48,pl*.95);s.quadraticCurveTo(0,pl*1.08,-W*.48,pl*.92);s.quadraticCurveTo(-W*.5,pl*.4,-W*.34,0);
 add(g,new THREE.ExtrudeGeometry(s,{depth:L*.07,bevelSize:4,bevelThickness:5,bevelSegments:6,curveSegments:32}),'راحة اليد وظهرها','Palm and dorsum',[0,-pl,-L*.035]);
 add(g,ball(1),'منطقة الإبهام (ألية اليد)','Thenar region',[-W*.27,-pl*.66,4],[W*.2,pl*.28,L*.045]);
 add(g,ball(1),'منطقة الخنصر','Hypothenar region',[W*.3,-pl*.66,3],[W*.16,pl*.28,L*.04]);
 add(g,new THREE.CylinderGeometry(W*.34,W*.32,L*.18,32),'الرسغ','Wrist',[0,-pl-L*.09,0],[1,1,.62]);
 [[-.46,-pl*.72,.75,52,.13],[-.34,0,.06,72,.11],[-.11,3,0,79,.11],[.12,1,-.04,74,.105],[.34,-4,-.1,60,.095]].forEach((f,i)=>{
  let node=new THREE.Group();node.position.set(f[0]*W,f[1],0);node.rotation.z=f[2];g.add(node);
  const parts=i?[.45,.3,.25]:[.58,.42], r0=f[4]*W;
  parts.forEach((q,j)=>{const len=f[3]*k*q,r=r0*(1-j*.13),n=FINGERS[i];node.rotation.x=THREE.MathUtils.degToRad(P.flex[i]*(j?1:.8));
   const jt=i?['MCP','PIP','DIP'][j]:['MCP','IP'][j];
   add(node,ball(r*1.04),n[0]+' مفصل '+jt,n[1]+' '+jt+' joint');
   add(node,new THREE.CapsuleGeometry(r*.93,Math.max(len-r,.1),8,24),n[0]+' - سلامية',n[1]+' phalanx',[0,len/2,0]);
   const next=new THREE.Group();next.position.y=len;node.add(next);node=next})});
 g.position.y=pl/2;const c=new THREE.Group();c.add(g);return c}

function make(dims){const o={ear,nose,hand}[P.organ](dims);if(P.side==='L')o.scale.x=-1;return o}
function build(){scene.remove(model);lines.clear();
 model=imported?new THREE.Mesh(imported,skin):make(P.dims);
 if(imported&&P.side==='L')model.scale.x=-1;scene.add(model);
 const b=new THREE.Box3().setFromObject(model),lm=new THREE.LineBasicMaterial({color:0xff3b52}),x=b.max.x+6,y=b.min.y-6,z=b.max.z;
 for(const pts of [[V(x,b.min.y,z),V(x,b.max.y,z)],[V(b.min.x,y,z),V(b.max.x,y,z)]])lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),lm));
 if(ghost&&!imported){const o=make(blank(P.organ).dims);o.traverse(c=>{if(c.isMesh)c.material=new THREE.MeshBasicMaterial({color:0xff3b52,wireframe:true,transparent:true,opacity:.12})});lines.add(o)}
 lines.visible=labels}
function view(dir){const r=P.organ==='hand'?420:P.organ==='ear'?175:165;cam.position.set(...dir).multiplyScalar(r);ctl.target.set(0,0,0);ctl.update()}
let down;gl.domElement.onpointerdown=e=>down=[e.clientX,e.clientY];
gl.domElement.onpointerup=e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=gl.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
 ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),cam);const hit=ray.intersectObject(model,true)[0];
 if(hit&&labels)$('#pick').textContent=hit.object.name||t('نموذج مستورد','Imported model')};
(function loop(){requestAnimationFrame(loop);const el=$('#view'),w=el.clientWidth,h=el.clientHeight;
 if(w&&(gl.domElement.clientWidth!==w||gl.domElement.clientHeight!==h)){gl.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
 ctl.autoRotate=page==='home';gl.render(scene,cam)})();

// Saves in the browser; inside the APK writes a file and opens the Android share sheet
async function save(name,blob){const C=window.Capacitor;try{
 if(C?.isNativePlatform()){const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(blob)});
  const {uri}=await C.Plugins.Filesystem.writeFile({path:name,data,directory:'CACHE'});await C.Plugins.Share.share({files:[uri]})}
 else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}
}catch(e){alert(t('تعذر التصدير: ','Export failed: ')+e.message)}}
// Bake transforms; a mirrored mesh needs its triangle winding reversed
function baked(original){const src=original?make(blank(P.organ).dims):model;src.updateMatrixWorld(true);const out=new THREE.Group();
 src.traverse(c=>{if(!c.isMesh)return;const g=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone();g.applyMatrix4(c.matrixWorld);
  if(c.matrixWorld.determinant()<0){const a=g.attributes.position;for(let i=0;i<a.count;i+=3){const v=V().fromBufferAttribute(a,i+1),u=V().fromBufferAttribute(a,i+2);a.setXYZ(i+1,u.x,u.y,u.z);a.setXYZ(i+2,v.x,v.y,v.z)}}
  g.computeVertexNormals();out.add(new THREE.Mesh(g,skin))});out.updateMatrixWorld(true);return out}
function exp(type,original){const n=`anatomia-${P.organ}-${P.side}${original?'-original':''}.`,m=baked(original);
 if(type==='stl')save(n+'stl',new Blob([new STLExporter().parse(m,{binary:true})]));
 if(type==='obj')save(n+'obj',new Blob([new OBJExporter().parse(m)]));
 if(type==='glb')new GLTFExporter().parse(m,r=>save(n+'glb',new Blob([r])),e=>alert(e.message),{binary:true})}
function pdf(){const c=document.createElement('canvas');c.width=1240;c.height=1754;const x=c.getContext('2d'),rtl=lang==='ar';
 x.fillStyle='#fff';x.fillRect(0,0,1240,1754);x.fillStyle='#0a0708';x.fillRect(0,0,1240,130);x.fillStyle='#fff';x.font='48px Georgia';x.fillText('ANATOMIA 3D',60,85);
 x.direction=rtl?'rtl':'ltr';x.textAlign=rtl?'right':'left';const X=rtl?1180:60;let y=180;
 const line=(s,size=22,col='#111')=>{x.font=size+'px Tahoma';x.fillStyle=col;let row='';for(const word of String(s).split(' ')){if(x.measureText(row+word).width>1100){x.fillText(row,X,y);y+=size*1.5;row=''}row+=word+' '}x.fillText(row,X,y);y+=size*1.5};
 line((P.name||t('مشروع بدون اسم','Untitled project'))+' — '+t(...NAMES[P.organ])+' ('+P.side+')',32,'#7a1027');line(new Date().toLocaleDateString('en-GB'));
 const im=gl.domElement,s=Math.min(600/im.width,420/im.height);x.drawImage(im,320,y,im.width*s,im.height*s);y+=450;
 line(t('القياس | قيمة النموذج | قيمة الحالة | المرجع | المصدر','Measurement | Model | Case | Reference | Source'),22,'#7a1027');
 for(const m of M[P.organ]){const v=P.meas[m[0]]||{},u=m[6]||'mm';line(`${t(m[1],m[2])} | ${P.dims[m[0]]??'—'} | ${v.c||'—'} | ${v.r||t('غير موثق','Undocumented')} ${u} | ${v.s||'—'}`,19)}
 line(t('طريقة القياس: أبعاد إدخال للنموذج الرقمي، وقيم الحالة يدخلها المستخدم.','Method: digital model input dimensions; case values entered by user.'),19);
 line(t('ملاحظات: ','Notes: ')+(P.notes||'—'),19);line(WARN(),19,'#7a1027');line(CREDIT[lang],19);
 const d=new window.jspdf.jsPDF({unit:'px',format:[1240,1754],hotfixes:['px_scaling']});d.addImage(c.toDataURL('image/jpeg',.9),'JPEG',0,0,1240,1754);save('anatomia-report.pdf',d.output('blob'))}

const stored=()=>{try{return JSON.parse(localStorage.projects||'[]')}catch{return[]}};
function el(tag,text,props={}){const e=document.createElement(tag);e.textContent=text||'';return Object.assign(e,props)}
const btn=(text,fn,on)=>el('button',text,{onclick:fn,className:on?'on':''});
const row=(...c)=>{const d=el('div','',{className:'row'});d.append(...c);return d};
function open(o){P=blank(o);imported=null;undo=[];redo=[];page='design';build();view([0,0,1]);render()}
function render(){document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';$('#lang').textContent=t('English','العربية');
 $('#nav').replaceChildren(...[['home','الرئيسية','Home'],['design','التصميم','Design'],['saved','المشاريع','Projects'],['refs','المراجع','References'],['about','حول','About']].map(p=>btn(t(p[1],p[2]),()=>{page=p[0];render()},page===p[0])));
 $('#stage').hidden=!(page==='home'||page==='design');const box=$('#panel');box.replaceChildren();const put=(...e)=>box.append(...e);
 $('#tools').replaceChildren();$('#pick').textContent='';
 if(page==='home'){put(el('p',t('منصة لدراسة الأبعاد التشريحية والتصميم الأولي للتعويضات.','Anatomical dimension study and preliminary prosthetic design.')),row(...Object.keys(M).map(o=>btn(o.toUpperCase()+' | '+t(...NAMES[o]),()=>open(o)))),el('p',CREDIT[lang]),el('small',WARN()))}
 if(page==='design'){
  $('#tools').append(btn(t('أمام','Front'),()=>view([0,0,1])),btn(t('خلف','Back'),()=>view([0,0,-1])),btn(t('جانب','Side'),()=>view([1,0,0])),btn(t('يمنى','Right'),()=>{P.side='R';build();render()},P.side==='R'),btn(t('يسرى (مرآة)','Left (mirror)'),()=>{P.side='L';build();render()},P.side==='L'),btn(t('الأسماء والخطوط','Labels and lines'),()=>{labels=!labels;build();render()},labels),btn(t('مقارنة بالأصل','Compare original'),()=>{ghost=!ghost;build();render()},ghost));
  $('#pick').textContent=t('المس جزءاً من النموذج لمعرفة اسمه.','Tap a part of the model to see its name.');
  const name=el('input','',{value:P.name,placeholder:t('اسم المشروع (بلا بيانات مرضى)','Project name (no patient data)'),oninput:e=>P.name=e.target.value});
  const file=el('input','',{type:'file',accept:'.stl',onchange:async e=>{const f=e.target.files[0];if(!f)return;try{imported=new STLLoader().parse(await f.arrayBuffer());imported.center();build();render()}catch{alert(t('ملف STL غير صالح','Invalid STL file'))}}});
  put(row(name,btn(t('تراجع','Undo'),()=>step(undo,redo)),btn(t('إعادة','Redo'),()=>step(redo,undo)),btn(t('إعادة ضبط','Reset'),()=>{snap();P.dims=blank(P.organ).dims;P.flex=[0,0,0,0,0];imported=null;build();render()})),row(el('small',t('استيراد نموذج STL مرخص (لا تغيّره المنزلقات):','Import a licensed STL (sliders do not change it):')),file));
  if(P.organ==='hand')FINGERS.forEach((f,i)=>{const d=el('div','',{className:'m'});d.append(el('div',t('ثني ','Flex ')+t(...f)),el('input','',{type:'range',min:0,max:90,value:P.flex[i],onpointerdown:snap,oninput:e=>{P.flex[i]=+e.target.value;build()}}));put(d)});
  for(const m of M[P.organ]){const d=el('div','',{className:'m'}),u=m[6]||'mm',v=P.meas[m[0]]||={};d.append(el('b',t(m[1],m[2])+' ('+u+')'),el('br'),el('small',t(m[2],m[1])));
   if(m[3]!=null){const val=el('span',P.dims[m[0]]+' '+u);d.append(row(el('small',t('بُعد النموذج (قيمة بدء وليست مرجعاً):','Model dimension (start value, not a reference):')),val),el('input','',{type:'range',min:m[4],max:m[5],value:P.dims[m[0]],onpointerdown:snap,oninput:e=>{P.dims[m[0]]=+e.target.value;val.textContent=e.target.value+' '+u;build()}}))}
   const inp=(k,ph,type='number')=>el('input','',{type,min:0,value:v[k]||'',placeholder:ph,oninput:e=>{if(type==='number'&&+e.target.value<0)e.target.value='';v[k]=e.target.value}});
   d.append(row(inp('c',t('قيمة الحالة','Case value')),inp('r',t('المرجع','Reference')),inp('s',t('DOI أو رابط المصدر','DOI or source URL'),'text')));put(d)}
  put(el('textarea','',{value:P.notes,rows:3,placeholder:t('ملاحظات المادة والتثبيت','Material and fixation notes'),oninput:e=>P.notes=e.target.value,style:'width:100%'}),
  row(btn(t('حفظ المشروع','Save project'),()=>{P.id||=Date.now();P.history.push(new Date().toISOString());try{localStorage.projects=JSON.stringify([...stored().filter(q=>q.id!==P.id),P]);alert(t('تم الحفظ','Saved'))}catch{alert(t('تعذر الحفظ','Could not save'))}}),btn('STL',()=>exp('stl')),btn('OBJ',()=>exp('obj')),btn('GLB',()=>exp('glb')),btn(t('STL الأصلي','Original STL'),()=>exp('stl',true)),btn(t('القياسات JSON','Measurements JSON'),()=>save('anatomia-project.json',new Blob([JSON.stringify(P,null,2)]))),btn(t('تقرير PDF','PDF report'),pdf)),el('small',t('وحدة STL هي mm ولا يحفظ اللون أو خامة السيليكون. ','STL is in mm and stores no color or silicone material. ')+WARN()))}
 if(page==='saved'){const all=stored();if(!all.length)put(el('p',t('لا توجد مشاريع بعد. افتح التصميم واحفظ مشروعك الأول.','No projects yet. Open Design and save your first one.')));
  all.forEach(q=>put(row(el('b',(q.name||q.id)+' — '+t(...NAMES[q.organ])),btn(t('فتح','Open'),()=>{open(q.organ);P=q;build();render()}),btn(t('حذف','Delete'),()=>{if(confirm(t('حذف المشروع؟','Delete project?'))){localStorage.projects=JSON.stringify(stored().filter(a=>a.id!==q.id));render()}}))))}
 if(page==='refs'){put(el('p',t('لم تُضمَّن أي قيم مرجعية، فكل قياس «غير موثق» حتى تدخل قيمته مع مصدرها. هذه روابط بحث في PubMed وليست دراسات محددة:','No reference values are bundled; each measurement is undocumented until you enter a value with its source. These are PubMed searches, not specific studies:')));
  for(const q of ['auricular anthropometry 3D scanning','nasal anthropometry 3D stereophotogrammetry','hand anthropometry 3D scanning','CAD CAM maxillofacial prosthesis'])put(row(el('a',q,{href:'https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(q),target:'_blank'})))}
 if(page==='about')put(el('h2',t('حقوق المطوّرة','Developer credits')),el('p',CREDIT.ar,{dir:'rtl'}),el('p',CREDIT.en,{dir:'ltr'}),el('p',WARN()))}
$('#lang').onclick=()=>{lang=lang==='ar'?'en':'ar';localStorage.lang=lang;render()};
build();view([.4,0,1]);render();
if('serviceWorker' in navigator&&!window.Capacitor?.isNativePlatform())navigator.serviceWorker.register('sw.js');
