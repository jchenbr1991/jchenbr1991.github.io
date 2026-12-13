(()=>{
'use strict';
const box=document.getElementById('comments');
if(!box)return;
const $=s=>box.querySelector(s);
const form=$('form'), send=$('button.primary'), nick=form.elements.nickname, body=form.elements.body;
const reply=$('.replying'),feedback=$('.feedback'), status=$('#cj-status'),list=$('#cj-list'), refresh=$('#cj-refresh'),more=$('#cj-more');
const slug=location.pathname.split('/').pop().replace(/\.html$/,'');
const url='https://chenjing-comments.juicyode5.chatgpt.site/comments?post='+encodeURIComponent(slug);
let rows=[], parent=null, busy=false, lastRequest=null, serial=0;
const storage={get(k){try{return localStorage.getItem('cj-comments:'+k)}catch{}},set(k,v){try{localStorage.setItem('cj-comments:'+k,v)}catch{}}};
const ownership=id=>slug+':'+id;
function display(text,bad=false){feedback.textContent=text;feedback.classList.toggle('error',bad)}
async function call(data,before){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);
 try{
  const res=await fetch(url+(before?'&before='+before:''),{method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal,cache:'no-store'});
  const obj=await res.json();
  if(!res.ok)throw new Error(obj.error||'请求未完成。');
  return obj
 }catch(e){if(e.name==='Error')throw e;throw new Error('未能连接留言服务，请稍后重试。')}
 finally{clearTimeout(timer)}
}
function target(row){
 parent=row?.id??null;reply.hidden=!row;
 reply.querySelector('span').textContent=row?'回复 '+row.nickname:'';
 send.textContent=row?'发表回复':'发表留言';
}
function el(tag,text,cls,container){const e=document.createElement(tag);e.textContent=text;e.className=cls;container.append(e);return e}
function render(){
 list.replaceChildren();
 const byId=new Map(rows.map(r=>[r.id,r])),roots=new Map();
 for(const r of rows){
  let top=r;
  while(top.parent&&top.parent<top.id&&byId.has(top.parent))top=byId.get(top.parent);
  if(!roots.has(top.id))roots.set(top.id,[]);
  if(top!==r)roots.get(top.id).push(r)
 }
 function show(r,node){
  const card=el('div','','message',node);card.id='comment-'+r.id;
  const meta=el('div','','row',card);
  el('span',r.nickname,'author',meta);
  const time=new Date(r.created);
  el('time',time.toLocaleString('zh-CN',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}),'',meta).dateTime=time.toISOString();
  if(r.parent)el('div','回复 '+(byId.get(r.parent)?.nickname||'较早的留言'),'note',card);
  el('div',r.body,'body',card);
  const acts=el('div','','actions',card);
  el('button','回复','',acts).onclick=()=>{if(busy)return;target(r);display('');form.scrollIntoView({block:'center'});body.focus({preventScroll:true})};
  const key=storage.get(ownership(r.id));
  if(key){
   const del=el('button','撤回','',acts);
   del.onclick=async()=>{
    if(busy||!confirm('撤回这条留言？已有回复会保留。'))return;
    del.disabled=true;
    try{await call({action:'remove',id:r.id,key});storage.set(ownership(r.id),'');if(r.id===parent)target(null);rows=rows.filter(x=>x.id!==r.id);render();await load()}
    catch(e){del.disabled=false;el('span',e.message,'note error',acts)}
   }
  }
  return card
 }
 for(const [id,children] of roots){const root=show(byId.get(id),list);for(const r of children.reverse())show(r,root)}
}
async function load(older=false){
 const req=++serial;
 refresh.disabled=more.disabled=true;status.textContent='正在读取留言…';
 try{
  const data=await call(null,older?rows.at(-1)?.id:null);
  if(req!==serial)return;
  if(!Array.isArray(data.items))throw Error();
  rows=older?rows.concat(data.items):data.items;
  $('#cj-total').textContent=data.count?'· '+data.count:'';
  more.hidden=!data.more;render();
  status.textContent=rows.length?'':'还没有留言。';
  if(!older&&/^#comment-\d+$/.test(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView();
 }catch{if(req===serial)status.textContent='留言暂时无法加载，请点击「刷新留言」重试。'}
 finally{if(req===serial)refresh.disabled=more.disabled=false}
}
form.onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 const data={nickname:nick.value.trim(),body:body.value.trim(),parent,website:form.elements.website.value};
 if(!data.nickname||!data.body)return display('请填写昵称和留言。',true);
 const content=JSON.stringify(data);
 if(lastRequest?.content!==content)lastRequest={content,key:Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('')};
 const key=lastRequest.key;
 busy=send.disabled=nick.disabled=body.disabled=true;send.textContent='发表中…';display('');
 try{
  const r=await call({...data,key});
  if(!r.id)throw Error('尚未确认发表，请重试。');
  storage.set('name',data.nickname);storage.set(ownership(r.id),key);
  body.value='';target(null);lastRequest=null;display('已发表。');await load()
 }catch(e){display(e.message,true)}
 finally{busy=send.disabled=nick.disabled=body.disabled=false;send.textContent=parent?'发表回复':'发表留言'}
};
nick.value=storage.get('name')||'';
reply.querySelector('button').onclick=()=>{if(!busy)target(null)};
more.onclick=()=>load(true);refresh.onclick=()=>load();form.hidden=false;load()
})();