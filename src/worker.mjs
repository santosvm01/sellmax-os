import {createState,action,publicOrder,project,Problem} from './demo.mjs';
import {demoRetention} from '../public/domain.js';

const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const tokenPath = new RegExp('^('+uuid+')\\.('+uuid+')$');
const idPattern = new RegExp('^'+uuid+'$');
const headers = {
  'x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY',
  'permissions-policy':'camera=(self), microphone=(), geolocation=()',
  'content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-robots-tag':'noindex, nofollow'
};
const json = (data,status=200) => Response.json(data,{status,headers:{...headers,'cache-control':'no-store'}});
const error = (status,message) => json({error:message},status);
const serveProblem = problem => problem instanceof Problem ? error(problem.status,problem.message) : error(500,'Não foi possível concluir a operação. Tente novamente.');
async function body(request) {
  if(!request.headers.get('content-type')?.startsWith('application/json')||!request.body) throw new Problem(415,'Formato inválido.');
  const reader=request.body.getReader();
  const decoder=new TextDecoder();
  let bytes=0, text='';
  try {
    for(;;) {
      const {done,value}=await reader.read();
      if(done) break;
      bytes+=value.length;
      if(bytes>28000) {await reader.cancel();throw new Problem(413,'Dados acima do limite da demonstração.');}
      text+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(text+decoder.decode());
  } catch(problem) {
    if(problem instanceof Problem) throw problem;
    throw new Problem(400,'Dados inválidos.');
  }
}

export class DemoWorkspace {
  constructor(ctx) {this.ctx=ctx;}
  async alarm() {await this.ctx.storage.deleteAll();}
  async fetch(request) {
    const path=new URL(request.url).pathname;
    try {
      if(path==='/rate') {
        const now=Date.now();
        const count=await this.ctx.storage.transaction(async storage=>{
          const state=await storage.get('rate')||{until:0,count:0};
          if(state.until<=now) {state.until=now+3600000;state.count=0;}
          state.count++;
          await storage.put('rate',state);
          return state.count;
        });
        if(count===1) await this.ctx.storage.setAlarm(now+3600000);
        return count<=24?json({ok:true}):error(429,'Limite temporário de novos ambientes atingido.');
      }
      if(path==='/init') {
        const result=await this.ctx.storage.transaction(async storage=>{
          if(await storage.get('workspace')) throw new Problem(409,'Ambiente já existe.');
          const state=createState();
          await storage.put('workspace',state);
          return {secret:state.secret,expires:state.data.expires};
        });
        await this.ctx.storage.setAlarm(Date.now()+demoRetention+1000);
        return json(result,201);
      }
      if(path==='/public') {
        const state=await this.ctx.storage.get('workspace');
        if(!state||state.data.expires<Date.now()) return error(404,'Este link demonstrativo expirou ou está indisponível.');
        return json(publicOrder(state.data,request.headers.get('x-public-token')));
      }
      if(!['/read','/write'].includes(path)) return error(404,'Endereço indisponível.');
      const persona=request.headers.get('x-demo-persona')||'sel';
      const authorize=state=>{
        if(!state||state.data.expires<Date.now()) throw new Problem(410,'O ambiente expirou. Abra uma nova demonstração.');
        if(state.secret!==request.headers.get('x-demo-key')) throw new Problem(403,'Ambiente indisponível.');
      };
      if(path==='/read') {
        const state=await this.ctx.storage.get('workspace');
        authorize(state);
        return json(project(state.data,persona));
      }
      const input=await body(request);
      if(!input||Array.isArray(input)||typeof input!=='object') return error(400,'Dados inválidos.');
      return await this.ctx.storage.transaction(async storage=>{
        const state=await storage.get('workspace');
        authorize(state);
        const id=action(state.data,persona,input);
        const result=project(state.data,persona);
        if(new TextEncoder().encode(JSON.stringify(state)).byteLength>750000)
          throw new Problem(409,'O ambiente fictício atingiu o limite de armazenamento.');
        await storage.put('workspace',state);
        return json({id,...result});
      });
    } catch(problem) {return serveProblem(problem);}
  }
}
export function createWorker(assets) {
  return {async fetch(request,env) {
    const url=new URL(request.url);
    const path=url.pathname;
    if(!path.startsWith('/api/')) {
      const asset=assets[path==='/'||path.startsWith('/acompanhar/')?'/index.html':path];
      if(!asset||!['GET','HEAD'].includes(request.method)) return error(404,'Página indisponível.');
      return new Response(request.method==='HEAD'?null:asset.body,{headers:{
        ...headers,'content-type':asset.type,'cache-control':path.startsWith('/acompanhar/')?'no-store':'no-cache'
      }});
    }
    const getObject=name=>env.DEMO.get(env.DEMO.idFromName(name));
    try {
      const origin=request.headers.get('origin');
      if(origin&&origin!==url.origin) return error(403,'Origem indisponível.');
      if(path==='/api/demo'&&request.method==='POST') {
        const ip=request.headers.get('cf-connecting-ip')||'local';
        const rate=await getObject('rate:'+ip).fetch('https://demo.internal/rate');
        if(!rate.ok) return rate;
        const id=crypto.randomUUID();
        const result=await getObject(id).fetch('https://demo.internal/init');
        if(!result.ok) return result;
        return json({id,...await result.json()},201);
      }
      if(path.startsWith('/api/public/')&&request.method==='GET') {
        const token=tokenPath.exec(path.slice(12));
        if(!token) return error(404,'Link de acompanhamento inválido.');
        return getObject(token[1]).fetch('https://demo.internal/public',{headers:{'x-public-token':token[2]}});
      }
      if(path==='/api/workspace'&&['GET','POST'].includes(request.method)) {
        const id=request.headers.get('x-demo-id')||'';
        const key=request.headers.get('x-demo-key')||'';
        if(!idPattern.test(id)||!idPattern.test(key)) return error(403,'Ambiente indisponível.');
        const input=request.method==='POST'?JSON.stringify(await body(request)):undefined;
        return getObject(id).fetch('https://demo.internal/'+(input===undefined?'read':'write'),{
          method:request.method,headers:{'content-type':'application/json','x-demo-persona':request.headers.get('x-demo-persona')||'sel','x-demo-key':key},body:input
        });
      }
      return error(404,'Endereço indisponível.');
    } catch(problem) {return serveProblem(problem);}
  }};
}
