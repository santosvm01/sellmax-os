"""Smoke tests for a fresh fictional workspace on local or deployed Sellmax OS."""
import json
import os
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from uuid import uuid4

origin = os.environ.get("SELLMAX_TEST_ORIGIN", "http://127.0.0.1:8787")

def call(path, code=200, method="GET", values=None, headers=None):
    request = Request(
        origin + path, method=method, headers={"User-Agent": "curl/8.5.0", "Content-Type": "application/json", **(headers or {})},
        data=json.dumps(values).encode() if values is not None else None
    )
    try:
        response = urlopen(request, timeout=20)
        assert response.status == code, (path, response.status, code)
    except HTTPError as error:
        assert error.code == code, (path, error.code, code)
        response = error
    return json.loads(response.read())

workspace = call("/api/demo", 201, "POST")
auth = {"x-demo-id": workspace["id"], "x-demo-key": workspace["secret"]}
def state(person, code=200):
    return call("/api/workspace", code=code, headers={**auth, "x-demo-persona": person})
def command(person, what, code=200, **params):
    return call("/api/workspace", code, "POST", {"type": what, **params}, {**auth, "x-demo-persona": person})
def order(data, id):
    return next(row for row in data["orders"] if row["id"] == id)

admin = state("sel")
assert len(admin["orders"]) >= 8
member = command("sel", "member", values={"name":"Lia Exemplo QA", "role":"staff"})["id"]
bench = command("sel", "member", values={"name":"Alex Exemplo QA", "role":"tech"})["id"]
customer = command(member, "customer", values={"name":"Cliente Exemplo QA", "phone":"(00) 90000-2998"})["id"]
new = command(member, "create", values={"customer":customer,"brand":"Samsung","model":"Galaxy A55 Teste","issue":"Simulação de tela trincada","notes":"TEXTO_INTERNO","quote":24000,"technician":bench})["id"]
data = state(member)
assert order(data,new)["events"][0]["action"] == "Atribuída na abertura"
assert order(data,new)["events"][0]["to"] == bench
version = order(data,new)["version"]
original_token = order(data,new)["token"]
public_path = f"/api/public/{workspace['id']}.{original_token}"
assert new not in [item["id"] for item in state("bia")["orders"]]
assert state(bench)["orders"][0]["id"] == new
assert not {"quote","paid","customer","notes","token"} & set(state(bench)["orders"][0])
command(bench,"edit",403,id=new,version=version,values={"quote":10000})
command("bia","edit",404,id=new,version=version,values={"status":"diagnostic"})
command(bench,"edit",403,id=new,version=version,values={"status":"delivered"})
command(bench,"edit",id=new,version=version,values={"status":"diagnostic","diagnosis":"Interno apenas"})
readback = order(state(member),new)
assert readback["events"][0]["actor"] == "Alex Exemplo QA"
assert readback["events"][0]["role"] == "tech"
assert readback["status"] == "diagnostic"
snapshot = call(public_path)
assert snapshot["status"] == "diagnostic"
assert snapshot["quote"] is None
assert "TEXTO_INTERNO" not in str(snapshot) and "Interno apenas" not in str(snapshot)
assert not {"customer","eventsInternal","token","paid","actor"} & set(snapshot)
other = call("/api/demo", 201, "POST")
call(f"/api/public/{other['id']}.{original_token}", 404)
call(f"/api/public/{workspace['id']}.{uuid4()}", 404)
call("/api/workspace",403,headers={**auth, "x-demo-key":str(uuid4())})
command(member,"edit",409,id=new,version=version,values={"status":"repair"})
readback = order(command(member,"edit",id=new,version=readback["version"],values={"publicDiagnosis":"Tela em avaliação","publicQuote":True,"quote":21950}),new)
snapshot = call(public_path)
assert snapshot["diagnosis"] == "Tela em avaliação" and snapshot["quote"] == 21950
record = order(command(member,"whatsapp",id=new),new)
assert record["events"][0]["action"] == "Mensagem preparada para WhatsApp"
command(member,"revoke",id=new)
call(public_path,404)
regenerated = order(command(member,"track",id=new),new)
assert regenerated["token"] != original_token
call(f"/api/public/{workspace['id']}.{regenerated['token']}")
command("sel","toggle",id=bench)
state(bench,403)
command("sel","toggle",403,id="owner")
manifest=call("/manifest.webmanifest")
assert manifest["display"]=="standalone" and len(manifest["icons"])==3
with urlopen(Request(origin+"/sw.js",headers={"User-Agent":"curl/8.5.0"}),timeout=20) as response:
    assert b"skipWaiting" in response.read()
print("PASS: equipe, cliente, OS, atribuição, isolamento, valores, diagnóstico, auditoria, orçamento, WhatsApp registrado, acompanhamento, revogação, bloqueio de perfil, persistência e manifest.")
