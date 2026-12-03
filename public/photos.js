const open = () => new Promise((resolve,reject)=>{
  const request=indexedDB.open('sellmax-os-demo-photos',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('photos',{keyPath:'id'}).createIndex('order','order');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(new Error('O dispositivo não permitiu o armazenamento de fotos.'));
});
export async function listPhotos(order) {
  const db=await open();
  try {
    return await new Promise((resolve,reject)=>{
      const request=db.transaction('photos').objectStore('photos').index('order').getAll(order);
      request.onsuccess=()=>resolve(request.result.filter(photo=>photo.expires>Date.now()));
      request.onerror=()=>reject(request.error);
    });
  } finally {db.close();}
}
export async function savePhoto(photo) {
  const db=await open();
  try {
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction('photos','readwrite');
      transaction.oncomplete=resolve;
      transaction.onerror=()=>reject(new Error('Não foi possível salvar a foto no dispositivo.'));
      const store=transaction.objectStore('photos');
      const cursor=store.openCursor();
      cursor.onsuccess=()=>{
        const row=cursor.result;
        if(!row) {store.put(photo);return;}
        if(row.value.expires<=Date.now()) row.delete();
        row.continue();
      };
    });
  } finally {db.close();}
}
export async function compress(file,detail=false) {
  if(!file.size||file.size>18000000||!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Selecione JPEG, PNG ou WebP de até 18 MB.');
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const baseScale=Math.min(1,(detail?2000:1600)/Math.max(bitmap.width,bitmap.height));
  const byteLimit=detail?470000:250000;
  try {
    for(const resolution of [1,.8,.64,.5]) {
      const scale=baseScale*resolution;
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext('2d',{alpha:false});
      context.fillStyle='#fff';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      for(let quality=detail?.86:.75;quality>=.34;quality-=.08) {
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
        if(blob?.type!=='image/webp') throw new Error('Este navegador não conseguiu gerar a imagem WebP.');
        if(blob.size<=byteLimit) return blob;
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error('A imagem passou do limite. Recorte a foto ou tente outra.');
}
