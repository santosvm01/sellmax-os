# Sellmax OS

Demonstração de uma oficina de celulares, da entrada do aparelho à retirada. Abra a [versão publicada no Cloudflare](https://sellmax-os.vieiramoises002.workers.dev/) e use o seletor no topo para testar os perfis.

## Roteiro de apresentação

1. Abra a OS-1048 e mostre o link de acompanhamento no celular.
2. Como funcionária, cadastre um cliente com DDD 00 ou selecione um dos cadastros fictícios. Crie uma OS e atribua a Carlos.
3. Troque para Técnico · Carlos. Registre diagnóstico, anexe uma imagem fictícia e avance a etapa.
4. Volte à administradora. Consulte o histórico e as notificações. Registre o orçamento, revise os campos públicos e prepare o WhatsApp para o número da OS.
5. Abra o acompanhamento em outra sessão. Revogue o link e teste o endereço anterior novamente.

## Executar localmente

Requer Node.js 22+ e um navegador atual. O projeto usa módulos nativos e dispensa dependências de execução externas.

```sh
npm run build
npm start
```

Abra `http://127.0.0.1:8787`. O servidor local emula o armazenamento transacional em memória. Ele preserva os dados durante recarregamentos da página e usa um ambiente novo após reiniciar o processo.

```sh
npm test
python tests/http-smoke.py
```

O teste HTTP aceita `SELLMAX_TEST_ORIGIN` e cria um ambiente fictício próprio. A suíte de navegador requer Python com Playwright, Pillow e Chromium. Defina `SELLMAX_CHROME` se quiser indicar um executável específico.

```sh
python tests/browser-flow.py
```

## Publicação

O Worker independente `sellmax-os` serve a interface e a API. `npm run build` gera o módulo implantável `dist/worker.mjs`. Configure o binding `DEMO` como Durable Object da classe exportada `DemoWorkspace`. O primeiro deploy usa uma migração `v1` com `new_sqlite_classes: ["DemoWorkspace"]`. Atualizações preservam a mesma classe e o binding.

O Cloudflare Durable Objects persiste as ordens fictícias. Cada ambiente tem sua própria chave aleatória, sete dias de duração, limite de 48 OS, limite de 40 clientes, limite de 20 perfis e expiração pelo servidor. A criação de ambientes tem limite por IP. A chave privada do ambiente fica no navegador que o criou. O acompanhamento usa um token separado, gerado aleatoriamente e revogável. A página pública recebe somente a projeção autorizada.

A troca de perfis faz parte da apresentação. O servidor aplica as permissões do perfil selecionado nessa sessão de teste, filtra as ordens do técnico e exclui dados financeiros das respostas técnicas. O histórico é gravado pela API na mesma transação da alteração. As fotos são comprimidas e salvas localmente em IndexedDB. Os documentos usam os dados da ordem aberta.

## Antes de usar dados reais

A publicação aceita somente o fluxo demonstrativo. Para produção, crie o projeto Supabase independente, implemente autenticação por telefone, troca inicial de senha, desativação de sessões e políticas RLS. Separe os campos comerciais dos dados técnicos no banco e cubra as duas camadas com testes de acesso. Substitua a seleção de perfis por sessões autenticadas.

O R2 está desativado na conta escolhida. Depois da autorização para ativá-lo, crie `sellmax-os-fotos` privado e associe seus metadados à OS no Supabase. Valide formato, tamanho e conteúdo no backend, com autorização por OS e por fotografia pública. A atualização por WhatsApp usa o número do cliente vinculado à OS e inclui a etapa atual e o link ativo. Os telefones fictícios com DDD 00 exibem apenas a prévia. Com um WhatsApp válido em produção, a tela abre a conversa no número cadastrado para a equipe revisar e enviar pelo aplicativo. O número comercial da assistência pode ser configurado futuramente para o botão de contato exibido ao cliente.

Gemini permanece pendente. O modelo `gemini-3.1-flash-lite` tem entrada e saída no plano gratuito segundo a [tabela oficial](https://ai.google.dev/gemini-api/docs/pricing). Consulte os [limites ativos do projeto](https://ai.google.dev/gemini-api/docs/rate-limits) no Google AI Studio antes de habilitar. O [tratamento de dados do plano gratuito](https://ai.google.dev/gemini-api/terms) exige manter conteúdo pessoal e confidencial fora das chamadas. Uma integração de produção precisa de chave no backend, remoção de informações sensíveis, cotas por perfil e confirmação antes de aplicar sugestões.

Consumo de R2, backups, alertas operacionais, métricas da conta e relatórios avançados de produção ficam pendentes. A publicação usa um Worker compatível com o plano gratuito e não fez upgrade de plano nem ativou cobrança. Confira as [cotas do Workers e Durable Objects](https://developers.cloudflare.com/workers/platform/pricing/) antes de operar com volume real.
