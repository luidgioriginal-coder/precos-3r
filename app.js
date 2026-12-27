const $=id=>document.getElementById(id),{num,calcular,parseText}=Core;
const ler=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const gravar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{status('Não consegui salvar neste celular.')}};
let cfg={margem:40,descVista:5,descDebito:3,difalMG:6,...ler('cfg',{})};
const novo=()=>({uf:'SP',frete:0,extra:0,difal:0,itens:[],sobras:[]});
let ped=ler('pedido',novo()),hist=ler('hist',{});
const brl=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),br=v=>v?String(Math.round(v*10000)/10000).replace('.',','):'';
const chave=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const status=t=>$('status').textContent=t;
function el(tag,attrs={},...filhos){const e=document.createElement(tag);Object.assign(e,attrs);e.append(...filhos);return e}
const salvarRascunho=()=>gravar('pedido',ped);

function campo(rotulo,valor,aoMudar,extra={}){const i=el('input',{value:valor,inputMode:'decimal',...extra});i.addEventListener('input',()=>{aoMudar(i.value);atualizar()});return el('label',{},rotulo,i)}
function desenhar(){
  for(const k of['frete','extra','difal'])$(k).value=br(ped[k]);$('uf').value=ped.uf;
  $('itens').replaceChildren(...ped.itens.map((it,n)=>{
    const nome=el('input',{className:'nome',value:it.nome,ariaLabel:'Produto'});nome.addEventListener('input',()=>{it.nome=nome.value;atualizar()});
    const cheio=el('input',{className:'pc',inputMode:'decimal',ariaLabel:'Preço cheio'});
    cheio.addEventListener('input',()=>{it.preco=cheio.value.trim()?num(cheio.value):null;atualizar()});
    cheio.addEventListener('blur',()=>atualizar(true));
    const st=el('input',{type:'checkbox',checked:!!it.st});st.addEventListener('change',()=>{it.st=st.checked;atualizar()});
    const del=el('button',{textContent:'Remover'});del.onclick=()=>{ped.itens.splice(n,1);desenhar()};
    const bloco=(t,cls)=>el('div',{className:cls},el('small',{textContent:t}),el('b'),el('small',{className:'s'}));
    const c=el('div',{className:'cheio'},el('small',{textContent:'Crédito / fiado'}),cheio,el('small',{className:'s'}));
    return el('article',{className:'item'},nome,
      el('div',{className:'campos'},
        campo('Quantidade comprada',br(it.qtd),v=>it.qtd=num(v)),
        campo('Preço de compra (cada)',br(it.unit),v=>it.unit=num(v)),
        campo('Vem quantos em cada?',br(it.fator),v=>it.fator=num(v)||1),
        campo('Lucro (%)',it.margem==null?'':br(it.margem),v=>{it.margem=v.trim()?num(v):null;it.preco=null},{placeholder:br(cfg.margem)})),
      el('div',{className:'precos'},c,bloco('Pix / dinheiro','vista'),bloco('Débito','debito')),
      el('small',{className:'custo'}),el('div',{className:'avisos'}),
      el('div',{className:'linha'},el('label',{className:'chk'},st,'Já vem com ST'),del))}));
  $('sobrasBox').hidden=!ped.sobras.length;$('sobrasBox').querySelector('summary').textContent=`${ped.sobras.length} linha(s) com valores que não entendi: confira`;
  $('sobras').replaceChildren(...ped.sobras.map(s=>el('li',{textContent:s})));
  atualizar(true);
}
function atualizar(reescrever){
  const r=calcular(ped,cfg);$('fim').hidden=!ped.itens.length;
  [...$('itens').children].forEach((card,n)=>{const x=r[n],it=ped.itens[n],pc=card.querySelector('.pc');
    if(reescrever===true||document.activeElement!==pc)pc.value=x.cheio.toFixed(2).replace('.',',');
    card.querySelector('.cheio .s').textContent=`sobra ${x.sobraCheio.toFixed(0)}%`;
    for(const[c,v,s]of[['vista',x.vista,x.sobraVista],['debito',x.debito,x.sobraDebito]]){const d=card.querySelector('.'+c);d.querySelector('b').textContent=brl(v);d.querySelector('.s').textContent=`sobra ${s.toFixed(0)}%`}
    card.querySelector('.custo').textContent=`Custo de cada unidade: ${brl(x.custo)}`+(x.rateioUn?` · frete/impostos ${brl(x.rateioUn)}`:'')+(x.difalUn?` · DIFAL ${brl(x.difalUn)}`:'');
    const av=[],h=hist[chave(it.nome)];
    if(h&&x.custo>h[0].custo+.005)av.push(`O custo subiu: era ${brl(h[0].custo)} em ${h[0].data}.`);
    else if(h&&x.custo<h[0].custo-.005)av.push(`O custo caiu: era ${brl(h[0].custo)} em ${h[0].data}.`);
    if(x.cheio<x.custo*(1+cfg.margem/100)-.001)av.push(`Este preço está abaixo dos ${br(cfg.margem)}% de lucro.`);
    card.querySelector('.avisos').replaceChildren(...av.map(t=>el('div',{className:'aviso',textContent:t})))});
  salvarRascunho();
}
const difalDe=uf=>uf==='MG'?cfg.difalMG:0;
$('uf').onchange=e=>{ped.uf=e.target.value;ped.difal=difalDe(ped.uf);$('difal').value=br(ped.difal);if(ped.uf==='OU')status('Informe o DIFAL deste estado.');atualizar()};
for(const k of['frete','extra','difal'])$(k).addEventListener('input',e=>{ped[k]=num(e.target.value);atualizar()});
$('manual').onclick=()=>{ped.itens.push({nome:'',qtd:1,unit:0,fator:1});desenhar();$('itens').lastElementChild.querySelector('.nome').focus()};
$('limpar').onclick=()=>{if(confirm('Apagar este pedido da tela? Os preços salvos continuam.')){ped=novo();status('');desenhar()}};

