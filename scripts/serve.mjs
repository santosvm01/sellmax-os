import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import worker,{DemoWorkspace} from '../dist/worker.mjs';

const instances=new Map();
const environment={DEMO:{
  idFromName:name=>name,
  get(name) {
    if(!instances.has(name)) {
      const data=new Map();
      let pending=Promise.resolve();
      const storage={
        get:async key=>structuredClone(data.get(key)),
        put:async(key,value)=>data.set(key,structuredClone(value)),
        setAlarm:async()=>{},
        deleteAll:async()=>data.clear(),
        transaction:fn=>{
          const current=pending.then(()=>fn(storage));
          pending=current.catch(()=>{});
          return current;
        }
      };
      instances.set(name,new DemoWorkspace({storage}));
    }
    return {fetch:(url,options)=>instances.get(name).fetch(new Request(url,options))};
  }
}};
const port=Number(process.env.SELLMAX_PORT||8787);
createServer(async (req,res)=>{
  const url='http://'+req.headers.host+req.url;
  const request=new Request(url,{method:req.method,headers:req.headers,
    body:['GET','HEAD'].includes(req.method)?undefined:Readable.toWeb(req),duplex:'half'});
  const response=await worker.fetch(request,environment);
  res.writeHead(response.status,Object.fromEntries(response.headers));
  if(response.body) Readable.fromWeb(response.body).pipe(res);
  else res.end();
}).listen(port,'127.0.0.1',()=>console.log('Sellmax OS em http://127.0.0.1:'+port));
