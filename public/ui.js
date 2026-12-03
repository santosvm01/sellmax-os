import {ico} from './icons.js';
import {allowedSteps,closed,fields,money,priority,roles,status,finalValue,spDate} from './domain.js';
export {ico};

export const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const ptDate = value => value ? new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value.length===10?value+'T15:00:00Z':value)) : '—';
export const ptTime = value => new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(new Date(value));
export const phone = value => value?.replace(/^(\d{2})(\d{4,5})(\d{4})$/,'($1) $2-$3')||'—';
export const initial = name => esc(name?.split(' · ')[0].split(/\s+/).slice(0,2).map(piece=>piece[0]).join('').toUpperCase());
export const logo = () => `<span class="logo"><img alt="" src="/icon.svg"> <span>Sellmax <em>OS</em></span></span>`;
export const badge = (code,label=status[code]) => `<span class="pill ${esc(code)}">${esc(label)}</span>`;
export const option = (value,label,selected='') => `<option value="${esc(value)}"${value===selected?' selected':''}>${esc(label)}</option>`;
export const options = (pairs,selected) => pairs.map(([value,label])=>option(value,label,selected)).join('');
export const btn = (label,action,icon='',kind='',attrs='') => `<button class="btn ${kind}" type="button" data-action="${action}" ${attrs}>${icon?ico(icon,17):''}${label}</button>`;
export const buttonLink = (label,href,icon='',kind='') => `<a class="btn ${kind}" href="${esc(href)}">${icon?ico(icon,17):''}${label}</a>`;
export const field = (label,name,value='',attrs='',wide=false) => `<label class="field${wide?' wide':''}"><span>${esc(label)}</span><input name="${name}" value="${esc(value)}" ${attrs}></label>`;
export const area = (label,name,value='') => `<label class="field wide"><span>${esc(label)}</span><textarea name="${name}" maxlength="1200" rows="3">${esc(value)}</textarea></label>`;
export const select = (label,name,items,value) => `<label class="field"><span>${esc(label)}</span><select name="${name}">${options(items,value)}</select></label>`;
export const check = (label,name,checked) => `<label class="check"><input type="checkbox" name="${name}" ${checked?'checked':''}> ${esc(label)}</label>`;
export const kv = (label,value,wide=false) => `<div${wide?' class="wide"':''}><dt>${esc(label)}</dt><dd>${esc(value||'—')}</dd></div>`;
export const panel = (title,body,action='',subtitle='') => `<section class="panel"><div class="panel-header"><div><h2>${title}</h2>${subtitle?`<p>${subtitle}</p>`:''}</div>${action}</div><div class="panel-body">${body}</div></section>`;
export const empty = text => `<div class="empty">${esc(text)}</div>`;
export const heading = (title,subtitle,actions='') => `<div class="page-head"><div><h1>${title}</h1>${subtitle?`<p>${subtitle}</p>`:''}</div>${actions?`<div class="page-actions">${actions}</div>`:''}</div>`;
const nav = [
  ['painel','Visão geral','grid'],['ordens','Ordens de serviço','clipboard','Ordens'],
  ['clientes','Clientes','users'],['equipe','Equipe','user'],['sistema','Sistema','settings']
];
const displayNav = actor => actor.role==='tech'?[['painel','Minha bancada','wrench'],['ordens','Minhas ordens','clipboard','Ordens']]:
  nav.filter(([path])=>path==='sistema'?actor.role==='owner':path!=='equipe'||['owner','admin'].includes(actor.role));
