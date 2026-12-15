// Escribe index.html (la composición de HyperFrames) para un idioma, con los tiempos de la voz y las cifras medidas.
// Uso: node montar.mjs es|en    y luego    npx hyperframes render --output ../MediFacil-1min-ES.mp4
import fs from "node:fs";
import path from "node:path";

const AQUI = import.meta.dirname, RAIZ = path.resolve(AQUI, "../../..");
const L = process.argv[2] === "en" ? "en" : "es", t = (es, en) => (L === "es" ? es : en);
const json = (f) => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));
const puerta = json("quality/resultados/informe.json"), v1 = json("research/out/rq1-sensitivity-v1.1.0.json"), hoy = json("quality/resultados/sensibilidad.json");
const voz = JSON.parse(fs.readFileSync(path.join(AQUI, "voz.json"), "utf8"))[L]; // duración de cada frase, en segundos

// Cada escena dura lo que su frase más una pausa; las de la aplicación duran al menos lo que su grabación.
const ESCENAS = [["gancho", 1, 0.9], ["app", 2, 0.5], ["voz", 3, 0.5, 7.9], ["pastilla", 4, 0.4, 4.3], ["romper", 5, 0.8], ["cien", 6, 0.9], ["puerta", 7, 0.9], ["cierre", 8, 2.2]];
let reloj = 0;
const E = Object.fromEntries(ESCENAS.map(([id, n, pausa, minimo = 0]) => {
  const dura = +Math.max(voz[n] + 0.25 + pausa, minimo).toFixed(2), e = { id, n, inicio: +reloj.toFixed(2), dura };
  reloj += dura;
  return [id, e];
}));
const TOTAL = +reloj.toFixed(2);
if (TOTAL > 60) throw new Error(`Dura ${TOTAL} s: debe caber en un minuto`);
const en = (id, dentro = "") => `<div id="${id}" class="clip escena" data-start="${E[id].inicio}" data-duration="${E[id].dura}" data-track-index="1">${dentro}</div>`;
const telefono = (id, clip, lado = "") => `<div class="telefono ${lado}" id="tel-${id}"><video id="v-${id}" class="clip" muted playsinline src="assets/${L}-${clip}.mp4" data-start="${E[id].inicio}" data-duration="${E[id].dura}" data-track-index="2"></video></div>`;
const sonido = (id, f, s, vol) => `<audio id="s-${id}" src="assets/sonidos/${f}.mp3" data-start="${s.toFixed(2)}" data-duration="${f.startsWith("whoosh") ? 0.57 : 0.7}" data-track-index="${6 + (id.length % 3)}" data-volume="${vol}"></audio>`;
const dato = (n, texto) => `<li><b>${n}</b><span>${texto}</span></li>`;