/* ---------- leitura de arquivos ---------- */
const carregarScript=src=>new Promise((ok,erro)=>document.head.append(el('script',{src,onload:ok,onerror:erro})));
const base=new URL('lib/',location.href).href;
async function ocr(fonte){
  if(!window.Tesseract)await carregarScript('lib/tesseract.min.js');
  const w=await Tesseract.createWorker('por',1,{workerPath:base+'worker.min.js',corePath:base.slice(0,-1),langPath:base.slice(0,-1),
    logger:m=>{if(m.status==='recognizing text')status(`Lendo a imagem… ${Math.round(m.progress*100)}%`)}});
  try{await w.setParameters({preserve_interword_spaces:'1',tessedit_pageseg_mode:'6'});return(await w.recognize(fonte)).data.text}finally{await w.terminate()}
}
async function textoPDF(arq){
  if(!window.pdfjsLib)await carregarScript('lib/pdf.min.js');
  pdfjsLib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.js';
  const pdf=await pdfjsLib.getDocument({data:await arq.arrayBuffer(),isEvalSupported:false}).promise;let out='';
  for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p),itens=(await page.getTextContent()).items.filter(i=>i.str.trim());
    if(!itens.length){const vp=page.getViewport({scale:2.5}),cv=el('canvas',{width:vp.width,height:vp.height});await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;out+=await ocr(cv)+'\n';continue}
    const linhas=[];for(const i of itens.sort((a,b)=>b.transform[5]-a.transform[5])){const y=i.transform[5];let l=linhas.find(l=>Math.abs(l.y-y)<3);if(!l)linhas.push(l={y,c:[]});l.c.push(i)}
    out+=linhas.map(l=>l.c.sort((a,b)=>a.transform[4]-b.transform[4]).map(i=>i.str).join('  ')).join('\n')+'\n'}
  return out;
}
function lerXML(txt){
  const d=new DOMParser().parseFromString(txt,'application/xml'),v=(n,t)=>n?.getElementsByTagName(t)[0]?.textContent??'',f=(n,t)=>parseFloat(v(n,t))||0;
  const itens=[...d.getElementsByTagName('det')].map(det=>{const p=det.getElementsByTagName('prod')[0];
    return{nome:v(p,'xProd'),qtd:f(p,'qCom'),unit:f(p,'vUnCom'),fator:1,
      adic:f(p,'vFrete')+f(p,'vSeg')+f(p,'vOutro')-f(p,'vDesc')+f(det,'vIPI')+f(det,'vICMSST')+f(det,'vFCPST'),
      st:f(det,'vICMSST')>0||v(det,'CST')==='60'||v(det,'CSOSN')==='500'}});
  const uf=v(d.getElementsByTagName('emit')[0],'UF');return{itens,uf};
}
async function abrir(arq){
  if(!arq)return;status('Abrindo…');
  try{let res,ufNota;
    if(/\.xml$/i.test(arq.name)||arq.type.includes('xml')){const x=lerXML(await arq.text());res={itens:x.itens,sobras:[]};if(x.uf)ufNota=x.uf==='SP'||x.uf==='MG'?x.uf:'OU'}
    else{const txt=/\.pdf$/i.test(arq.name)||arq.type==='application/pdf'?await textoPDF(arq):await ocr(arq);res=parseText(txt)}
    if(ped.itens.length&&!confirm('Juntar com os itens que já estão na tela? (Cancelar = começar pedido novo)'))ped=novo()
    ped.itens.push(...res.itens);ped.sobras=res.sobras;if(ufNota){ped.uf=ufNota;ped.difal=difalDe(ufNota)}desenhar();
    status(res.itens.length?`${res.itens.length} item(ns) lido(s). Confira o estado do fornecedor, as quantidades e os preços.`:'Não achei itens. Tente uma foto mais reta e clara, ou digite.');
  }catch(e){console.error(e);status('Não consegui ler este arquivo. Tente outra foto ou digite os itens.')}
}
for(const id of['foto','arq'])$(id).onchange=e=>{abrir(e.target.files[0]);e.target.value=''};

