export const status = {
  received:'Recebido', diagnostic:'Em diagnóstico', approval:'Aguardando aprovação',
  parts:'Aguardando peças', repair:'Em manutenção', testing:'Em testes',
  ready:'Pronto para retirada', delivered:'Entregue', cancelled:'Cancelado',
  impossible:'Sem reparo', refused:'Orçamento recusado', warranty:'Retorno em garantia'
};
export const transitions = {
  received:['diagnostic','cancelled'], diagnostic:['approval','parts','repair','impossible','cancelled'],
  approval:['repair','parts','refused','cancelled'], parts:['diagnostic','repair','cancelled'],
  repair:['parts','testing','impossible','cancelled'], testing:['repair','ready','impossible'],
  ready:['delivered','testing','cancelled'], delivered:['warranty'], cancelled:[], impossible:[],
  refused:['approval'], warranty:['diagnostic','repair','cancelled']
};
export const closed = ['delivered','cancelled','impossible','refused'];
export const techSteps = ['diagnostic','approval','parts','repair','testing','ready','impossible'];
export const roles = {owner:'Owner',admin:'Administrador',staff:'Funcionário',tech:'Técnico'};
export const priority = {normal:'Normal',high:'Alta',urgent:'Urgente'};
export const fields = {
  customer:'Cliente', brand:'Marca', model:'Modelo', color:'Cor', serial:'IMEI / série fictício',
  issue:'Defeito relatado', condition:'Condição de entrada', checklist:'Checklist físico',
  accessories:'Acessórios entregues', technician:'Técnico responsável', priority:'Prioridade',
  due:'Previsão', status:'Status', diagnosis:'Diagnóstico interno', procedure:'Procedimentos',
  parts:'Peças necessárias', tests:'Resultados dos testes', notes:'Observações internas',
  publicDiagnosis:'Diagnóstico público', publicNote:'Atualização pública', quote:'Orçamento',
  discount:'Desconto', paid:'Pagamento acumulado', approved:'Aprovação', publicQuote:'Exibir orçamento',
  warranty:'Garantia (dias)'
};
export const technicalFields = ['diagnosis','procedure','parts','tests'];
export const demoPhone = /^\(?00\)?[ -]?9?\d{4}[ -]?\d{4}$/;
export const demoRetention = 7 * 86400000;
export const finalValue = order => Math.max(0, (order.quote || 0) - (order.discount || 0));
export const money = cents => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format((cents || 0)/100);
export const spDate = value => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(value);
export const allowedSteps = (order, role) => transitions[order.status].filter(step => role !== 'tech' || techSteps.includes(step));
