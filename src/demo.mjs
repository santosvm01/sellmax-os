import {allowedSteps,closed,demoPhone,fields,finalValue,priority,roles,status,technicalFields} from '../public/domain.js';
import {seed} from './seed.mjs';

export class Problem extends Error {
  constructor(status,message) {super(message);this.status=status;}
}
const ensure = (valid,message,code=400) => {if(!valid) throw new Problem(code,message);};
const safe = (value,max=1500) => {
  ensure(typeof value==='string' && value.length<=max,'Confira o tamanho e o tipo dos campos.');
  return value.trim();
};
const read = (rows,id,message) => {
  const item=rows.find(item=>item.id===id);
  ensure(item,message,404);
  return item;
};
const labels = order => Object.fromEntries(Object.keys(fields).filter(key=>Object.hasOwn(order,key)).map(key=>[key,order[key]]));
const summary = order => ({id:order.id,number:order.number,created:order.created,updated:order.updated,version:order.version});
const techView = order => ({
  ...summary(order),
  ...Object.fromEntries(['brand','model','color','issue','condition','checklist','accessories','technician','priority','due','status',...technicalFields].map(key=>[key,order[key]])),
  events:order.events.filter(event=>event.field==='status'||event.field==='localPhoto'||technicalFields.includes(event.field))
});
function formatEvent(order,actor,{action,field,from,to,public:visible=false}) {
  return {id:crypto.randomUUID(),at:new Date().toISOString(),actor:actor.name,role:actor.role,action,field,from,to,public:visible};
}
function record(order,actor,event) {
  order.events.unshift(formatEvent(order,actor,event));
}
export function project(state,persona) {
  const actor = read(state.staff,persona,'Perfil de demonstração indisponível.');
  ensure(actor.active,'Este perfil foi desativado.',403);
  if(actor.role==='tech') return {actor,staff:[actor],customers:[],orders:state.orders.filter(order=>order.technician===actor.id).map(techView),expires:state.expires};
  const staff=actor.role==='staff'?state.staff.filter(person=>person.role==='tech'||person.id===actor.id):state.staff;
  const orders=state.orders.map(order=>({...summary(order),...labels(order),by:order.by,token:order.token,events:order.events}));
  const result={actor,staff,customers:state.customers,orders,expires:state.expires};
  if(actor.role==='owner') {
    result.metrics={
      orders:state.orders.length,
      customers:state.customers.length,
      profiles:state.staff.filter(person=>person.active).length,
      events:state.orders.reduce((total,order)=>total+order.events.length,0),
      payloadBytes:new TextEncoder().encode(JSON.stringify(state)).byteLength
    };
  }
  return result;
}
export function publicOrder(state,token) {
  const order=state.orders.find(order=>order.token===token);
  ensure(order,'Acompanhamento indisponível. Peça um novo link à assistência.',404);
  return {
    number:order.number,brand:order.brand,model:order.model,status:order.status,due:order.due,
    diagnosis:order.publicDiagnosis,note:order.publicNote,warranty:order.warranty,
    quote:order.publicQuote && order.quote ? finalValue(order) : null,
    events:order.events.filter(event=>event.public).map(event=>({at:event.at,label:status[event.to]||event.action,
      text:event.field==='publicNote'?event.to:undefined}))
  };
}
function addCustomer(state,values) {
  ensure(state.customers.length<40,'Limite de clientes deste ambiente atingido.');
  const name=safe(values.name,90), phone=safe(values.phone,20);
  ensure(name.length>=2,'Informe um nome fictício.');
  ensure(demoPhone.test(phone),'Use um telefone fictício com DDD 00. Exemplo: (00) 90000-1020.');
  const normalized=phone.replace(/\D/g,'');
  ensure(!state.customers.some(customer=>customer.phone===normalized),'Esse telefone fictício já está cadastrado.');
  const customer={id:crypto.randomUUID(),name,phone:normalized};
  state.customers.unshift(customer);
  return customer;
}
function sanitize(state,values,keys) {
  ensure(values && typeof values==='object' && !Array.isArray(values),'Dados inválidos.');
  const clean={};
  for(const [key,value] of Object.entries(values)) {
    ensure(keys.includes(key),'Campo indisponível para este perfil.',403);
    if(key==='customer') clean[key]=read(state.customers,value,'Selecione um cliente.').id;
    else if(key==='technician') {
      ensure(!value||state.staff.some(p=>p.id===value&&p.role==='tech'&&p.active),'Selecione um técnico ativo.');
      clean[key]=value || '';
    } else if(['quote','discount','paid','warranty'].includes(key)) {
      ensure(Number.isInteger(value)&&value>=0&&value<=(key==='warranty'?3650:1000000),'Confira os valores.');
      clean[key]=value;
    } else if(['approved','publicQuote'].includes(key)) {
      ensure(typeof value==='boolean','Seleção inválida.');
      clean[key]=value;
    } else if(key==='status'||key==='priority') {
      ensure(Object.hasOwn(key==='status'?status:priority,value),'Seleção inválida.');
      clean[key]=value;
    } else {
      clean[key]=safe(value,['model','brand','serial','color','due'].includes(key)?90:1200);
      if(key==='due') ensure(!clean[key]||/^\d{4}-\d{2}-\d{2}$/.test(clean[key])&&spDateValid(clean[key]),'Previsão inválida.');
    }
  }
  return clean;
}
const spDateValid = value => Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
const registerFields=Object.keys(fields).filter(key=>key!=='status');
export function action(state,persona,body) {
  const {actor}=project(state,persona);
  const {type,id,values}=body;
  const commercial=actor.role!=='tech';
  const manager=['admin','owner'].includes(actor.role);
  if(type==='customer') {
    ensure(commercial,'Ação reservada ao atendimento.',403);
    return addCustomer(state,values).id;
  }
  if(type==='member') {
    ensure(manager,'Ação restrita à administração.',403);
    ensure(state.staff.length<20,'Limite de perfis do ambiente atingido.');
    const name=safe(values.name,90);
    ensure(name.length>=2&&['staff','tech',...(actor.role==='owner'?['admin']:[])].includes(values.role),'Confira o nome e perfil.');
    const person={id:crypto.randomUUID(),name,role:values.role,active:true};
    state.staff.push(person);
    return person.id;
  }
  if(type==='toggle') {
    ensure(manager,'Ação restrita à administração.',403);
    const person=read(state.staff,id,'Usuário indisponível.');
    ensure(person.id!==persona&&person.role!=='owner'&&(actor.role==='owner'||person.role!=='admin')&&!['sel','lia','car','bia'].includes(person.id),
      'Os perfis de apresentação são fixos. Cadastre um perfil para testar a desativação.',403);
    person.active=!person.active;
    return person.id;
  }
  if(type==='create') {
    ensure(commercial,'Ação reservada ao atendimento.',403);
    ensure(state.orders.length<48,'Limite de ordens deste ambiente atingido.');
    const input={...values};
    if(input.newCustomer) input.customer=addCustomer(state,input.newCustomer).id;
    delete input.newCustomer;
    const clean=sanitize(state,input,registerFields);
    ensure(clean.customer&&clean.brand&&clean.model&&clean.issue,'Preencha cliente, marca, modelo e defeito.');
    const at=new Date().toISOString();
    const order={priority:'normal',quote:0,discount:0,paid:0,warranty:90,...clean,
      id:crypto.randomUUID(),number:state.next++,status:'received',created:at,updated:at,by:persona,version:1,token:crypto.randomUUID(),events:[]};
    ensure(order.discount<=order.quote&&order.paid<=finalValue(order),'Confira orçamento, desconto e pagamento.');
    record(order,actor,{action:'Ordem aberta',field:'status',to:'received',public:true});
    if(order.technician) record(order,actor,{action:'Atribuída na abertura',field:'technician',to:order.technician});
    state.orders.unshift(order);
    return order.id;
  }
  const order=read(state.orders.filter(order=>commercial||order.technician===persona),id,'Ordem indisponível.');
  if(type==='track' || type==='revoke' || type==='whatsapp' || type==='local-photo') {
    ensure(commercial || type==='local-photo','Ação reservada ao atendimento.',403);
    if(type==='local-photo') ensure(!closed.includes(order.status)||commercial,'Esta etapa técnica já foi encerrada.',403);
    if(type==='whatsapp') ensure(order.token,'Gere um link ativo para preparar o WhatsApp.',409);
    if(type==='track'&&!order.token) order.token=crypto.randomUUID();
    if(type==='revoke') order.token=null;
    const messages={track:'Link gerado',revoke:'Link revogado',whatsapp:'Mensagem preparada para WhatsApp','local-photo':'Foto demonstrativa salva no dispositivo'};
    record(order,actor,{action:messages[type],field:type==='local-photo'?'localPhoto':undefined});
  } else {
    ensure(type==='edit','Ação inválida.');
    ensure(body.version===order.version,'A ordem mudou em outra sessão. Atualize e tente novamente.',409);
    const keys=commercial?[...registerFields,'status']:[...technicalFields,'status'];
    const clean=sanitize(state,values,keys);
    if(clean.status&&clean.status!==order.status) {
      ensure(allowedSteps(order,actor.role).includes(clean.status),'Transição indisponível para esta etapa ou perfil.',403);
    }
    if(!commercial&&closed.includes(order.status)) throw new Problem(403,'Esta etapa técnica já foi encerrada.');
    const next={...order,...clean};
    ensure(next.brand&&next.model&&next.issue,'Preencha marca, modelo e defeito.');
    ensure((next.discount||0)<=(next.quote||0)&&(next.paid||0)<=finalValue(next),'Confira orçamento, desconto e pagamento.');
    if(clean.status==='delivered'&&next.quote>0) ensure(next.approved,'Registre a aprovação do orçamento antes da entrega.');
    for(const [field,to] of Object.entries(clean)) {
      if((order[field]??'')===to) continue;
      record(order,actor,{action:field==='status'?'Etapa atualizada':'Campo atualizado',field,from:order[field],to,public:field==='status'||field==='publicNote'});
      order[field]=to;
    }
    order.version++;
    order.updated=new Date().toISOString();
  }
  return order.id;
}
export function createState() {
  return {secret:crypto.randomUUID(),data:seed()};
}
