import {allowedSteps,fields,money,priority,roles,status,finalValue,technicalFields} from './domain.js';
import {esc,ico,phone,ptDate,ptTime,option,options,btn,field,area,select,check,empty,heading,shell,
  recentEvents,dashboard,orders,orderResults,customers,customerResults,team,ownerSystem,orderDetail,publicView,orderTable} from './ui.js';
import {compress,listPhotos,savePhoto} from './photos.js';
import {whatsappContact,whatsappLink} from './whatsapp.js';

const app=document.querySelector('#app');
const modal=document.querySelector('#dialog');
const publicMatch=location.pathname.match(/^\/acompanhar\/([^/]+)\/?$/);
let demo, data, toastTimer, activeOrder, busy=false, pendingPhoto, preview='', renders=0;
let currentPhotos=[];
let period='', customerSearch='';
const filter={q:'',status:'',tech:'',priority:'',from:'',to:''};
const storage={
  get(key){try{return JSON.parse(localStorage.getItem('sellmax-os:'+key));}catch{return null;}},
  set(key,value){try{localStorage.setItem('sellmax-os:'+key,JSON.stringify(value));}catch{}},
  remove(key){try{localStorage.removeItem('sellmax-os:'+key);}catch{}}
};
let persona=storage.get('persona')||'sel';
let seen=new Set();
const route=()=>location.hash.slice(1)||'painel';
const photoKey=order=>demo.id+'.'+order.id;
const trackUrl=o=>o.token?location.origin+'/acompanhar/'+demo.id+'.'+o.token:'';
const byId=id=>data.orders.find(order=>order.id===id);
const canManage=()=>['owner','admin'].includes(data.actor.role);
const technician=()=>data.actor.role==='tech';
const currency=value=>Number.isFinite(Number(value))?Math.round(Number(value)*100):NaN;
const keyValue=(form,key)=>form.get(key)??'';
const techList=(current='')=>[['','Sem atribuição'],...data.staff.filter(person=>person.role==='tech'&&(person.active||person.id===current)).map(person=>[person.id,person.name])];

