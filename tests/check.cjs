const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../src/data.js');
const {axes,profiles,questions,analyze}=require('../src/model.js');
assert.equal(questions.length,24);assert.equal(axes.length,8);assert.equal(profiles.length,12);
for(let i=0;i<8;i++)assert.equal(questions.filter(q=>q[0]===i).length,3);
for(const q of questions){assert.equal(q[2].length,4);assert.deepEqual([...q[3]].sort(),[0,1,3,4]);}
assert.throws(()=>analyze([]));assert.throws(()=>analyze(Array(24).fill(4)));
function route(p){const a=Array(24).fill(0);for(let k=0;k<8;k++){const ids=questions.map((q,i)=>q[0]===k?i:-1).filter(i=>i>=0);let best,dist=Infinity;for(let n=0;n<64;n++){const c=ids.map((_,j)=>n>>(2*j)&3),v=Math.round(c.reduce((s,x,j)=>s+questions[ids[j]][x===undefined?0:3][x],0)/12*100),d=Math.abs(v-p.v[k]);if(d<dist){dist=d;best=c;}}ids.forEach((i,j)=>a[i]=best[j]);}return a;}
for(const p of profiles)assert.equal(analyze(route(p)).ranking[0].p.id,p.id,p.name);
const scores=new Set();for(let n=0;n<1000;n++){const a=Array.from({length:24},()=>Math.floor(Math.random()*4)),r=analyze(a);assert.deepEqual(r,analyze(a));assert(r.values.every(x=>x>=0&&x<=100));assert(r.ranking.every(x=>x.score>=0&&x.score<=100));scores.add(r.ranking[0].score);}assert(scores.size>10);
let text='',nodes={},dialogs=0;
const root={set innerHTML(s){text=s;nodes={};for(const m of s.matchAll(/id="([^"]+)"/g))nodes['#'+m[1]]={};nodes.choices=Array.from(s.matchAll(/data-choice="(\d)"/g),m=>({dataset:{choice:m[1]}}));}};
const drawing=new Proxy({measureText(s){return{width:s.length*30};}},{get:(o,k)=>k in o?o[k]:()=>{}});
class Img{constructor(){this.naturalWidth=1448;this.naturalHeight=1086;}set src(s){this._src=s;queueMicrotask(()=>this.onload&&this.onload());}get src(){return this._src;}}
const ctx={console,queueMicrotask,Image:Img,window:{scrollTo(){}},document:{querySelector:s=>s==='#history-app'?root:nodes[s],querySelectorAll:()=>nodes.choices,body:{append(){}},createElement(t){return t==='canvas'?{getContext:()=>drawing,toDataURL:()=>'data:image/png;base64,test'}:{style:{},append(){},close(){},remove(){},showModal(){dialogs++;}};}}};
Object.defineProperty(ctx,'top',{value:{},configurable:false});vm.createContext(ctx);
const html=fs.readFileSync('index.html','utf8');for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],ctx);
assert(!html.includes('霍格莫德'));assert(!html.includes('HEART_MODEL'));nodes['#start'].onclick();
(async()=>{for(const p of profiles){const a=route(p);for(let i=0;i<24;i++){assert.equal(nodes.choices.length,4);nodes.choices[a[i]].onclick();nodes['#next'].onclick();}for(const label of ['人物原型匹配度','共同底色','八维能力结构','自画像','代价','三个小行动'])assert(text.includes(label));assert(text.includes(p.name));assert(!text.includes('undefined'));assert.equal((text.match(/class="answer-analysis"/g)||[]).length,3);await nodes['#save'].onclick();assert(!nodes['#status'].textContent);nodes['#edit'].onclick();assert(text.includes('24 / 24'));nodes['#next'].onclick();nodes['#restart'].onclick();}assert.equal(dialogs,12);console.log('PASS: 24 questions, 8 balanced axes, 12 reachable profiles, 1000 scoring checks, 12 report/edit/retest/PNG flows. DOM and canvas mocked.');})().catch(e=>{console.error(e);process.exitCode=1;});
