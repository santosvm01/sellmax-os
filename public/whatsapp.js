export function whatsappContact(phone) {
  const digits=String(phone??'').replace(/\D/g,'');
  const local=digits.length>=12&&digits.startsWith('55')?digits.slice(2):digits;
  const example=local.startsWith('00');
  const valid=example?/^00(?:\d{8}|9\d{8})$/:/^[1-9]\d(?:[2-8]\d{7}|9\d{8})$/;
  return valid.test(local)?{number:'55'+local,example}:null;
}

export function whatsappLink(contact,message) {
  if(!contact||contact.example) return null;
  return 'https://wa.me/'+contact.number+'?text='+encodeURIComponent(message);
}