function notice(message,error=false) {
  const node=document.querySelector('#toast');
  node.textContent=message;
  node.classList.toggle('error',error);
  node.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{node.hidden=true;},4200);
}
async function api(path,method='GET',payload,as=persona) {
  const headers={};
  if(payload!==undefined) headers['content-type']='application/json';
  if(path==='/api/workspace'&&demo) Object.assign(headers,{'x-demo-id':demo.id,'x-demo-key':demo.secret,'x-demo-persona':as});
  const response=await fetch(path,{method,headers,body:payload===undefined?undefined:JSON.stringify(payload)});
  const json=await response.json();
  if(!response.ok) throw Object.assign(new Error(json.error||'Não foi possível concluir a ação.'),{status:response.status});
  return json;
}
function notices() {
  const items=recentEvents(data.orders);
  return items.filter(({order,event})=>event.role!==data.actor.role&&
    (technician()?order.technician===data.actor.id&&event.field==='status':event.role==='tech')).slice(0,20);
}
const seenKey=()=>demo.id+':seen:'+persona;
const profileOptions=()=>{
  const key=demo.id+':profiles';
  const known=new Map((storage.get(key)||[]).map(person=>[person.id,person]));
  for(const person of data.staff) known.set(person.id,person);
  const profiles=[...known.values()];
  storage.set(key,profiles);
  return profiles;
};
function gallery() {
  if(!currentPhotos.length) return '<p class="muted">Nenhuma foto neste aparelho. Você pode testar a câmera ou escolher uma imagem fictícia.</p>';
  return `<div class="photo-gallery">${currentPhotos.map(({url,blob})=>`<figure><img src="${esc(url)}" loading="lazy" alt="Foto demonstrativa do reparo"><figcaption class="small muted">${Math.ceil(blob.size/1024)} KB · WebP</figcaption></figure>`).join('')}</div>`;
}
function releasePhotos() {
  for(const photo of currentPhotos) URL.revokeObjectURL(photo.url);
  currentPhotos=[];
}
async function render() {
  const generation=++renders;
  const [page,query]=route().split('?');
  const search=new URLSearchParams(query);
  const previous=activeOrder?.id;
  activeOrder=page.startsWith('os/')?byId(page.slice(3)):undefined;
  let view, currentPage=page;
  if(page==='painel') view=dashboard(data,period);
  else if(page==='ordens') {
    if(query) {filter.status=search.get('status')||'';filter.tech=search.get('tech')||'';filter.q='';filter.priority='';filter.from='';filter.to='';}
    view=orders(data,filter);
  } else if(page==='clientes'&&!technician()) view=customers(data,customerSearch);
  else if(page==='equipe'&&canManage()) view=team(data);
  else if(page==='sistema'&&data.actor.role==='owner') view=ownerSystem(data);
  else if(page.startsWith('os/')) {
    currentPage='ordens';
    if(previous!==activeOrder?.id) releasePhotos();
    view=activeOrder?orderDetail(data,activeOrder,gallery(),trackUrl(activeOrder)):heading('Ordem indisponível','Confira o perfil selecionado.');
  } else {
    currentPage='painel';
    view=dashboard(data,period);
  }
  if(!activeOrder&&previous) releasePhotos();
  app.innerHTML=shell(view,{actor:data.actor,staff:profileOptions(),page:currentPage,
    unread:notices().filter(({event})=>!seen.has(event.id)).length});
  if(activeOrder&&previous!==activeOrder.id) {
    try {
      const list=await listPhotos(photoKey(activeOrder));
      if(generation!==renders) return;
      currentPhotos=list.map(photo=>({...photo,url:URL.createObjectURL(photo.blob)}));
      const photoPanel=document.querySelector('.details-grid .stack section:nth-child(3) .panel-body');
      if(photoPanel) photoPanel.innerHTML=gallery();
    } catch {}
  }
}
async function load() {
  if(!demo) {
    demo=await api('/api/demo','POST');
    storage.set('workspace',demo);
  }
  try {data=await api('/api/workspace');}
  catch(error) {
    if(error.status===410||error.status===403&&persona==='sel') {
      demo=null;storage.remove('workspace');return load();
    }
    if([403,404].includes(error.status)) {
      persona='sel';
      storage.set('persona',persona);
      data=await api('/api/workspace');
    } else throw error;
  }
  seen=new Set(storage.get(seenKey())||[]);
  return render();
}
function dialog(title,body,{form='',submit='',extra=''}={}) {
  modal.innerHTML=`<header class="modal-head"><h2 id="dialog-title">${title}</h2>${btn('', 'close','close','icon-only','aria-label="Fechar"')}</header>
    ${form?`<form data-form="${form}">`:''}
    <div class="modal-body"><div class="form-error" role="alert" hidden></div>${body}</div>
    ${form?`<footer class="modal-actions">${extra}${btn('Cancelar','close')}<button class="btn primary" type="submit">${submit}</button></footer></form>`:''}`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}
