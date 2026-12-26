// Regression tests for manual storefront state. Run: node --test tests/horarios.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function between(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j);}
function fixture(){
 const original={};for(let d=0;d<7;d++)original[d]={nombre:'Dia'+d,o:d===0||d===6?[13,0]:[15,30],c:[23,0]};
 let remote=structuredClone(original),lastMsg='',fail=false,time=new Date(2026,11,26,9,0);
 const elements=new Map();
 function element(id){if(!elements.has(id))elements.set(id,{innerText:'',innerHTML:'',disabled:false,value:'',attributes:{},setAttribute(k,v){this.attributes[k]=v;}});return elements.get(id);}
 const ctx=vm.createContext({HORARIOS:structuredClone(original),testMode:false,document:{getElementById:element},localStorage:{setItem(){}},getPanamaDate:()=>time,minutosDelDia:d=>d.getHours()*60+d.getMinutes(),actualizarFooterHorarios(){},startCountdown(){},stopCountdown(){},setAdminMsg:(id,msg)=>lastMsg=msg,structuredClone,Date,CONFIG_REST_URL:'https://test.example?select=key,value',SUPABASE_ANON_KEY:'test',fetch:async()=>({ok:true,json:async()=>[{key:'horarios',value:structuredClone(remote)}]}),guardarConfigEnSupabase:async(key,h)=>{assert.equal(key,'horarios');if(fail)throw Error('Simulated failure');remote=structuredClone(h);}});
 vm.runInContext(between("function modoAtencion(","let countdownInterval"),ctx);
 vm.runInContext(between("let guardandoAtencion=false;","async function cargarConfig()"),ctx);
 vm.runInContext(between("function guardarHorarios()","function actualizarFooterHorarios()"),ctx);
 ctx.checkSchedule();
 return {ctx,original,element,get remote(){return remote;},get message(){return lastMsg;},setTime(h,m){time=new Date(2026,11,26,h,m);},setFail(){fail=true;}};
}
test('auto mode follows normal opening and closing',()=>{const f=fixture();assert.equal(f.ctx.modoAtencion(),'auto');for(const [h,m,expected] of [[12,59,false],[13,0,true],[22,59,true],[23,0,false]]){f.setTime(h,m);f.ctx.checkSchedule();assert.equal(f.element('btnEnviar').disabled,!expected);} });
test('manual open and close override schedule; auto resumes without changing hours',async()=>{const f=fixture();f.setTime(9,0);await f.ctx.guardarModoAtencion('abierto');assert.equal(f.element('btnEnviar').disabled,false);assert.equal(f.remote.modo_atencion,'abierto');assert.match(f.message,/verificado/);f.setTime(15,0);await f.ctx.guardarModoAtencion('cerrado');assert.equal(f.element('btnEnviar').disabled,true);assert.equal(f.element('nextOpen').innerText,'Cierre temporal');for(let d=0;d<7;d++)assert.deepEqual(f.remote[d],f.original[d]);await f.ctx.guardarModoAtencion('auto');assert.equal(f.element('btnEnviar').disabled,false);assert.equal(f.remote.modo_atencion,'auto');});
test('manual close also takes precedence over local test mode',async()=>{const f=fixture();f.ctx.testMode=true;await f.ctx.guardarModoAtencion('cerrado');assert.equal(f.element('btnEnviar').disabled,true);});
test('failed save leaves business unchanged and reports error',async()=>{const f=fixture();f.setFail();await f.ctx.guardarModoAtencion('abierto');assert.equal(f.remote.modo_atencion,undefined);assert.equal(f.element('btnEnviar').disabled,true);assert.match(f.message,/Simulated failure/);});
test('regular hours edit preserves manual override',async()=>{const f=fixture();await f.ctx.guardarModoAtencion('cerrado');for(let d=0;d<7;d++){const o=f.original[d].o;f.element('hor-abre-'+d).value=String(o[0]).padStart(2,'0')+':'+String(o[1]).padStart(2,'0');f.element('hor-cierra-'+d).value='23:00';}f.element('hor-abre-6').value='10:00';await f.ctx.guardarHorarios();assert.equal(f.remote.modo_atencion,'cerrado');assert.deepEqual(f.remote[6].o,[10,0]);assert.equal(f.element('btnEnviar').disabled,true);});
test('unrecognized mode falls back to automatic',()=>{const f=fixture();f.ctx.HORARIOS.modo_atencion='invalid';assert.equal(f.ctx.modoAtencion(),'auto');});
test('remote refresh updates existing page without reload',async()=>{const f=fixture();await f.ctx.guardarModoAtencion('abierto');assert.equal(f.element('btnEnviar').disabled,false);f.ctx.HORARIOS.modo_atencion='cerrado';f.ctx.checkSchedule();assert.equal(f.element('btnEnviar').disabled,true);await f.ctx.refrescarHorario();assert.equal(f.element('btnEnviar').disabled,false);});
