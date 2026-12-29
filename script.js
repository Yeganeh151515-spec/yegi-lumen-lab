(() => {
"use strict";
const $ = id => document.getElementById(id);
const parts = {
 dome:{title:"پوشش پخش‌کننده",desc:"پوشش نیمه‌شفاف، نور LED را پخش می‌کند تا روشنایی یکنواخت‌تری ایجاد شود.",material:"پلی‌کربنات",role:"پخش و یکنواخت‌سازی نور"},
 chip:{title:"تراشه LED",desc:"نیمه‌رسانا با عبور جریان الکتریکی نور تولید می‌کند. رنگ و بازده به ساختار و مواد آن وابسته است.",material:"نیمه‌رسانای InGaN",role:"تبدیل انرژی الکتریکی به نور"},
 board:{title:"برد مدار چاپی",desc:"برد، تراشه‌ها و اجزای الکترونیکی را نگه می‌دارد و مسیرهای الکتریکی و دفع گرما را فراهم می‌کند.",material:"MCPCB آلومینیومی",role:"اتصال الکتریکی و انتقال گرما"},
 heatsink:{title:"هیت‌سینک",desc:"سطح تماس با هوا را افزایش می‌دهد تا گرمای تولیدشده از ماژول LED بهتر دفع شود.",material:"آلومینیوم",role:"مدیریت حرارتی"},
 driver:{title:"درایور",desc:"درایور، برق ورودی را به جریان مناسب و کنترل‌شده برای LED تبدیل می‌کند.",material:"مدار الکترونیکی",role:"تبدیل و تنظیم توان"},
 base:{title:"پایه اتصال",desc:"پایه، اتصال مکانیکی و الکتریکی لامپ به سرپیچ سازگار را برقرار می‌کند.",material:"فلز آبکاری‌شده",role:"اتصال به منبع تغذیه"}
};
let state={flux:900,distance:1,beam:1,voltage:12,current:.75,ambient:25,thermalResistance:5,loss:4};
function num(id,v,d=1){$(id).textContent=Number(v).toFixed(d)}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),2300)}
function updatePhotometry(){
 const lux=state.flux*state.beam/(4*Math.PI*state.distance*state.distance);
 num("fluxVal",state.flux,0);num("distanceVal",state.distance);num("beamVal",state.beam,2);
 num("luxResult",lux,1);$("luxBar").style.width=Math.min(100,lux/300*100)+"%";
 $("luxLevel").textContent=lux<50?"کم":lux<150?"متوسط":lux<300?"مناسب":"زیاد";
 $("metricFlux").innerHTML=state.flux+' <small>lm</small>';
 drawChart();
}
function updateElectrical(){
 const p=state.voltage*state.current,r=state.voltage/state.current,e=p;
 num("voltageVal",state.voltage);num("currentVal",state.current,2);
 num("powerOut",p,2);num("resistanceOut",r,2);num("energyOut",e,2);
 $("metricPower").innerHTML=p.toFixed(1)+' <small>W</small>';
 $("metricEfficacy").innerHTML=(state.flux/p).toFixed(0)+' <small>lm/W</small>';
}
function updateThermal(){
 const temp=state.ambient+state.loss*state.thermalResistance;
 num("ambientVal",state.ambient,0);num("thermalResistanceVal",state.thermalResistance);num("lossVal",state.loss);
 num("thermalTemp",temp,0);$("thermalTemp").textContent=temp.toFixed(0)+"°";
 $("metricTemp").innerHTML=temp.toFixed(0)+' <small>°C</small>';
}
function drawChart(){
 const c=$("luxChart");if(!c)return;const rect=c.getBoundingClientRect();const w=Math.max(300,rect.width),h=180,dpr=window.devicePixelRatio||1;
 c.width=w*dpr;c.height=h*dpr;const ctx=c.getContext("2d");ctx.scale(dpr,dpr);
 const pad={l:35,r:12,t:12,b:25},pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
 ctx.clearRect(0,0,w,h);ctx.font="9px Vazirmatn";ctx.fillStyle="#7285a5";ctx.strokeStyle="rgba(130,160,210,.15)";
 for(let i=0;i<5;i++){let y=pad.t+ph*i/4;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.fillText(String(Math.round((4-i)*Math.max(1,state.flux/(4*Math.PI*.25)))),2,y+3)}
 ctx.beginPath();for(let i=0;i<=60;i++){let dist=.5+i*4.5/60;let lux=state.flux*state.beam/(4*Math.PI*dist*dist);let x=pad.l+pw*i/60;let y=pad.t+ph*(1-Math.min(1,lux/Math.max(1,state.flux/(Math.PI))));if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}
 ctx.strokeStyle="#59dff2";ctx.lineWidth=2.5;ctx.shadowColor="#59dff2";ctx.shadowBlur=9;ctx.stroke();ctx.shadowBlur=0;
 ctx.fillStyle="#7e91b2";ctx.fillText("0.5 m",pad.l,h-5);ctx.fillText("5 m",w-45,h-5);
}
function bindRange(id,key,fn){$(id).addEventListener("input",e=>{state[key]=Number(e.target.value);fn()})}
function setupParts(){
 document.querySelectorAll(".component").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".component").forEach(x=>x.classList.remove("active"));btn.classList.add("active");
  const p=parts[btn.dataset.part];$("partTitle").textContent=p.title;$("partDescription").textContent=p.desc;$("partMaterial").textContent=p.material;$("partRole").textContent=p.role;
  if(window.lampParts?.[btn.dataset.part])window.highlightPart(btn.dataset.part);
 }));
}
let scene, camera, renderer, group, partMeshes={}, auto=false, exploded=false, selectedPart=null, controls={drag:false,x:0,y:0,rx:0,ry:0};
function setup3D(){
 const host=$("lamp3d");if(!window.THREE){$("loading3d").textContent="برای نمایش مدل سه‌بعدی، اتصال اینترنت را بررسی کن.";return}
 try{
 scene=new THREE.Scene();scene.background=new THREE.Color(0x080f20);
 camera=new THREE.PerspectiveCamera(42,host.clientWidth/host.clientHeight,.1,100);camera.position.set(0, 1.5, 9);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.outputEncoding=THREE.sRGBEncoding;host.appendChild(renderer.domElement);
 scene.add(new THREE.AmbientLight(0x9bbdff,.8));
 const key=new THREE.DirectionalLight(0xe5f7ff,2.1);key.position.set(4,6,5);scene.add(key);
 const rim=new THREE.PointLight(0x428cff,2.4,12);rim.position.set(-4,1,2);scene.add(rim);
 const floor=new THREE.GridHelper(12,24,0x24446d,0x142542);floor.position.y=-2.3;scene.add(floor);
 group=new THREE.Group();scene.add(group);
 const mat=(color,metal=0,rough=.35,trans=0)=>new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough,transparent:trans>0,opacity:1-trans});
 function add(name,geo,material,pos,offset){const m=new THREE.Mesh(geo,material);m.position.set(...pos);m.userData.offset=offset||[0,0,0];m.userData.home=[...pos];m.castShadow=true;group.add(m);partMeshes[name]=m;return m}
 const domeMat=new THREE.MeshPhysicalMaterial({color:0xbcecff,metalness:0,roughness:.18,transparent:true,opacity:.27,transmission:.35,thickness:.5});
 add("dome",new THREE.SphereGeometry(.92,48,32,0,Math.PI*2,0,Math.PI*.78),domeMat,[0,1.08,0],[0,1.2,0]);
 add("chip",new THREE.BoxGeometry(.48,.12,.48),mat(0xe4c96e,.55,.25),[0,.12,0],[0,.28,0]);
 add("board",new THREE.CylinderGeometry(.63,.63,.13,48),mat(0x1b806e,.3,.4),[0,-.05,0],[0,.02,0]);
 add("heatsink",new THREE.CylinderGeometry(.78,.68,.5,48),mat(0x9aaabd,.8,.3),[0,-.43,0],[0,-.55,0]);
 for(let i=0;i<12;i++){let a=i*Math.PI/6;let fin=new THREE.Mesh(new THREE.BoxGeometry(.12,.48,.42),mat(0x8798ae,.8,.32));fin.position.set(Math.cos(a)*.78,-.43,Math.sin(a)*.78);fin.rotation.y=-a;fin.userData.home=fin.position.toArray();fin.userData.offset=[Math.cos(a)*.15,-.5,Math.sin(a)*.15];group.add(fin);partMeshes["heatsinkFin"+i]=fin}
 add("driver",new THREE.CylinderGeometry(.48,.48,.62,40),mat(0x253d62,.55,.32),[0,-1.02,0],[0,-1.0,0]);
 add("base",new THREE.CylinderGeometry(.34,.42,.48,40),mat(0xb8c3d1,.9,.22),[0,-1.58,0],[0,-1.5,0]);
 add("baseTip",new THREE.CylinderGeometry(.29,.34,.12,40),mat(0x65768b,.8,.25),[0,-1.88,0],[0,-1.85,0]);
 // Fine concentric rings on screw base
 for(let y=-1.72;y>-1.9;y-=.055){let ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.025,8,40),mat(0x8797a9,.85,.25));ring.rotation.x=Math.PI/2;ring.position.y=y;group.add(ring)}
 const chipGlow=new THREE.PointLight(0x65eaff,1.6,3);chipGlow.position.set(0,.35,0);group.add(chipGlow);
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 renderer.domElement.addEventListener("pointerdown",e=>{controls.drag=true;controls.x=e.clientX;controls.y=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});
 renderer.domElement.addEventListener("pointermove",e=>{if(controls.drag){controls.ry+=(e.clientX-controls.x)*.008;controls.rx+=(e.clientY-controls.y)*.006;controls.x=e.clientX;controls.y=e.clientY;group.rotation.y=controls.ry;group.rotation.x=controls.rx}});
 renderer.domElement.addEventListener("pointerup",e=>{controls.drag=false;pointer.x=(e.offsetX/host.clientWidth)*2-1;pointer.y=-(e.offsetY/host.clientHeight)*2+1;ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(group.children,true);if(hits.length){const obj=hits[0].object;const key=Object.keys(partMeshes).find(k=>partMeshes[k]===obj);if(key){let main=key.startsWith("heatsink")?"heatsink":key;const btn=document.querySelector('[data-part="'+main+'"]');btn?.click()}}});
 renderer.domElement.addEventListener("wheel",e=>{camera.position.multiplyScalar(e.deltaY>0?1.06:.94);camera.position.clampLength(3.2,12)});
 $("loading3d").style.display="none";window.lampParts=partMeshes;window.highlightPart=highlightPart;
 function animate(){requestAnimationFrame(animate);if(auto&&!controls.drag)group.rotation.y+=.003;if(exploded)Object.values(partMeshes).forEach(m=>{let o=m.userData.offset||[0,0,0];m.position.set(m.userData.home[0]+o[0],m.userData.home[1]+o[1],m.userData.home[2]+o[2])});renderer.render(scene,camera)}animate();
 new ResizeObserver(()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)}).observe(host);
 }catch(err){$("loading3d").textContent="نمایش سه‌بعدی در این مرورگر در دسترس نیست."}
}
function highlightPart(key){selectedPart=key;Object.entries(partMeshes).forEach(([k,m])=>{let active=k===key||(key==="heatsink"&&k.startsWith("heatsink"));m.material.emissive=new THREE.Color(active?0x164b70:0x000000);m.material.emissiveIntensity=active?.55:0})}
function setExploded(value){exploded=value;Object.values(partMeshes).forEach(m=>{let o=m.userData.offset||[0,0,0];let factor=value?1:0;m.position.set(m.userData.home[0]+o[0]*factor,m.userData.home[1]+o[1]*factor,m.userData.home[2]+o[2]*factor)});$("assemble").classList.toggle("selected",!value);$("explode").classList.toggle("selected",value)}
function init(){
 setupParts();setup3D();
 bindRange("flux","flux",updatePhotometry);bindRange("distance","distance",updatePhotometry);bindRange("beam","beam",updatePhotometry);
 bindRange("voltage","voltage",updateElectrical);bindRange("current","current",updateElectrical);
 bindRange("ambient","ambient",updateThermal);bindRange("thermalResistance","thermalResistance",updateThermal);bindRange("loss","loss",updateThermal);
 $("assemble").addEventListener("click",()=>setExploded(false));$("explode").addEventListener("click",()=>setExploded(true));
 $("reset3d").addEventListener("click",()=>{if(group){group.rotation.set(0,0,0);controls.rx=controls.ry=0;camera.position.set(4.5,3.3,6.5);setExploded(false)}});
 $("autoRotate").addEventListener("click",()=>{auto=!auto;$("autoRotate").textContent="چرخش خودکار: "+(auto?"روشن":"خاموش");$("autoRotate").classList.toggle("selected",auto)});
 $("exportReport").addEventListener("click",()=>{const p=state.voltage*state.current,lux=state.flux*state.beam/(4*Math.PI*state.distance**2),temp=state.ambient+state.loss*state.thermalResistance;const rows=[["YEGI LUMEN LAB - SIMULATION REPORT","VALUE","UNIT"],["Luminous flux",state.flux,"lm"],["Distance",state.distance,"m"],["Estimated illuminance",lux.toFixed(2),"lux"],["Voltage",state.voltage,"V"],["Current",state.current,"A"],["Electrical power",p.toFixed(2),"W"],["Ambient temperature",state.ambient,"C"],["Estimated module temperature",temp.toFixed(1),"C"]];const csv="\uFEFF"+rows.map(r=>r.join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="YEGI_LUMEN_LAB_Report.csv";a.click();URL.revokeObjectURL(a.href);toast("گزارش CSV آماده شد.")});
 $("themeInfo").addEventListener("click",()=>toast("YEGI LUMEN LAB · Professional Engineering Studio"));
 updatePhotometry();updateElectrical();updateThermal();window.addEventListener("resize",drawChart);
}
document.addEventListener("DOMContentLoaded",init);
})();