function showError(error,target=modal) {
  const node=target.querySelector('.form-error');
  if(!node) {notice(error.message,true);return;}
  node.textContent=error.message;
  node.hidden=false;
  modal.scrollTop=0;
}
const customerFields = () => `<div class="form-grid">${field('Nome fictício','name','','required maxlength="90" placeholder="Ex. Marina Exemplo"')}${field('Telefone fictício · DDD 00','phone','','required type="tel" maxlength="20" placeholder="(00) 90000-1020"')}</div>`;
function orderForm(o) {
  const create=!o;
  o=o||{};
  return `<div class="form-grid">
    ${create?`<label class="field wide"><span>Cliente existente</span><input id="customer-picker" list="customer-list" name="existing" autocomplete="off" placeholder="Busque por nome ou telefone">
      <datalist id="customer-list">${data.customers.map(c=>option(c.name+' · '+c.phone,c.name)).join('')}</datalist></label>
      <details class="wide"><summary>Cadastrar cliente nesta OS</summary><div class="form-grid">${field('Nome fictício','newName','','maxlength="90"')}${field('Telefone fictício · DDD 00','newPhone','','type="tel" maxlength="20" placeholder="(00) 90000-1020"')}</div></details>`:
      select('Cliente','customer',data.customers.map(c=>[c.id,c.name]),o.customer)}
    ${select('Técnico responsável','technician',techList(o.technician),o.technician)}
    ${select('Prioridade','priority',Object.entries(priority),o.priority||'normal')}
    ${field('Marca','brand',o.brand,'required maxlength="90" placeholder="Ex. Samsung"')}
    ${field('Modelo','model',o.model,'required maxlength="90" placeholder="Ex. Galaxy A55"')}
    ${field('Cor','color',o.color,'maxlength="90"')}${field('IMEI ou série fictício','serial',o.serial,'maxlength="90"')}
    ${field('Previsão','due',o.due,'type="date"')}
    <label class="field wide"><span>Defeito relatado</span><textarea name="issue" required maxlength="1200" rows="3">${esc(o.issue)}</textarea></label>
    ${area('Condição de entrada','condition',o.condition)}${area('Checklist físico','checklist',o.checklist)}
    ${field('Acessórios entregues','accessories',o.accessories,'maxlength="1200"',true)}
    ${area('Observações internas','notes',o.notes)}
  </div>`;
}
const technicalForm = o => `<div class="form-grid">${technicalFields.map(key=>area(fields[key],key,o[key])).join('')}</div>`;
const quoteForm = o => `<div class="form-grid">
  ${field('Orçamento (R$)','quote',(o.quote||0)/100,'type="number" min="0" max="10000" step="0.01" required')}
  ${field('Desconto (R$)','discount',(o.discount||0)/100,'type="number" min="0" max="10000" step="0.01" required')}
  ${field('Pagamento acumulado (R$)','paid',(o.paid||0)/100,'type="number" min="0" max="10000" step="0.01" required')}
  ${field('Dias de garantia','warranty',o.warranty??90,'type="number" min="0" max="3650" required')}
  ${check('Aprovação registrada','approved',o.approved)}${check('Mostrar valor ao cliente','publicQuote',o.publicQuote)}
</div>`;
const publicationForm = o => `<div class="form-grid">${area('Diagnóstico público','publicDiagnosis',o.publicDiagnosis)}${area('Atualização pública','publicNote',o.publicNote)}${check('Mostrar valor ao cliente','publicQuote',o.publicQuote)}</div>`;
async function mutate(type,id,values,version) {
  const result=await api('/api/workspace','POST',{type,id,values,version});
  data=result;
  return result.id;
}
function go(path) {
  if(location.hash==='#'+path) return render();
  location.hash=path;
}
const templates = {
  current:'Atualização do aparelho',receipt:'Confirmação de recebimento',quote:'Enviar orçamento',approval:'Solicitar aprovação',diagnosis:'Atualizar diagnóstico',
  repair:'Em andamento',parts:'Aguardando peças',ready:'Aparelho pronto',delivered:'Confirmação de entrega',warranty:'Informações de garantia',link:'Compartilhar acompanhamento'
};
function message(key,o) {
  const intro='Olá! Aqui é da Sellmax. Segue a atualização da OS-'+o.number+' ('+o.brand+' '+o.model+').\n';
  const detail={
    current:[o.publicDiagnosis,o.publicNote].filter(Boolean).join('\n'),
    receipt:'Recebemos seu aparelho e vamos seguir com a avaliação.',
    quote:o.quote?'O valor final do orçamento é '+money(finalValue(o))+'.':'O orçamento ainda está em avaliação.',
    approval:o.quote?'Você autoriza o orçamento de '+money(finalValue(o))+'? Responda para confirmar.':'Vamos enviar o orçamento assim que estiver disponível.',
    diagnosis:o.publicDiagnosis||'O diagnóstico está em avaliação.',
    repair:'Seu aparelho está em manutenção.',
    parts:'Estamos aguardando as peças para continuar o reparo.',
    ready:'Seu aparelho está pronto para retirada na loja.',
    delivered:'A entrega do aparelho foi registrada.',
    warranty:o.warranty?'O serviço tem garantia de '+o.warranty+' dias após a entrega.':'Fale com nossa equipe para conferir a garantia do serviço.',
    link:'Consulte a etapa atual e as próximas atualizações pelo acompanhamento.'
  };
  const details=detail[key];
  return intro+'Etapa atual: '+status[o.status]+'.'+(details?'\n'+details:'');
}
function whatsappRecipient(order) {
  const client=data.customers.find(person=>person.id===order.customer);
  const target=whatsappContact(client?.phone);
  if(!target) throw new Error('Cadastre um WhatsApp válido para o cliente desta OS.');
  return {
    target,
    label:`<p><strong>Para</strong> ${esc(client.name)} · ${esc(phone(client.phone))}</p>`
  };
}
const documents={order:'Ordem de serviço',intake:'Comprovante de recebimento',quote:'Orçamento',delivery:'Comprovante de entrega',warranty:'Termo de garantia',report:'Laudo técnico'};
function documentPrint(o,type,size) {
  if(type==='delivery'&&o.status!=='delivered') throw new Error('Registre a entrega antes de emitir este comprovante.');
  if(type==='quote'&&!o.quote) throw new Error('Registre um orçamento antes de emitir este documento.');
  if(type==='warranty'&&(!o.warranty||o.status!=='delivered')) throw new Error('O termo exige dias de garantia e a entrega registrada.');
  if(type==='report'&&!o.diagnosis) throw new Error('Registre o diagnóstico antes de emitir o laudo.');
  const client=data.customers.find(c=>c.id===o.customer);
  const print=document.querySelector('#print');
  print.className=size==='80'?'thermal':'a4';
  const line=(label,value)=>value?`<p><strong>${label}</strong> ${esc(value)}</p>`:'';
  print.innerHTML=`<h1>${esc(documents[type])}</h1><p>Sellmax OS · OS-${o.number} · Demonstração</p><section><h2>Atendimento</h2>
    ${line('Cliente',client?.name)}${line('Aparelho',o.brand+' '+o.model)}${line('Abertura',ptDate(o.created))}${line('Etapa',status[o.status])}
    ${line('Previsão',ptDate(o.due))}${line('Defeito relatado',o.issue)}${['intake','order'].includes(type)?line('Condição de entrada',o.condition)+line('Checklist físico',o.checklist)+line('Acessórios',o.accessories):''}
    ${['order','report'].includes(type)?line('Diagnóstico',o.diagnosis)+line('Procedimentos',o.procedure)+line('Testes',o.tests):''}
    ${['order','quote','delivery'].includes(type)?line('Orçamento',money(o.quote))+line('Desconto',money(o.discount))+line('Valor final',money(finalValue(o)))+line('Pago',money(o.paid)):''}
    ${['delivery','warranty'].includes(type)?line('Entrega registrada',ptDate(o.events.find(e=>e.field==='status'&&e.to==='delivered')?.at)):''}
    ${['order','delivery','warranty'].includes(type)?line('Garantia',o.warranty?o.warranty+' dias após a entrega':'—'):''}</section>
    <p class="signature">Responsável <span></span></p>`;
  modal.close();
  requestAnimationFrame(()=>window.print());
}
function changeFilter(input) {
  if(!Object.hasOwn(filter,input.name)) return;
  filter[input.name]=input.value;
  if(location.hash.includes('?')) history.replaceState(null,'','#ordens');
  document.querySelector('#order-results').innerHTML=orderResults(data,filter);
}
function displayInfo() {
  dialog('Ambiente de demonstração',`<div class="stack"><p>Explore a equipe pelo seletor no topo. Cada navegador cria um ambiente próprio, válido por sete dias. Os links de acompanhamento podem ser abertos em outro dispositivo.</p><p>Use nomes, telefones com DDD 00 e imagens fictícias. As fotografias de teste ficam neste dispositivo. A IA está com configuração pendente.</p><p>Para instalar, abra o menu do navegador e procure <strong>Instalar Sellmax OS</strong> ou <strong>Adicionar à tela de início</strong>.</p><div class="actions">${btn('Abrir exemplo de cliente','sample','share')}${btn('Iniciar nova demonstração','reset-demo','refresh','danger')}</div></div>`);
}