const html = `<!doctype html>
<html lang="${L}"><head><meta charset="utf-8"><meta name="viewport" content="width=1920, height=1080">
<script src="assets/vendor/gsap.min.js"></script>
<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js"}}</script>
<style>
@font-face{font-family:"Titulos";src:url("assets/fonts/Nunito-ExtraBold.ttf");font-weight:800}
@font-face{font-family:"Textos";src:url("assets/fonts/AtkinsonHyperlegibleNext-SemiBold.ttf");font-weight:600}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1920px;height:1080px;overflow:hidden;background:#DDF1EE}
#root{position:relative;width:1920px;height:1080px;overflow:hidden;color:#12304A;font:600 40px/1.3 Textos}
#mundo{position:absolute;inset:0;width:1920px;height:1080px}
.escena{position:absolute;inset:0}
h1,h2{font-family:Titulos;font-weight:800;line-height:1.05;letter-spacing:-.02em;text-wrap:balance}
h1{font-size:132px}h2{font-size:104px}
.izq{position:absolute;left:150px;top:50%;width:900px;translate:0 -50%}.izq p{margin-top:34px;font-size:44px;max-width:800px}
.arriba{position:absolute;left:150px;right:150px;top:96px}
.telefono{position:absolute;right:270px;top:70px;width:440px;height:940px;border:14px solid #12304A;border-radius:68px;overflow:hidden;background:#EDF6F5;box-shadow:0 40px 90px rgba(18,48,74,.28)}
.telefono video,.telefono img{width:412px;height:892px;object-fit:cover;display:block;margin-top:10px}
#web{position:absolute;left:980px;top:210px;width:800px;border-radius:26px;overflow:hidden;background:#fff;box-shadow:0 40px 90px rgba(18,48,74,.25)}
#web div{height:52px;background:#12304A;color:#fff;font-size:28px;line-height:52px;padding-left:28px}#web img{width:800px;display:block}
#tel-app{right:60px;top:250px;width:330px;height:704px;border-radius:54px;border-width:11px}#tel-app img{width:308px;height:667px}
.nota{font:800 250px/1 Titulos;letter-spacing:-.04em;white-space:nowrap}.mal{color:#B8391D}.bien{color:#00655F}
#cifras{position:absolute;left:100px;right:100px;bottom:64px;display:flex;gap:40px;justify-content:space-between;list-style:none;background:#fff;border-radius:36px;padding:34px 50px;box-shadow:0 20px 60px rgba(18,48,74,.14)}#cifras li{display:flex;flex-direction:column}
#cifras b{font:800 92px/1 Titulos;color:#00655F}#cifras span{font-size:34px;margin-top:8px;max-width:330px}
#paso{white-space:nowrap;font-size:92px}#logo{width:190px;border-radius:44px;display:block;margin-bottom:38px}.url{font-size:56px;color:#00655F}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
<canvas id="mundo" width="1920" height="1080" data-layout-allow-overlap></canvas>
${en("gancho", `<div class="izq"><h1>${t("Una dosis olvidada parece poca cosa", "One missed dose seems like nothing")}</h1></div>`)}
${en("app", `<div class="izq" style="width:760px"><h1>MediFácil</h1><p>${t("Recuerda cada toma. En la web y en Android, sin cuenta y sin internet.", "Every dose, on time. On the web and on Android, with no account and no internet.")}</p></div>
<div id="web"><div>medifacil-teal.vercel.app</div><img src="assets/${L}-web.png" alt=""></div><div class="telefono" id="tel-app"><img src="assets/${L}-telefono.png" alt=""></div>`)}
${en("voz", `<div class="izq"><h2>${t("Háblale. Repite, y espera tu sí", "Talk to it. It repeats, and waits for your yes")}</h2></div>`)}
${telefono("voz", "voz")}
${en("pastilla", `<div class="izq"><h2>${t("Encuentra una pastilla por su código", "Find a pill by its code")}</h2><p>${t("Con foto oficial, y siempre con la misma advertencia: pregunta a tu farmacéutico.", "With an official photo, and always the same warning: ask your pharmacist.")}</p></div>`)}
${telefono("pastilla", "pastilla")}
${en("romper", `<div class="arriba"><h1>${t("¿Se puede confiar en ella? La rompimos a propósito", "Can you trust it? We broke it on purpose")}</h1></div>`)}
${en("cien", `<div class="arriba"><div class="nota" id="n100">100/100</div><h2 id="paso" class="mal" style="margin-top:14px">${t(`y dejó pasar ${v1.total - v1.detectados} de ${v1.total} fallos graves`, `and ${v1.total - v1.detectados} of ${v1.total} serious faults got through`)}</h2></div>`)}
${en("puerta", `<div class="arriba"><h2 class="bien">${t(`La puerta nueva rechaza ${hoy.detectados} de ${hoy.total}`, `The new gate rejects ${hoy.detectados} of ${hoy.total}`)}</h2></div>
<ul id="cifras">${dato(puerta.modelo.length, t("medidas ISO/IEC 25010", "ISO/IEC 25010 measures"))}${dato(puerta.requisitos.length, t("requisitos con prueba", "requirements with tests"))}${dato(puerta.unitarias.total + puerta.e2e.corridas[0].total, t("pruebas automáticas", "automated tests"))}${dato(puerta.mutacion.total.toLocaleString("en-US").replace(",", t(" ", ",")), t("defectos inyectados", "injected defects"))}${dato(3, t("sistemas en GitHub Actions", "systems on GitHub Actions"))}</ul>`)}
${en("cierre", `<div class="izq" style="width:1050px"><img id="logo" src="assets/icono.png" alt=""><h1>MediFácil</h1><p style="font-size:52px;max-width:960px">${t("Cada dosis a tiempo, con calidad que se puede comprobar.", "Every dose on time, with quality you can check.")}</p><p class="url">medifacil-teal.vercel.app</p></div>`)}
${ESCENAS.map(([id, n]) => `<audio id="voz-${n}" src="assets/voz/${L}-${n}.wav" data-start="${(E[id].inicio + 0.25).toFixed(2)}" data-duration="${voz[n]}" data-track-index="4" data-volume="1"></audio>`).join("\n")}
<audio id="musica" src="assets/musica.m4a" data-start="0" data-duration="${TOTAL}" data-track-index="5" data-volume="0.16"></audio>
${sonido("a", "whoosh-short", E.app.inicio, 0.25)}
${sonido("bb", "pop", E.voz.inicio + 0.75, 0.3)}
${sonido("ccc", "chime", E.voz.inicio + 6, 0.3)}
${sonido("d", "impact-bass-1", E.romper.inicio + 0.2, 0.35)}
${sonido("ee", "error", E.cien.inicio + E.cien.dura * 0.55, 0.22)}
${sonido("fff", "chime", E.cierre.inicio + 0.3, 0.3)}
</div>
<script>
const E=${JSON.stringify(E)}, tl=gsap.timeline({paused:true});
const entra=(sel,id,o={},d=0.1)=>tl.fromTo(sel,{opacity:0,y:50,...o},{opacity:1,x:0,y:0,scale:1,duration:.6,ease:"power3.out"},E[id].inicio+d);
const sale=(sel,id)=>tl.to(sel,{opacity:0,duration:.25,ease:"power1.in"},E[id].inicio+E[id].dura-.27);
for(const id of Object.keys(E)){const h=document.querySelectorAll("#"+id+" h1,#"+id+" h2,#"+id+" .nota");h.forEach((x,i)=>entra(x,id,{},.08+i*.12));if(id!=="cierre")sale(h,id);}
for(const id of ["app","pastilla","cierre"]){entra("#"+id+" p",id,{},.4);if(id!=="cierre")sale("#"+id+" p",id);}
entra("#web","app",{y:0,x:180},.15);entra("#tel-app","app",{y:260},.45);sale("#web,#tel-app","app");
entra("#tel-voz","voz",{y:420},0);sale("#tel-voz","voz");entra("#tel-pastilla","pastilla",{y:0,x:0,scale:.94},0);sale("#tel-pastilla","pastilla");
entra("#cifras","puerta",{y:120},.6);sale("#cifras","puerta");tl.fromTo("#cifras li",{opacity:0,y:40},{opacity:1,y:0,duration:.5,stagger:.35,ease:"power3.out"},E.puerta.inicio+1);
entra("#logo","cierre",{scale:.6},0);
tl.to({},{duration:.01},${TOTAL - 0.01});
window.__timelines=window.__timelines||{};window.__timelines["main"]=tl;tl.seek(0);
</script>
<script type="module">
import * as THREE from "three";
const E=${JSON.stringify(E)}, V1=${JSON.stringify(v1.resultados.map((r) => r.detectado))};
const r=new THREE.WebGLRenderer({canvas:document.getElementById("mundo"),antialias:true,preserveDrawingBuffer:true});
r.setSize(1920,1080,false);r.shadowMap.enabled=true;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
const s=new THREE.Scene();s.background=new THREE.Color("#DDF1EE");s.fog=new THREE.Fog("#DDF1EE",16,34);
const cam=new THREE.PerspectiveCamera(34,1920/1080,.1,80);
s.add(new THREE.HemisphereLight("#ffffff","#9fd3cc",2.1));
const sol=new THREE.DirectionalLight("#ffffff",2.6);sol.position.set(-5,10,7);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);Object.assign(sol.shadow.camera,{left:-14,right:14,top:10,bottom:-10});sol.shadow.radius=6;s.add(sol);
const suelo=new THREE.Mesh(new THREE.PlaneGeometry(120,60),new THREE.MeshStandardMaterial({color:"#CFEBE7",roughness:.9}));suelo.rotation.x=-Math.PI/2;suelo.receiveShadow=true;s.add(suelo);
const mat=(c)=>new THREE.MeshPhysicalMaterial({color:c,roughness:.28,clearcoat:.8,clearcoatRoughness:.2});
const media=new THREE.SphereGeometry(.5,40,24,0,Math.PI*2,0,Math.PI/2), tubo=new THREE.CylinderGeometry(.5,.5,.75,40,1,true);
function capsula(a,b){const g=new THREE.Group();for(const [c,k] of [[a,1],[b,-1]]){const m=mat(c),cil=new THREE.Mesh(tubo,m),tapa=new THREE.Mesh(media,m);cil.position.y=k*.375;tapa.position.y=k*.75;if(k<0)tapa.rotation.x=Math.PI;cil.castShadow=tapa.castShadow=true;g.add(cil,tapa);}s.add(g);return g;}
const heroe=capsula("#00766F","#ffffff");
const fila=V1.map(()=>{const g=capsula("#FF7A66","#12304A");g.scale.setScalar(.62);return g;});
const portal=new THREE.Group(), metal=mat("#12304A");for(const x of [-1.5,1.5]){const p=new THREE.Mesh(new THREE.BoxGeometry(.42,3.6,.6),metal);p.position.set(0,1.8,x);p.castShadow=true;portal.add(p);}
const dintel=new THREE.Mesh(new THREE.BoxGeometry(.5,.42,3.5),metal);dintel.position.y=3.7;dintel.castShadow=true;portal.add(dintel);
const luz=new THREE.Mesh(new THREE.BoxGeometry(.12,3.2,2.6),new THREE.MeshStandardMaterial({color:"#00A396",transparent:true,opacity:.28}));luz.position.y=1.75;portal.add(luz);s.add(portal);
const cl=(x)=>Math.min(1,Math.max(0,x)), su=(x)=>{x=cl(x);return x*x*(3-2*x);}, dentro=(t,e)=>t>=e.inicio&&t<e.inicio+e.dura;
function pinta(t){
  heroe.visible=false;portal.visible=false;fila.forEach(c=>{c.visible=false;});
  cam.position.set(0,2.6,11);cam.lookAt(0,1.3,0);
  if(dentro(t,E.gancho)){const k=t-E.gancho.inicio,c=1-Math.pow(1-cl(k/1.1),3),b=Math.abs(Math.sin(cl((k-1.1)/1)*Math.PI*2))*.5*(1-cl((k-1.1)/1));
    heroe.visible=true;heroe.scale.setScalar(1.35);heroe.position.set(3.2+su(k/6)*.6,6.5-c*5.8+b,0);heroe.rotation.set(0,.5-k*.16,1.57*su(k/1.1));}
  else if(dentro(t,E.cierre)){const k=t-E.cierre.inicio;heroe.visible=true;heroe.scale.setScalar(1.75);heroe.position.set(3.6,2+Math.sin(k*1.4)*.12,0);heroe.rotation.set(.2,k*.55,.55);}
  else if(dentro(t,E.romper)){const k=t-E.romper.inicio;fila.forEach((c,i)=>{const q=k-.35-i*.14;if(q<0)return;c.visible=true;const y=Math.max(.32,7-9.8*q*q);c.position.set(-5.4+(i%7)*1.8,y,i<7?-.6:1.7);c.rotation.set(1.57,0,(i*1.7)+su(q)*2);});}
  else{const viejo=dentro(t,E.cien);if(!viejo&&!dentro(t,E.puerta))return r.render(s,cam);
    const e=viejo?E.cien:E.puerta,k=t-e.inicio;portal.visible=true;cam.position.set(-9+su(k/e.dura)*2,5.2,17);cam.lookAt(0,viejo?4.1:.9,0);
    luz.material.color.set(viejo?"#8FA7AE":"#00A396");
    fila.forEach((c,i)=>{const q=k-i*(viejo?.2:.3)+.8;if(q<0)return;c.visible=true;const x=-9+q*4.2,pasa=viejo&&!V1[i];
      if(pasa||x<-.7){c.position.set(x,.32,0);c.rotation.set(1.57,0,-1.57-x*1.2);if(x>14)c.visible=false;}
      else{const w=(x+.7)/4.2;const y=.32+5.2*w-6.5*w*w;c.position.set(-.7-3.2*w,Math.max(.32,y),(i%2?1:-1)*3.1*Math.min(w,1.2));c.rotation.set(1.57+Math.min(w,1)*6,0,w*4);if(w>1.6)c.visible=w<2.2;}
    });}
  r.render(s,cam);
}
window.addEventListener("hf-seek",(ev)=>pinta(ev.detail.time));pinta(0);
</script></body></html>`;
fs.writeFileSync(path.join(AQUI, "index.html"), html);
console.log(L, TOTAL, "s", ESCENAS.map(([id]) => `${id} ${E[id].inicio}`).join(", "));
