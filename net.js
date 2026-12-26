// Verbindung ohne eigenen Server: Alle mit demselben Raumcode (#code im Link) spielen zusammen.
// Wer zuerst da ist, hält die Raumkennung und reicht die Nachrichten weiter.
// Geht dieser Spieler, übernimmt automatisch einer der anderen.
{
const ABC='abcdefghjkmnpqrstuvwxyz23456789', MAX=16;
const rnd=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>ABC[b%ABC.length]).join('');
const read=()=>/^[a-z0-9]{4,12}$/.test(location.hash.slice(1))?location.hash.slice(1):'';
let code=read();if(!code){code=rnd(6);history.replaceState(null,'','#'+code)}
addEventListener('hashchange',()=>{const c=read();if(c&&c!==code)location.reload()});

const HOST='flappy-aic-'+code, id=rnd(12), all=new Map(), onConn=new Set();
let mine={}, peer=null, up=null, role='', links=new Map(), timer=0, gen=0;
const put=(p,s,same)=>all.set(p,{peer:p,by:null,isMe:same,sameTab:same,kind:'viewer',guest:false,presence:s,updatedAt:Date.now()});
put(id,{},true);
const say=(c,m)=>{try{if(c.open&&(c.dataChannel?.bufferedAmount??0)<65536)c.send(m)}catch{}};
const cast=(m,not)=>{for(const c of links.values())if(c!==not)say(c,m)};
const state=on=>onConn.forEach(f=>f(on));
const okId=x=>typeof x==='string'&&/^[a-z0-9]{12}$/.test(x)&&x!==id;
const okState=s=>s&&typeof s==='object'&&!Array.isArray(s)&&JSON.stringify(s).length<1000;
const others=()=>[...all.keys()].filter(k=>k!==id);

function again(ms){clearTimeout(timer);const g=++gen;up=null;role='';links.forEach(c=>c.close());links.clear();const p=peer;peer=null;try{p?.destroy()}catch{}
  state(false);timer=setTimeout(()=>g===gen&&claim(),ms)}
// Erst versuchen, den Raum zu eröffnen; ist er vergeben, beitreten.
function claim(){
  const g=++gen,p=peer=new Peer(HOST,{debug:0});
  p.on('open',()=>{if(g!==gen)return;role='host';others().forEach(k=>all.delete(k));state(true)});
  p.on('connection',c=>{if(g!==gen||links.size>=MAX-1)return c.close();let who='';
    c.on('open',()=>{for(const q of all.values())say(c,{p:q.peer,s:q.presence})});
    c.on('data',m=>{if(g!==gen||!m||!okId(m.p)||!okState(m.s))return;
      if(!who){if(links.has(m.p))links.get(m.p).close();who=m.p;links.set(who,c)}
      if(m.p!==who)return;put(who,m.s,false);cast({p:who,s:m.s},c)});
    const bye=()=>{if(who&&links.get(who)===c){links.delete(who);all.delete(who);cast({bye:who})}};
    c.on('close',bye);c.on('error',bye);
    c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')bye()})});
  p.on('disconnected',()=>{if(g===gen&&role==='host')setTimeout(()=>{if(g===gen&&!p.destroyed&&p.disconnected)p.reconnect()},1500)});
  p.on('error',e=>{if(g!==gen)return;if(e.type==='unavailable-id'){if(role!=='host'){p.destroy();join()}}else if(role!=='host')again(2500)});
}
function join(){
  const g=++gen,p=peer=new Peer({debug:0});let last=Date.now(),opened=false;
  const lost=()=>{if(g!==gen)return;others().forEach(k=>all.delete(k));again(300+Math.random()*1200)};
  const giveUp=setTimeout(()=>{if(!opened)lost()},12000);
  p.on('open',()=>{if(g!==gen)return;const c=p.connect(HOST,{reliable:true,serialization:'json'});
    c.on('open',()=>{if(g!==gen)return;opened=true;clearTimeout(giveUp);role='guest';up=c;last=Date.now();say(c,{p:id,s:mine});state(true)});
    c.on('data',m=>{if(g!==gen||!m)return;last=Date.now();if(okId(m.bye))all.delete(m.bye);else if(okId(m.p)&&okState(m.s))put(m.p,m.s,false)});
    c.on('close',lost);c.on('error',lost);c.on('iceStateChanged',s=>{if(s==='failed')lost()})});
  p.on('error',()=>{if(!opened)lost()});
  const watch=setInterval(()=>{if(g!==gen)return clearInterval(watch);if(opened&&Date.now()-last>5500)lost()},1500);
}
// Lebenszeichen, damit stille Abbrüche auffallen.
setInterval(()=>{const m={p:id,s:mine};if(role==='host'){cast(m);for(const [k,c] of links)if(Date.now()-(all.get(k)?.updatedAt??0)>5500){c.close();links.delete(k);all.delete(k);cast({bye:k})}}else if(up)say(up,m)},2000);
addEventListener('pagehide',()=>{try{peer?.destroy()}catch{}});
addEventListener('pageshow',e=>{if(e.persisted)again(100)});

window.flappyNet={code,get role(){return role},room:{
  peers:()=>[...all.values()], onPeers(){},
  onConnection(f){onConn.add(f);if(role)f(true)},
  async presence(s){mine={...mine,...s};put(id,mine,true);const m={p:id,s:mine};if(role==='host')cast(m);else if(up)say(up,m)}
}};
claim();
}