async function handleButton(button) {
  const key=button.dataset.action;
  const order=activeOrder;
  if(key==='close') {modal.close();return;}
  if(key==='demo-info') {displayInfo();return;}
  if(key==='sample') {
    const sample=data.orders.find(o=>o.token);
    if(!sample) {notice('Selecione um perfil de atendimento para abrir um acompanhamento.',true);return;}
    location.assign(trackUrl(sample));return;
  }
  if(key==='reset-demo') {
    dialog('Iniciar nova demonstração','<p>O navegador abrirá outro ambiente fictício. Os links do ambiente anterior permanecem válidos até a expiração ou revogação.</p>',{form:'reset',submit:'Iniciar nova demonstração'});return;
  }
  if(key==='notices') {
    const list=notices();
    for(const {event} of list) seen.add(event.id);
    storage.set(seenKey(),[...seen].slice(-150));
    dialog('Notificações',list.length?list.map(({event,order:item})=>`<div class="notice-item"><div><strong>${esc(event.field==='status'?status[event.to]:event.action)}</strong><div class="muted small">${esc(event.actor)} · ${esc(ptTime(event.at))}</div></div><a class="btn" href="#os/${item.id}" data-action="close">OS-${item.number}</a></div>`).join(''):empty('Nenhuma atualização recente.'));
    document.querySelector('.count')?.remove();
    return;
  }
  if(key==='new-customer') {dialog('Novo cliente',customerFields(),{form:'customer',submit:'Cadastrar cliente'});return;}
  if(key==='new-order') {dialog('Nova ordem de serviço',orderForm(),{form:'create',submit:'Criar OS'});return;}
  if(key==='new-member') {
    dialog('Novo membro da equipe',`<div class="form-grid">${field('Nome fictício','name','','required maxlength="90"')}${select('Perfil','role',[['staff','Funcionário'],['tech','Técnico'],...(data.actor.role==='owner'?[['admin','Administrador']]:[])])}</div>`,{form:'member',submit:'Cadastrar perfil'});return;
  }
  if(key==='customer-orders') {
    const c=data.customers.find(c=>c.id===button.dataset.id);
    if(c) dialog('Histórico de '+esc(c.name),orderTable(data.orders.filter(o=>o.customer===c.id),data));
    return;
  }
  if(key==='toggle') {
    const person=data.staff.find(p=>p.id===button.dataset.id);
    if(person) dialog((person.active?'Desativar':'Ativar')+' perfil',`<p>Confirme a alteração de acesso de ${esc(person.name)}. O histórico ficará disponível.</p><input type="hidden" name="id" value="${esc(person.id)}">`,{form:'toggle',submit:'Confirmar'});
    return;
  }
  if(!order) return;
  if(key==='edit-order') dialog('Editar OS-'+order.number,technician()?technicalForm(order):orderForm(order),{form:technician()?'technical':'edit',submit:'Salvar alterações'});
  if(key==='technical') dialog('Diagnóstico e reparo',technicalForm(order),{form:'technical',submit:'Salvar diagnóstico'});
  if(key==='assign') dialog('Atribuir técnico',select('Técnico responsável','technician',techList(order.technician),order.technician),{form:'assign',submit:'Salvar atribuição'});
  if(key==='quote') dialog('Orçamento e pagamento',quoteForm(order),{form:'quote',submit:'Salvar orçamento'});
  if(key==='publication') dialog('Informações públicas',publicationForm(order),{form:'publication',submit:'Salvar publicação'});
  if(key==='revoke') dialog('Revogar link de acompanhamento','<p>Quem tiver o link atual perderá acesso. Você poderá gerar um novo link a qualquer momento.</p>',{form:'revoke',submit:'Revogar link'});
  if(key==='track') {await mutate('track',order.id);await render();notice('Link de acompanhamento gerado.');}
  if(key==='share-link'&&navigator.share) {
    try {await navigator.share({title:'Sellmax OS · OS-'+order.number,url:trackUrl(order)});}
    catch(error) {if(error.name!=='AbortError') notice('Use Copiar link para compartilhar neste dispositivo.',true);}
    return;
  }
  if(key==='copy'||key==='share-link') {
    try {await navigator.clipboard.writeText(trackUrl(order));notice('Link copiado.');}
    catch {dialog('Link de acompanhamento',field('Selecione e copie o link','copy-url',trackUrl(order),'readonly'));}
  }
  if(key==='whatsapp') {
    if(!order.token) {
      dialog('Link de acompanhamento necessário','<p>Gere um link para esta OS antes de preparar o WhatsApp.</p>');
      return;
    }
    const {label}=whatsappRecipient(order);
    dialog('Atualização por WhatsApp',`<div class="stack">${label}
      ${select('Modelo de mensagem','template',Object.entries(templates),'current')}
      ${area('Mensagem para revisão','message',message('current',order))}
      <p class="small muted break"><strong>Link incluído na mensagem</strong><br>${esc(trackUrl(order))}</p>
    </div>`,{form:'whatsapp',submit:'Preparar mensagem'});
  }
  if(key==='photo') {
    pendingPhoto=null;
    dialog('Adicionar foto fictícia',`<label class="field"><span>Foto da câmera ou do aparelho</span><input id="photo-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"></label>
      ${check('Priorizar detalhes da peça','detail',false)}<p class="small muted">O arquivo WebP fica neste dispositivo. Use uma imagem fictícia.</p><div id="preview" aria-live="polite"></div>`,{form:'photo',submit:'Salvar foto'});
  }
  if(key==='print') dialog('Imprimir documento',`<div class="form-grid">${select('Documento','type',Object.entries(documents))}${select('Formato','size',[['a4','A4'],['80','Térmico · 80 mm']])}</div>`,{form:'print',submit:'Imprimir'});
}
async function save(form) {
  const list=new FormData(form);
  const values=Object.fromEntries(list);
  const type=form.dataset.form;
  const order=activeOrder;
  const finish=async (message,path)=>{
    if(modal.open) modal.close();
    if(path) await go(path); else await render();
    notice(message);
  };
  if(type==='reset') {
    const newDemo=await api('/api/demo','POST');
    demo=newDemo;releasePhotos();activeOrder=null;persona='sel';
    storage.set('workspace',demo);storage.set('persona',persona);
    modal.close();location.hash='painel';await load();notice('Nova demonstração iniciada.');
  } else if(type==='customer') {
    await mutate('customer',null,values);await finish('Cliente fictício cadastrado.');
  } else if(type==='member'||type==='toggle') {
    await mutate(type,values.id,values);await finish('Equipe atualizada.');
  } else if(type==='print') {
    documentPrint(order,values.type,values.size);
  } else if(type==='whatsapp') {
    const body=String(values.message).trim();
    if(!body) throw new Error('Preencha a mensagem para continuar.');
    whatsappRecipient(order);
    await mutate('whatsapp',order.id);
    const updated=byId(order.id);
    const {target,label}=whatsappRecipient(updated);
    const tracking=trackUrl(updated);
    const text=body+'\n\nAcompanhe seu aparelho: '+tracking;
    const url=whatsappLink(target,text);
    dialog(url?'Mensagem pronta para abrir':'Prévia do WhatsApp',`<div class="stack">
      ${label}<p class="message-preview break">${esc(text)}</p>
      ${url?`<div><a class="btn primary" href="${esc(url)}" rel="noopener noreferrer" target="_blank">${ico('share',17)} Abrir conversa no WhatsApp</a></div>`:
      '<p class="small muted">Este número é fictício. A demonstração exibe o destinatário e a mensagem.</p>'}
    </div>`);
    await render();
  } else if(type==='photo') {
    if(!pendingPhoto) throw new Error('Escolha uma imagem e aguarde a prévia para continuar.');
    if(currentPhotos.length>=6) throw new Error('Limite de seis fotos locais por OS nesta demonstração.');
    const blob=pendingPhoto;
    const photo={id:crypto.randomUUID(),order:photoKey(order),blob,expires:data.expires};
    await savePhoto(photo);
    currentPhotos.push({...photo,url:URL.createObjectURL(blob)});
    try {await mutate('local-photo',order.id);}
    catch {await finish('Foto salva neste dispositivo. O histórico não pôde ser atualizado.');return;}
    await finish('Foto WebP salva neste dispositivo.');
  } else if(type==='create') {
    const typed=String(values.existing).trim().toLocaleLowerCase('pt-BR');
    const matches=data.customers.filter(c=>[c.name+' · '+c.phone,c.name,c.phone].some(candidate=>candidate.toLocaleLowerCase('pt-BR')===typed));
    const c=matches.length===1?matches[0]:null;
    if(values.newName||values.newPhone) values.newCustomer={name:values.newName,phone:values.newPhone};
    else if(c) values.customer=c.id;
    else throw new Error('Selecione um cliente existente ou cadastre um fictício nesta ordem.');
    delete values.existing;delete values.newName;delete values.newPhone;
    const id=await mutate('create',null,values);
    const technicianName=data.staff.find(person=>person.id===values.technician)?.name;
    await finish(technicianName?'OS criada e atribuída a '+technicianName+'.':'Ordem de serviço criada.','os/'+id);
  } else if(type==='revoke') {
    await mutate('revoke',order.id);await finish('Link revogado.');
  } else {
    if(!order) throw new Error('Abra uma ordem de serviço.');
    if(type==='quote') {
      for(const key of ['quote','paid','discount']) values[key]=currency(values[key]);
      values.warranty=Number(values.warranty);
      values.approved=list.has('approved');
      values.publicQuote=list.has('publicQuote');
    }
    if(type==='publication') values.publicQuote=list.has('publicQuote');
    await mutate('edit',order.id,values,order.version);
    await finish(type==='step'?'Status atualizado.':'Alterações salvas.');
  }
}