/* ---------- salvar, compartilhar, histórico ---------- */
$('salvar').onclick=()=>{const r=calcular(ped,cfg),data=new Date().toLocaleDateString('pt-BR');let n=0;
  ped.itens.forEach((it,i)=>{if(!it.nome.trim()||!r[i].custo)return;const k=chave(it.nome);
    hist[k]=[{nome:it.nome.trim(),data,custo:r[i].custo,cheio:r[i].cheio,vista:r[i].vista,debito:r[i].debito},...(hist[k]||[])].slice(0,10);n++});
  gravar('hist',hist);atualizar();status(`${n} preço(s) salvo(s).`)};
$('enviar').onclick=async()=>{const r=calcular(ped,cfg),t=ped.itens.map((i,n)=>`${i.nome}\nCrédito/fiado ${brl(r[n].cheio)} | Débito ${brl(r[n].debito)} | Pix/dinheiro ${brl(r[n].vista)}`).join('\n\n');
  try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);status('Lista copiada.')}}catch{}};
$('imprimir').onclick=()=>print();
function listar(){const q=chave($('busca').value),l=Object.entries(hist).filter(([k])=>k.includes(q)).sort();
  $('lista').replaceChildren(...(l.length?l.map(([k,h])=>{const u=h[0],del=el('button',{textContent:'Apagar'});
    del.onclick=()=>{if(confirm(`Apagar ${u.nome}?`)){delete hist[k];gravar('hist',hist);listar()}};
    return el('article',{className:'item'},el('strong',{textContent:u.nome}),el('div',{textContent:`Crédito/fiado ${brl(u.cheio)} · Débito ${brl(u.debito)} · Pix ${brl(u.vista)}`}),
      el('div',{className:'linha'},el('small',{textContent:`Custo ${brl(u.custo)} em ${u.data}`+(h[1]?` · antes ${brl(h[1].custo)}`:'')}),del))}):[el('p',{textContent:'Nenhum preço salvo ainda.'})]))}
$('busca').oninput=listar;
$('exportar').onclick=()=>{const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify({hist,cfg})],{type:'application/json'})),download:'precos-3r.json'});a.click()};
$('importar').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());
  for(const[k,h]of Object.entries(d.hist)){if(!Array.isArray(h)||!h.every(x=>typeof x.nome==='string'&&[x.custo,x.cheio,x.vista,x.debito].every(Number.isFinite)))continue;hist[k]=h}
  gravar('hist',hist);listar();alert('Cópia importada.')}catch{alert('Arquivo inválido.')}e.target.value=''};
for(const k of['margem','descVista','descDebito','difalMG']){$(k).value=br(cfg[k])||'0';$(k).addEventListener('input',e=>{cfg[k]=num(e.target.value);gravar('cfg',cfg);if(k==='difalMG'&&ped.uf==='MG')ped.difal=cfg[k];desenhar()})}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));
  for(const s of['calc','hist','cfg'])$(s).hidden=s!==b.dataset.t;if(b.dataset.t==='hist')listar()});
desenhar();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
