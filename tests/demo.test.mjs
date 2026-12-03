import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,project,publicOrder} from '../src/demo.mjs';
import {seed} from '../src/seed.mjs';
import {whatsappContact,whatsappLink} from '../public/whatsapp.js';

test('perfis, cadastro em transação, atribuição, auditoria e acompanhamento',()=>{
  const state=seed();
  const technician=action(state,'sel',{type:'member',values:{role:'tech',name:'Nina Exemplo'}});
  const staff=action(state,'sel',{type:'member',values:{role:'staff',name:'Paulo Exemplo'}});
  const customer=action(state,staff,{type:'customer',values:{name:'Cliente Exemplo',phone:'(00) 90000-1990'}});
  assert.throws(()=>action(state,staff,{type:'customer',values:{name:'Duplicado Exemplo',phone:'00900001990'}}),/já está cadastrado/);
  const id=action(state,staff,{type:'create',values:{customer,brand:'Motorola',model:'Moto G',issue:'Tela apagada',
    technician,notes:'Observação reservada',quote:19000,due:'2026-12-08'}});
  assert.equal(project(state,technician).orders.length,1);
  assert.equal(project(state,'bia').orders.some(order=>order.id===id),false);
  const first=project(state,technician).orders[0];
  for(const field of ['quote','paid','customer','notes','token']) assert.equal(Object.hasOwn(first,field),false);
  assert.throws(()=>action(state,technician,{type:'edit',id,version:first.version,values:{quote:20000}}),/Campo indisponível/);
  assert.throws(()=>action(state,technician,{type:'edit',id,version:first.version,values:{status:'delivered'}}),/Transição indisponível/);
  action(state,technician,{type:'edit',id,version:first.version,values:{status:'diagnostic',diagnosis:'Diagnóstico reservado'}});
  assert.throws(()=>action(state,staff,{type:'edit',id,version:first.version,values:{status:'cancelled'}}),/mudou em outra sessão/);
  const second=project(state,staff).orders.find(order=>order.id===id);
  assert.equal(second.events[0].actor,'Nina Exemplo');
  assert.equal(second.events[0].role,'tech');
  const before=publicOrder(state,second.token);
  assert.equal(before.diagnosis,undefined);
  assert.equal(before.quote,null);
  assert.equal(before.events[0].label,'Em diagnóstico');
  assert.equal(Object.hasOwn(before.events[0],'actor'),false);
  action(state,staff,{type:'edit',id,version:second.version,values:{publicDiagnosis:'Tela em avaliação',publicQuote:true}});
  assert.equal(publicOrder(state,second.token).quote,19000);
  assert.equal(publicOrder(state,second.token).diagnosis,'Tela em avaliação');
  action(state,staff,{type:'whatsapp',id});
  assert.equal(project(state,staff).orders.find(order=>order.id===id).events[0].action,'Mensagem preparada para WhatsApp');
  action(state,staff,{type:'revoke',id});
  assert.throws(()=>action(state,staff,{type:'whatsapp',id}),/link ativo/);
  assert.throws(()=>publicOrder(state,second.token),/indisponível/);
  action(state,staff,{type:'track',id});
  assert.notEqual(project(state,staff).orders.find(order=>order.id===id).token,second.token);
  action(state,'sel',{type:'toggle',id:technician});
  assert.throws(()=>project(state,technician),/desativado/);
  assert.throws(()=>action(state,'sel',{type:'toggle',id:'owner'}),/perfis de apresentação/);
});

test('WhatsApp abre a conversa do número cadastrado e mantém telefones fictícios em prévia',()=>{
  const message='OS-1048 · Em diagnóstico\nhttps://example.com/acompanhar/abc';
  const contact=whatsappContact('(13) 90000-1234');
  assert.deepEqual(whatsappContact('+55 (13) 90000-1234'),contact);
  assert.equal(whatsappContact('(55) 90000-1234').number,'5555900001234');
  const url=new URL(whatsappLink(contact,message));
  assert.equal(url.origin,'https://wa.me');
  assert.equal(url.pathname,'/5513900001234');
  assert.equal(url.searchParams.get('text'),message);
  assert.equal(whatsappLink(whatsappContact('(00) 90000-1234'),message),null);
  assert.equal(whatsappContact('1234'),null);
});
