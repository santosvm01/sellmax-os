import {demoRetention,spDate} from '../public/domain.js';
const names = ['Mariana Exemplo','Felipe Exemplo','Ana Exemplo','Lucas Exemplo','Bianca Exemplo','Rafael Exemplo','Isabela Exemplo','Diego Exemplo','Renata Exemplo','André Exemplo','Vera Exemplo','Daniel Exemplo','Camila Exemplo'];
const jobs = [
  ['Apple','iPhone 13','ready','high','Tela trincada após queda.','Troca do conjunto de tela concluída.','car',34900,0],
  ['Samsung','Galaxy A54','repair','normal','Bateria descarrega em poucas horas.','Bateria com autonomia reduzida.','bia',21900,2],
  ['Motorola','Moto G84','approval','high','Aparelho não carrega.','Conector de carga apresenta falha.','car',18900,1],
  ['Apple','iPhone 11','parts','normal','Câmera traseira sem imagem.','Módulo da câmera precisa ser substituído.','bia',25900,3],
  ['Xiaomi','Redmi Note 12','diagnostic','urgent','Reinicia durante o uso.','','car',0,0],
  ['Samsung','Galaxy S22','received','normal','Alto-falante com som intermitente.','','',0,2],
  ['Apple','iPhone XR','testing','normal','Visor com falhas no toque.','Tela substituída.','car',27900,1],
  ['Samsung','Galaxy A32','delivered','normal','Conector com mau contato.','Limpeza e revisão concluídas.','bia',11900,0],
  ['Apple','iPhone 12','repair','high','Vidro traseiro danificado.','Substituição do vidro em andamento.','car',29900,-1],
  ['Motorola','Moto G73','approval','normal','Sem áudio nas chamadas.','Falante interno deve ser substituído.','bia',14900,1],
  ['Samsung','Galaxy A35','repair','high','Tela apagada ao receber chamadas.','Sensor de proximidade em revisão.','bia',20900,2],
  ['Xiaomi','Redmi 13C','received','normal','Botão liga/desliga falhando.','','',0,4],
  ['Apple','iPhone SE','delivered','normal','Botão lateral com mau contato.','Flex substituído e testado.','car',13900,-2]
];
export function seed(now=Date.now()) {
  const staff = [
    {id:'owner',name:'Moisés · Demonstração',role:'owner',active:true},
    {id:'sel',name:'Selma · Demonstração',role:'admin',active:true},
    {id:'lia',name:'Lívia Exemplo',role:'staff',active:true},
    {id:'car',name:'Carlos Exemplo',role:'tech',active:true},
    {id:'bia',name:'Bianca Exemplo',role:'tech',active:true}
  ];
  const customers = names.map((name,i)=>({id:'client-'+i,name,phone:'009000010'+String(i).padStart(2,'0')}));
  const orders = jobs.map(([brand,model,status,priority,issue,diagnosis,technician,quote,days],i)=>{
    const created = new Date(now-(i+1)*4300000).toISOString();
    const updated = new Date(now-i*690000-120000).toISOString();
    return {id:crypto.randomUUID(),number:1048-i,customer:customers[i].id,brand,model,status,priority,issue,diagnosis,
      technician,quote,created,updated,by:'lia',version:1,paid:status==='delivered'?quote:0,discount:0,approved:quote>0&&status!=='approval',
      warranty:90,publicQuote:quote>0,publicDiagnosis:diagnosis,publicNote:status==='ready'?'Os testes foram concluídos. O aparelho está disponível na loja.':'',
      due:spDate(new Date(now+days*86400000)),token:crypto.randomUUID(),events:[
        ...(status==='received'?[]:[{id:crypto.randomUUID(),at:updated,actor:technician?staff.find(p=>p.id===technician).name:staff[2].name,role:technician?'tech':'staff',action:'Etapa atualizada',field:'status',from:'received',to:status,public:true}]),
        {id:crypto.randomUUID(),at:created,actor:staff[2].name,role:'staff',action:'Ordem aberta',field:'status',to:'received',public:true}
      ]};
  });
  return {customers,staff,orders,next:1049,expires:now+demoRetention};
}
