(function(g){
const num=s=>{s=String(s??'').replace(/[R$\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const v=parseFloat(s);return isFinite(v)?v:0};
const ceil10=v=>Math.ceil(v*10-1e-6)/10;
const TOKEN=/(?<![\w.,\/-])(?:R\$\s?)?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,4})?(?![\w\/-]|[.,]\d)/g;
/* Um item é uma linha em que quantidade x preço unitário = total */
function parseLine(line){
  const t=[...line.matchAll(TOKEN)].map(m=>({raw:m[0],v:num(m[0]),i:m.index,dec:m[0].includes(',')}));
  for(let k=2;k<t.length;k++){if(!t[k].dec)continue;
    for(let j=k-1;j>0;j--){if(!t[j].dec)continue;
      for(let i=j-1;i>=0;i--){const q=t[i].v,u=t[j].v,tot=t[k].v;
        if(q>0&&u>0&&q<1e6&&Math.abs(q*u-tot)<=Math.max(.02,tot*.002)){
          let nome=line.slice(0,t[i].i).replace(/\b\d{8}\b.*$/,'').replace(/^\s*\d{1,14}[\s.\-|]+(?=\D)/,'')
            .replace(/[\s|\-]+(UN|UND|PC|PÇ|CX|SC|SACO|MT|M|M2|M²|M3|KG|LT|L|RL|GL|BR|MIL|PCT|JG|PAR)\.?\s*$/i,'').replace(/[|\s]+$/,'').trim();
          if(!/[A-Za-zÀ-ú]{2}/.test(nome)){nome=line.slice(t[k].i+t[k].raw.length).trim()||'Item sem nome'}
          return{nome,qtd:q,unit:u,fator:1}}}}}
  return null}
function parseText(text){const itens=[],sobras=[];for(const l of text.split('\n')){const s=l.trim();if(!s)continue;const it=parseLine(s);
  if(it)itens.push(it);else if(/\d+,\d{2}/.test(s)&&/[A-Za-z]{3}/.test(s))sobras.push(s)}return{itens,sobras}}
/* custo por unidade de venda e preços */
function calcular(ped,cfg){
  const linhas=ped.itens.map(i=>i.qtd*i.unit),total=linhas.reduce((a,b)=>a+b,0);
  return ped.itens.map((i,n)=>{const linha=linhas[n],parte=total?linha/total:0;
    const rateio=(ped.frete+ped.extra)*parte,difal=i.st?0:(linha+(i.adic||0))*ped.difal/100,qv=i.qtd*(i.fator||1);
    const custo=qv>0?(linha+(i.adic||0)+rateio+difal)/qv:0;
    const margem=i.margem??cfg.margem,cheio=i.preco??ceil10(custo*(1+margem/100));
    const vista=ceil10(cheio*(1-cfg.descVista/100)),debito=ceil10(cheio*(1-cfg.descDebito/100));
    const sobra=p=>custo?(p/custo-1)*100:0;
    return{custo,difalUn:qv?difal/qv:0,rateioUn:qv?(rateio+(i.adic||0))/qv:0,margem,cheio,vista,debito,sobraCheio:sobra(cheio),sobraVista:sobra(vista),sobraDebito:sobra(debito)}})}
g.Core={num,ceil10,parseLine,parseText,calcular};
})(typeof window!=='undefined'?window:globalThis);
