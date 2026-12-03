# Validação da demonstração

Testes executados em 3 de dezembro de 2026 com dados fictícios. As verificações automatizadas de interface usaram Chromium. A versão pública também foi aberta no navegador e validada pelo dashboard, pela OS-1048 e pelo acompanhamento anônimo.

| # | Fluxo solicitado | Resultado |
| ---: | --- | --- |
| 1 | Administradora cria funcionário | Aprovado na interface e na API da demonstração |
| 2 | Administradora cria técnico | Aprovado na interface e na API da demonstração |
| 3 | Funcionário cadastra cliente | Aprovado com telefone fictício de DDD 00 |
| 4 | Funcionário cria OS | Aprovado na interface e na API da demonstração |
| 5 | Funcionário atribui técnico | Aprovado na abertura da OS, com registro no histórico e exibição na bancada da técnica selecionada |
| 6 | Técnico vê somente suas ordens | Aprovado na interface e na projeção da API |
| 7 | Técnico fica sem valores | Aprovado na projeção e no bloqueio à edição de valores |
| 8 | Técnico registra diagnóstico | Aprovado com diagnóstico interno e publicação independente |
| 9 | Técnico adiciona foto | Aprovado para seleção de arquivo e gravação local. A câmera física não foi testada |
| 10 | Técnico atualiza status | Aprovado para etapa permitida. A API bloqueou a entrega pelo técnico |
| 11 | Histórico registra responsável | Aprovado com nome, perfil e data |
| 12 | Funcionário recebe atualização | Aprovado na central de notificações da demonstração |
| 13 | Funcionário registra orçamento | Aprovado, inclusive na projeção pública quando autorizado |
| 14 | Funcionário abre WhatsApp | Aprovado para destinatário da OS, status atual, revisão, link e registro do preparo. O número fictício fica em prévia. A URL direta para um número válido foi verificada sem disparar mensagem |
| 15 | Cliente acessa seu link | Aprovado em sessão independente e pelo site publicado |
| 16 | Cliente vê os dados autorizados | Aprovado com diagnóstico público, orçamento autorizado e linha do tempo |
| 17 | Link fica restrito à própria OS | Aprovado com tokens inválidos, ambientes diferentes e link revogado |
| 18 | Foto é comprimida | Aprovado para conversão WebP, prévia, redução adaptativa e gravação local. Upload ao R2 pendente |
| 19 | Usuário desativado perde acesso | Aprovado para perfil demonstrativo desativado pelo servidor. Sessão autenticada de produção pendente |
| 20 | Dados permanecem ao recarregar | Aprovado para ordens, histórico, atribuição e foto local |
| 21 | Interface se adapta a celulares | Dashboard verificado em 360, 390, 430, 768 e 1440 px, OS em 360 px e acompanhamento em 390 px |
| 22 | Impressão sem cortes no caso testado | Aprovado em PDFs A4 e 80 mm com dados da OS. Impressora física pendente |
| 23 | Sistema funciona sem Gemini | Aprovado em todo o fluxo de demonstração |
| 24 | Build de publicação | Aprovado com `npm run build` e `node --check dist/worker.mjs` |
| 25 | Site publicado | Dashboard, detalhe de OS e acompanhamento abertos no endereço público. A suíte HTTP completa passou contra a versão publicada |

O navegador automatizado local não conectou diretamente ao domínio externo pela primeira rota de rede. A verificação visual da publicação usou o navegador conectado. O teste de foto ruidosa motivou o ajuste de resolução. O teste de troca de perfis motivou a preservação da lista de perfis fictícios já conhecidos no navegador. Ambos passaram na revisão.

A PWA teve manifesto e service worker verificados. A instalação pelo menu de um celular físico permanece pendente.