const navLinks = (actor,page,mobile=false) => displayNav(actor).map(([path,label,icon,short])=>`<a href="#${path}" class="nav-link ${page===path?'active':''}" ${page===path?'aria-current="page"':''}>${ico(icon,18)}<span>${mobile?short||label:label}</span></a>`).join('');
export function shell(body,{actor,staff,page,unread}) {
  const roleItems = [['sel','Administrador · Selma'],['lia','Funcionário · Lívia'],['car','Técnico · Carlos'],['bia','Técnica · Bianca'],['owner','Owner · Moisés']];
  for(const p of staff) if(!roleItems.some(([id])=>id===p.id)) roleItems.push([p.id,`${roles[p.role]} · ${p.name}${p.active?'':' (inativo)'}`]);
  const activePage = displayNav(actor).find(([path])=>path===page)?.[1]||'Ordens de serviço';
  return `<div class="shell">
    <aside class="sidebar"><div class="brand">${logo()}<p class="logo-caption">ASSISTÊNCIA TÉCNICA</p></div>
      <nav aria-label="Principal"><p class="nav-title">Operação</p><div class="nav-stack">${navLinks(actor,page)}</div></nav>
      <div class="side-bottom"><button class="nav-link" type="button" data-action="demo-info">${ico('info',18)} Ambiente de demonstração</button><div class="side-person"><span class="avatar">${initial(actor.name)}</span><div><strong>${esc(actor.name)}</strong><small>${esc(roles[actor.role])}</small></div></div></div>
    </aside>
    <div>
      <header class="topbar"><div class="crumb"><span>Assistência técnica</span>${ico('arrow',13)}<strong>${esc(activePage)}</strong></div>
      <a class="mobile-logo" href="#painel">${logo()}</a>
      <div class="top-right"><span class="demo-pill">Demonstração</span>
        <select id="persona" class="role-select" aria-label="Perfil de demonstração">${options(roleItems,actor.id)}</select>
        <button type="button" class="btn icon-only" data-action="notices" aria-label="Notificações${unread?' ('+unread+' novas)':''}">${ico('bell',18)}${unread?`<span class="count">${unread}</span>`:''}</button>
      </div></header>
      <main class="content" id="main" tabindex="-1"><div class="demo-note">${ico('shield',15)}<span><strong>Ambiente demonstrativo.</strong> Use apenas dados fictícios.</span></div>${body}</main>
    </div>
    <nav class="mobile-nav" aria-label="Principal">${navLinks(actor,page,true)}<button class="nav-link" type="button" data-action="demo-info">${ico('info',18)}<span>Sobre a demo</span></button></nav>
  </div>`;
}
const statusLabel = event => event.field==='status'?status[event.to]:event.action;
export function activity(items,detail=false,data) {
  if(!items.length) return empty('Nenhuma atividade registrada.');
  return `<ol class="timeline">${items.map(({event,order})=>{
    const [from,to]=[event.from,event.to].map(value=>{
      if(value===undefined||value===null||value==='') return 'vazio';
      if(event.field==='status') return status[value]||value;
      if(event.field==='priority') return priority[value]||value;
      if(['quote','discount','paid'].includes(event.field)) return money(value);
      if(event.field==='technician') return data?.staff.find(person=>person.id===value)?.name||value;
      if(event.field==='customer') return data?.customers.find(person=>person.id===value)?.name||value;
      return typeof value==='boolean'?(value?'Sim':'Não'):value;
    });
    return `<li><strong>${esc(statusLabel(event))}</strong>${detail?'':` · <a href="#os/${order.id}" class="order-key">OS-${order.number}</a>`}
      <small>${esc(event.actor)} · ${esc(roles[event.role])} · ${esc(ptTime(event.at))}</small>
      ${detail&&Object.hasOwn(fields,event.field)&&event.action!=='Ordem aberta'?`<p>${esc(fields[event.field])} · ${esc(from)} → ${esc(to)}</p>`:''}</li>`;
  }).join('')}</ol>`;
}
export const recentEvents = orders => orders.flatMap(order=>order.events.map(event=>({order,event}))).sort((a,b)=>b.event.at.localeCompare(a.event.at));
export function orderTable(orders,data) {
  const technical=data.actor.role==='tech';
  if(!orders.length) return empty('Nenhuma ordem encontrada com estes filtros.');
  return `<table class="table orders"><thead><tr><th>Ordem</th><th>Aparelho</th>${technical?'':'<th>Cliente</th>'}<th>Status</th><th class="optional">Previsão</th><th class="optional">Prioridade</th><th><span class="muted">Ação</span></th></tr></thead><tbody>
    ${orders.map(o=>`<tr><td><a href="#os/${o.id}" class="order-key">OS-${o.number}</a><span class="sub">${esc(ptDate(o.created))}</span></td>
      <td class="device-cell"><div class="device-info"><span class="mark">${ico('phone',16)}</span><span><strong>${esc(o.model)}</strong><span class="sub">${esc(o.brand)}</span></span></div></td>
      ${technical?'':`<td class="customer-cell">${esc(data.customers.find(c=>c.id===o.customer)?.name||'—')}</td>`}
      <td class="status-cell">${badge(o.status)}</td><td class="optional">${esc(ptDate(o.due))}</td>
      <td class="optional">${badge('priority-'+o.priority,priority[o.priority])}</td>
      <td class="open-cell">${buttonLink('Abrir OS','#os/'+o.id,'arrow','ghost')}</td></tr>`).join('')}
    </tbody></table>`;
}
const stat = (title,value,note,icon,tone,filter) => `<a class="stat" href="#ordens${filter?'?status='+filter:''}"><div class="stat-top"><span>${title}</span><span class="mark ${tone}">${ico(icon,17)}</span></div><strong>${value}</strong><small>${note}</small></a>`;
export function dashboard(data,period) {
  const technical=data.actor.role==='tech';
  const newOrder=technical?'':btn('Nova OS','new-order','plus','primary');
  const realDate=new Date();
  const today=spDate(realDate);
  const from=spDate(new Date(realDate.getTime()-Number(period||0)*86400000));
  const orders=data.orders.filter(o=>!period||spDate(new Date(o.created))>=from).sort((a,b)=>b.number-a.number);
  const active=orders.filter(o=>!closed.includes(o.status));
  const count = key => orders.filter(o=>o.status===key).length;
  const late=active.filter(o=>o.due&&o.due<today).length;
  const group=['received','diagnostic','approval','parts','repair','testing','ready','delivered','warranty','cancelled','impossible','refused'];
  const categories=group.filter(key=>count(key)>0);
  const team=data.staff.filter(p=>p.role==='tech'&&p.active);
  const periods=`<label><span class="filter-label">Período </span><select id="period" aria-label="Período do painel">${options([['','Todo o período'],['7','Últimos 7 dias'],['30','Últimos 30 dias'],['90','Últimos 90 dias']],period)}</select></label>`;
  return heading(technical?'Minha bancada':'Visão geral',technical?'Acompanhe os reparos atribuídos a você.':'Acompanhe a fila de reparos e as retiradas da assistência.',newOrder)+`
    <div class="stat-grid">
      ${stat(technical?'Meus serviços':'OS em aberto',active.length,'Em atendimento','clipboard','','open')}
      ${stat('Em diagnóstico',count('diagnostic'),'Em avaliação técnica','wrench','t-violet','diagnostic')}
      ${stat('Aguardando aprovação',count('approval'),'Orçamento em análise','clock','t-amber','approval')}
      ${stat('Prontas para retirada',count('ready'),'Disponíveis na loja','check','t-green','ready')}
    </div>
    <div class="dash-grid">
      <section class="panel"><div class="panel-header"><div><h2>Ordens por etapa</h2><p>Distribuição no período selecionado</p></div>${periods}</div>
        ${categories.length?`<div class="chart">${categories.map(key=>`<div class="chart-row"><a href="#ordens?status=${key}">${status[key]}</a><meter aria-label="${status[key]}" min="0" max="${Math.max(...categories.map(count),1)}" value="${count(key)}"></meter><b>${count(key)}</b></div>`).join('')}</div>`:empty('Nenhuma ordem no período.')}</section>
      <section class="panel"><div class="panel-header"><div><h2>${technical?'Prazos e entregas':'Fila por técnico'}</h2><p>${technical?'Ordens no período selecionado':'Carga de trabalho da bancada'}</p></div>${technical?'':buttonLink('Ver ordens','#ordens','arrow','ghost')}</div>
        <div class="work-list">${technical?`<div class="work-row"><span class="mark t-red">${ico('clock',16)}</span><div><b>Atrasadas</b><small>Previsão já passou</small></div><a class="align-end" href="#ordens?status=late">${late}</a></div><div class="work-row"><span class="mark t-green">${ico('check',16)}</span><div><b>Entregues</b><small>Atendimentos concluídos</small></div><a class="align-end" href="#ordens?status=delivered">${count('delivered')}</a></div>`:
        team.map(p=>`<div class="work-row"><span class="avatar">${initial(p.name)}</span><div><b>${esc(p.name)}</b><small>${orders.filter(o=>o.technician===p.id&&o.status==='delivered').length} entregue(s)</small></div><a class="pill align-end" href="#ordens?tech=${p.id}">${active.filter(o=>o.technician===p.id).length} ativa(s)</a></div>`).join('')+`<div class="work-row"><span class="mark t-amber">${ico('clock',16)}</span><div><b>Ordens atrasadas</b><small>Previsão já passou</small></div><a class="pill align-end ${late?'priority-urgent':''}" href="#ordens?status=late">${late} OS</a></div>`}</div>
        ${technical?'':`<div class="dash-foot"><span>Total orçado <strong>${money(orders.reduce((sum,o)=>sum+finalValue(o),0))}</strong></span><span>Recebido <strong>${money(orders.reduce((sum,o)=>sum+(o.paid||0),0))}</strong></span></div>`}
      </section>
    </div>
    <section class="panel"><div class="panel-header"><div><h2>Ordens recentes</h2><p>Últimos atendimentos registrados</p></div>${buttonLink('Ver todas','#ordens','arrow','ghost')}</div>${orderTable(orders.slice(0,5),data)}</section>
    <div class="activity">${panel('Atividade recente',activity(recentEvents(orders).slice(0,6),false,data))}</div>`;
}
export function filterOrders(data,filter) {
  const q=filter.q.trim().toLocaleLowerCase('pt-BR');
  const digits=q.replace(/\D/g,'');
  const today=spDate(new Date());
  return data.orders.filter(o=>{
    const c=data.customers.find(customer=>customer.id===o.customer);
    const match=[o.number,'OS-'+o.number,o.brand,o.model,c?.name].join(' ').toLocaleLowerCase('pt-BR').includes(q)||Boolean(c&&digits.length>=2&&c.phone.includes(digits));
    const orderDate=spDate(new Date(o.created));
    const state=filter.status==='open'?!closed.includes(o.status):filter.status==='late'?!closed.includes(o.status)&&o.due&&o.due<today:!filter.status||o.status===filter.status;
    return match&&state&&(!filter.tech||o.technician===filter.tech)&&(!filter.priority||o.priority===filter.priority)&&(!filter.from||orderDate>=filter.from)&&(!filter.to||orderDate<=filter.to);
  }).sort((a,b)=>b.number-a.number);
}
export function orders(data,filter) {
  const tech=data.actor.role==='tech';
  return heading(tech?'Minhas ordens':'Ordens de serviço',tech?'Consulte os reparos da sua bancada.':'Busque, edite e acompanhe cada atendimento.',tech?'':btn('Nova OS','new-order','plus','primary'))+
    `<section class="panel"><div class="filters" id="order-filters">
      <label class="filter-search"><span class="filter-label">Buscar OS, aparelho${tech?'':' ou cliente'}</span><input type="search" name="q" placeholder="${tech?'Número ou aparelho':'Número, aparelho, nome ou telefone'}" value="${esc(filter.q)}"></label>
      ${select('Etapa','status',[['','Todas'],['open','Em aberto'],['late','Atrasadas'],...Object.entries(status)],filter.status)}
      ${tech?'':select('Técnico','tech',[['','Todos'],...data.staff.filter(p=>p.role==='tech').map(p=>[p.id,p.name])],filter.tech)}
      ${select('Prioridade','priority',[['','Todas'],...Object.entries(priority)],filter.priority)}
      ${field('De','from',filter.from,'type="date"')}${field('Até','to',filter.to,'type="date"')}
    </div><div id="order-results">${orderResults(data,filter)}</div></section>`;
}
export function orderResults(data,filter) {
  const list=filterOrders(data,filter);
  return `${orderTable(list,data)}<div class="list-end" aria-live="polite">${list.length} ${list.length===1?'ordem encontrada':'ordens encontradas'}</div>`;
}
export function customers(data,search) {
  return heading('Clientes','Consulte os aparelhos e serviços de cada cliente.',btn('Novo cliente','new-customer','plus','primary'))+
    `<section class="panel"><div class="filters">${field('Buscar cliente','customer-search',search,'type="search" id="customer-search" placeholder="Nome ou telefone fictício"')}</div><div id="customer-results">${customerResults(data,search)}</div></section>`;
}
export function customerResults(data,search) {
  const q=search.trim().toLocaleLowerCase('pt-BR');
  const list=data.customers.filter(c=>c.name.toLocaleLowerCase('pt-BR').includes(q)||c.phone.includes(q));
  return list.length?`<table class="table"><thead><tr><th>Nome</th><th>Telefone fictício</th><th class="optional">Serviços ativos</th><th>Ação</th></tr></thead><tbody>${list.map(c=>`<tr><td><strong>${esc(c.name)}</strong></td><td class="customer-cell">${esc(phone(c.phone))}</td><td class="optional">${data.orders.filter(o=>o.customer===c.id&&!closed.includes(o.status)).length}</td><td class="open-cell">${btn('Ver histórico','customer-orders','clipboard','ghost',`data-id="${c.id}"`)}</td></tr>`).join('')}</tbody></table>`:empty('Nenhum cliente encontrado.');
}
export function team(data) {
  return heading('Equipe','Gerencie os perfis fictícios e acompanhe as atribuições.',btn('Novo membro','new-member','plus','primary'))+
    `<section class="panel"><table class="table"><thead><tr><th>Nome</th><th>Perfil</th><th>Situação</th><th class="optional">OS ativas</th><th>Ação</th></tr></thead><tbody>
    ${data.staff.map(p=>`<tr><td><div class="device-info"><span class="avatar">${initial(p.name)}</span><strong>${esc(p.name)}</strong></div></td><td class="role-cell">${esc(roles[p.role])}</td><td class="status-cell">${badge(p.active?'ready':'cancelled',p.active?'Ativo':'Inativo')}</td><td class="optional">${data.orders.filter(o=>o.technician===p.id&&!closed.includes(o.status)).length}</td>
    <td class="open-cell">${!['owner','sel','lia','car','bia'].includes(p.id)&&(data.actor.role==='owner'||p.role!=='admin')&&p.id!==data.actor.id?btn(p.active?'Desativar':'Ativar','toggle','user','ghost',`data-id="${p.id}"`):'<span class="muted small">Perfil fixo</span>'}</td></tr>`).join('')}
    </tbody></table></section>`;
}
export function orderDetail(data,o,photoGrid,publicUrl) {
  const tech=data.actor.role==='tech';
  const client=data.customers.find(c=>c.id===o.customer);
  const assigned=data.staff.find(p=>p.id===o.technician);
  const next=allowedSteps(o,data.actor.role);
  const editable=!tech||!closed.includes(o.status);
  return `<a class="back" href="#ordens">${ico('arrow-left',16)} Ordens de serviço</a>
    ${heading('OS-'+o.number,esc(o.brand+' '+o.model),editable?btn(tech?'Atualizar reparo':'Editar OS','edit-order','note','primary'):'')}
    <div class="order-meta">${badge(o.status)} ${badge('priority-'+o.priority,priority[o.priority])} Abertura em ${esc(ptDate(o.created))}</div><br>
    <div class="details-grid"><div class="stack">
      ${panel('Dados do aparelho',`<dl class="detail-kv">${kv('Aparelho',o.brand+' '+o.model)}${kv('Cor',o.color)}${!tech?kv('IMEI / série',o.serial):''}${kv('Acessórios',o.accessories)}${kv('Defeito relatado',o.issue,true)}${kv('Condição de entrada',o.condition,true)}${kv('Checklist físico',o.checklist,true)}</dl>`)}
      ${panel('Diagnóstico e reparo',`<dl class="detail-kv">${kv('Diagnóstico',o.diagnosis,true)}${kv('Procedimentos',o.procedure,true)}${kv('Peças necessárias',o.parts,true)}${kv('Resultados dos testes',o.tests,true)}</dl>`,editable?btn('Registrar diagnóstico','technical','wrench','ghost'):'')}
      ${panel('Fotos de bancada',photoGrid,editable?btn('Adicionar foto','photo','image','ghost'):'','Fotos demonstrativas neste dispositivo')}
      ${panel('Histórico da ordem',activity(o.events.map(event=>({event,order:o})),true,data))}
    </div><div class="stack">
      ${panel('Andamento',`<dl class="detail-kv">${kv('Técnico',assigned?.name)}${kv('Previsão',ptDate(o.due))}</dl>${next.length?`<form class="form-grid" data-form="step"><br class="wide">${select('Próxima etapa','status',next.map(key=>[key,status[key]]))}<div class="wide"><button class="btn primary" type="submit">Atualizar status</button></div></form>`:''}`,
      !tech?btn('Atribuir','assign','user','ghost'):'')}
      ${tech?'':panel('Cliente e orçamento',`<dl class="detail-kv">${kv('Cliente',client?.name)}${kv('WhatsApp do cliente',phone(client?.phone))}${kv('Orçamento',money(o.quote))}${kv('Desconto',money(o.discount))}${kv('Valor final',money(finalValue(o)))}${kv('Pago',money(o.paid))}${kv('Aprovação',o.approved?'Registrada':'Pendente')}${kv('Garantia',o.warranty?o.warranty+' dias':'—')}${kv('Observações internas',o.notes,true)}</dl>`,btn('Orçamento','quote','note','ghost'))}
      ${tech?'':panel('Acompanhamento do cliente',`<dl class="detail-kv">${kv('Diagnóstico público',o.publicDiagnosis,true)}${kv('Atualização pública',o.publicNote,true)}</dl><br><div class="actions">
        ${o.token?`<a href="${esc(publicUrl)}" class="btn" target="_blank" rel="noopener">${ico('share',17)} Abrir link</a>${btn('Copiar link','copy','copy')}${btn('Compartilhar','share-link','share')}${btn('Revogar','revoke','lock','danger')}`:btn('Gerar link','track','share')}
        ${o.token?btn('WhatsApp','whatsapp','share','primary'):''}</div>`,btn('Editar publicação','publication','note','ghost'))}
      ${tech?'':panel('Documentos',`<div class="actions">${btn('Imprimir documento','print','print')}</div>`)}
    </div></div>`;
}
export function ownerSystem(data) {
  const metrics=data.metrics;
  return heading('Sistema','Indicadores do ambiente demonstrativo atual.')+
    '<div class="details-grid"><div class="stack">'+
    panel('Dados do ambiente',`<dl class="detail-kv">
      ${kv('Ordens',String(metrics.orders))}${kv('Clientes',String(metrics.customers))}
      ${kv('Perfis ativos',String(metrics.profiles))}${kv('Eventos registrados',String(metrics.events))}
      ${kv('Dados serializados',Math.ceil(metrics.payloadBytes/1024)+' KB')}${kv('Expira em',ptDate(new Date(data.expires).toISOString()))}
    </dl>`)+panel('Atividade recente',activity(recentEvents(data.orders).slice(0,12),false,data))+
    '</div><div class="stack">'+
    panel('Integrações',`<dl class="detail-kv"><div class="wide"><dt>Persistência da demonstração</dt><dd>Cloudflare Durable Objects</dd></div>
      <div class="wide"><dt>Supabase e autenticação real</dt><dd>Configuração pendente</dd></div>
      <div class="wide"><dt>Cloudflare R2</dt><dd>Fotos de teste salvas neste dispositivo</dd></div>
      <div class="wide"><dt>Gemini</dt><dd>Configuração pendente</dd></div></dl>`)+
    panel('Métricas de produção','<p>Consumo da conta, requisições, backups e cotas dependem da configuração do ambiente de produção.</p>')+
    '</div></div>';
}
export function publicView(order) {
  if(!order) return `<main class="public" id="main"><div class="public-head">${logo()}<span class="demo-pill">Demonstração</span></div>${panel('Acompanhamento indisponível','<p>O link pode ter expirado ou sido revogado. Peça um novo link à assistência.</p>')}</main>`;
  const message=encodeURIComponent('Olá, gostaria de acompanhar a ordem OS-'+order.number+' na Sellmax. (Demonstração)');
  return `<main class="public" id="main"><div class="public-head">${logo()}<span class="demo-pill">Demonstração</span></div>
    <section class="public-hero"><span class="small">Acompanhamento de serviço · OS-${order.number}</span><h1>${esc(order.brand+' '+order.model)}</h1><p>Veja o andamento do seu aparelho.</p>${badge(order.status)}</section>
    ${panel('Resumo do atendimento',`<dl class="detail-kv">${kv('Previsão',ptDate(order.due))}${order.quote===null?'':kv('Orçamento',money(order.quote))}${order.warranty?kv('Garantia',order.warranty+' dias após a entrega'):''}${order.diagnosis?kv('Diagnóstico',order.diagnosis,true):''}${order.note?kv('Atualização da assistência',order.note,true):''}</dl>`)}
    ${panel('Linha do tempo',`<ol class="timeline">${order.events.map(event=>`<li><strong>${esc(event.label)}</strong><small>${esc(ptTime(event.at))}</small>${event.text?`<p>${esc(event.text)}</p>`:''}</li>`).join('')}</ol>`)}
    <div class="public-footer"><a href="https://wa.me/?text=${message}" target="_blank" rel="noopener noreferrer" class="btn">${ico('share',17)} Abrir mensagem no WhatsApp</a><p>Link de demonstração. Selecione um destinatário de teste no WhatsApp.</p></div></main>`;
}