async function previewPhoto() {
  const input=document.querySelector('#photo-input');
  const container=document.querySelector('#preview');
  if(!input||!container) return;
  const file=input.files[0];
  pendingPhoto=null;
  if(preview) URL.revokeObjectURL(preview);
  preview='';
  if(!file) {container.textContent='';return;}
  const detail=modal.querySelector('[name=detail]').checked;
  container.textContent='Comprimindo imagem…';
  try {
    const blob=await compress(file,detail);
    if(!modal.open||document.querySelector('#preview')!==container||input.files[0]!==file||detail!==modal.querySelector('[name=detail]').checked) return;
    pendingPhoto=blob;
    preview=URL.createObjectURL(blob);
    container.innerHTML=`<img class="photo-preview" src="${esc(preview)}" alt="Prévia WebP da foto fictícia"><p class="small">${Math.ceil(file.size/1024)} KB originais · ${Math.ceil(blob.size/1024)} KB após compressão</p>`;
  } catch(error) {container.textContent=error.message;}
}
function handleFatal(error) {
  app.innerHTML=`<main class="loading" id="main"><h1>Sellmax OS</h1><p>${esc(error.message)}</p><br><a class="btn" href="/">Tentar novamente</a></main>`;
}
document.querySelector('.skip').addEventListener('click',event=>{
  const main=document.querySelector('#main');
  if(!main) return;
  event.preventDefault();
  main.setAttribute('tabindex','-1');
  main.focus();
});
function initInternal() {
  demo=storage.get('workspace');
  addEventListener('hashchange',()=>{
    if(!data) return;
    if(modal.open) modal.close();
    render();
    window.scrollTo(0,0);
  });
  addEventListener('focus',async()=>{
    if(!data||busy||modal.open) return;
    const snapshot=data;
    try {
      const updated=await api('/api/workspace');
      if(data!==snapshot||busy||modal.open) return;
      data=updated;
      await render();
    } catch(error) {
      if(data===snapshot) notice(error.message,true);
    }
  });
  document.addEventListener('click',async event=>{
    const control=event.target.closest('[data-action]');
    if(!control||busy) return;
    try {await handleButton(control);} catch(error) {notice(error.message,true);}
  });
  document.addEventListener('submit',async event=>{
    if(!event.target.matches('[data-form]')) return;
    event.preventDefault();
    if(busy) return;
    busy=true;
    const submit=event.submitter;
    if(submit) submit.disabled=true;
    try {await save(event.target);}
    catch(error) {
      showError(error,event.target.closest('dialog')||event.target);
      if(error.status===409&&!modal.open) try {data=await api('/api/workspace');await render();}catch{}
    } finally {busy=false;if(submit) submit.disabled=false;}
  });
  document.addEventListener('input',event=>{
    const input=event.target;
    if(input.closest('#order-filters')&&input.name==='q') changeFilter(input);
    if(input.id==='customer-search') {
      customerSearch=input.value;
      document.querySelector('#customer-results').innerHTML=customerResults(data,customerSearch);
    }
  });
  document.addEventListener('change',async event=>{
    const input=event.target;
    if(input.id==='period') {period=input.value;await render();}
    if(input.closest('#order-filters')&&input.name!=='q') changeFilter(input);
    if(input.name==='template'&&activeOrder) modal.querySelector('[name=message]').value=message(input.value,activeOrder);
    if(input.id==='photo-input'||input.name==='detail') await previewPhoto();
    if(input.id==='persona') {
      if(busy) {input.value=persona;return;}
      busy=true;input.disabled=true;
      try {
        const next=await api('/api/workspace','GET',undefined,input.value);
        persona=input.value;data=next;
        storage.set('persona',persona);
        seen=new Set(storage.get(seenKey())||[]);
        await go('painel');
      } catch(error) {input.value=persona;notice(error.message,true);}
      finally {busy=false;input.disabled=false;}
    }
  });
  modal.addEventListener('click',event=>{if(event.target===modal&&!busy) modal.close();});
  modal.addEventListener('close',()=>{if(preview) URL.revokeObjectURL(preview);preview='';pendingPhoto=null;});
  return load();
}
if(publicMatch) {
  const token=publicMatch[1];
  api('/api/public/'+token).then(order=>{app.innerHTML=publicView(order);}).catch(()=>{app.innerHTML=publicView(null);});
} else {
  initInternal().catch(handleFatal);
  if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});
}
