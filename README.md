# Cobrei

**Cobrar fiado sem constrangimento.**

O Cobrei é um sistema web de vendas fiado para pequenos comércios, como mercadinhos, padarias e mercearias. Ele substitui o caderninho de papel: registra clientes com limite de crédito, vendas a prazo com vencimento e pagamentos parciais ou totais. Principalmente, mostra **quem está devendo há mais tempo** e gera a mensagem de cobrança pronta para o WhatsApp.

| | |
|---|---|
| Aplicação publicada | https://cobrei-xd6r.onrender.com |
| Repositório | https://github.com/matheuszpher/cobrei |
| Requisitos | [`docs/requisitos`](docs/requisitos/Documento_de_Requisitos_Cobrei.md) |
| Contrato da API | [`docs/API.md`](docs/API.md) |
| Diagramas | [`docs/c4/diagramas.md`](docs/c4/diagramas.md) |
| Decisões (ADRs) | [`docs/decisoes`](docs/decisoes) |
| Apresentação | [`Apresentacao-Cobrei.html`](Apresentacao-Cobrei.html): baixe e abra no navegador (setas navegam, F põe em tela cheia) |

> No plano gratuito do Render o servidor hiberna depois de uns 15 minutos sem uso. O primeiro acesso depois disso leva cerca de 30 segundos.

## Sumário

1. [O problema e a solução](#o-problema-e-a-solução)
2. [Funcionalidades](#funcionalidades)
3. [Regras de negócio](#regras-de-negócio)
4. [Telas](#telas)
5. [Stack](#stack)
6. [Arquitetura](#arquitetura)
7. [Modelo de dados](#modelo-de-dados)
8. [API REST](#api-rest)
9. [Segurança](#segurança)
10. [Como rodar localmente](#como-rodar-localmente)
11. [Variáveis de ambiente](#variáveis-de-ambiente)
12. [Docker](#docker)
13. [Deploy](#deploy)
14. [Estrutura do repositório](#estrutura-do-repositório)
15. [Documentação](#documentação)
16. [Limitações e próximos passos](#limitações-e-próximos-passos)
17. [Equipe](#equipe)

## O problema e a solução

No caderninho, o lojista esquece vendas e pagamentos, não sabe quem deve há mais tempo e adia a cobrança porque cobrar pessoalmente é constrangedor. Sem limite por cliente, a dívida de uma pessoa pode comprometer o caixa.

O Cobrei resolve isso em quatro passos:

1. **Vender fiado:** valor, vencimento e descrição, com o limite de crédito do cliente checado na hora.
2. **Receber:** pagamento parcial ou total, em dinheiro, PIX ou cartão.
3. **Ver quem deve:** ranking dos clientes pelo atraso mais antigo, em três níveis.
4. **Cobrar:** mensagem pronta para o WhatsApp, com histórico das cobranças.

## Funcionalidades

| ID | Funcionalidade | Situação |
|---|---|---|
| RF01 | Cadastro da loja e login do lojista com JWT | Implementado |
| RF02 | Clientes com limite de crédito (cadastrar, editar, excluir, buscar) | Implementado |
| RF03 | Produtos e estoque | Removido do escopo |
| RF04 | Venda fiado com vencimento e checagem de limite; cancelamento | Implementado |
| RF05 | Pagamento parcial ou total por venda; estorno | Implementado |
| RF06 | Ranking de devedores pelo atraso mais antigo (Em dia, Atenção, Crítico) | Implementado |
| RF07 | Cobrança por WhatsApp com mensagem pronta e histórico | Implementado (link wa.me, envio simulado) |
| RF08 | Painel com indicadores e gráficos | Implementado |
| RF09 | Cobrança automática agendada | Somente documentação |
| RF10 | Multiusuário e multiloja | Parcial: cada loja tem sua conta e só enxerga os próprios dados |

## Regras de negócio

| ID | Regra | Resposta da API quando violada |
|---|---|---|
| RN01 | Saldo atual do cliente mais a nova compra não pode passar do limite de crédito | 409 |
| RN02 | O atraso do cliente conta os dias desde o vencimento mais antigo ainda em aberto. Em dia = 0; Atenção = 1 a 30; Crítico = mais de 30 | |
| RN03 | O pagamento deve ser maior que zero e não pode passar do saldo da venda | 400 |
| RN04 | Cliente com saldo devedor não pode ser excluído | 409 |
| RN05 | Só é possível cancelar uma venda sem pagamentos | 409 |
| RN06 | Status da venda: ABERTA (nada pago), PARCIAL (pago menos que o total), QUITADA (pago o total) | |
| RN09 | O vencimento não pode ser anterior à data da venda | 400 |
| RN10 | Só se gera cobrança para cliente com saldo em aberto, e cada cobrança fica no histórico | 409 |

No ranking, quem tem o mesmo atraso é desempatado pelo maior saldo ([ADR-007](docs/decisoes/ADR-007-regra-de-envelhecimento-da-divida.md)). Saldo, status e atraso nunca são gravados no banco: são calculados a partir das vendas e dos pagamentos.

## Telas

| Rota | Tela |
|---|---|
| `/cadastro` | Criar a conta da loja |
| `/login` | Entrar |
| `/` | Painel: vencido, total em aberto, clientes devendo, recebido no mês, faixas de atraso, vendido x recebido e maiores atrasos |
| `/devedores` | Ranking de devedores com filtro por nível e botão Cobrar no WhatsApp |
| `/clientes` e `/clientes/:id` | Lista com busca e ficha do cliente com vendas, pagamentos e saldo |
| `/vendas` | Vendas com filtro por status, nova venda e registro de pagamento |
| `/cobrancas` | Histórico das cobranças geradas |

## Stack

| Camada | Tecnologias |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, Recharts, React Router, Lucide |
| Backend | Node.js 22, Express 5, TypeScript, Prisma, Zod, jsonwebtoken, bcryptjs |
| Banco | PostgreSQL 16 (Docker localmente, Neon em produção) |
| Infra | Docker (multi-stage), Docker Compose, Render |

## Arquitetura

O backend segue a **Arquitetura Hexagonal** (Ports and Adapters, [ADR-001](docs/decisoes/ADR-001-arquitetura-hexagonal.md)). As regras do negócio ficam no centro, e toda tecnologia (Express, Prisma, bcrypt, JWT, WhatsApp, relógio) fica nas bordas, atrás de interfaces. As dependências apontam para dentro: o domínio não conhece nenhuma biblioteca.

```
backend/src
├── domain/
│   ├── fiado.ts            regras puras: status da venda, dias de atraso, nível, limite, vencimento, mensagem
│   └── erros.ts            NaoEncontrado, RegraViolada, DadoInvalido, CredenciaisInvalidas
├── application/
│   ├── ports/              interfaces: repositórios, Relogio, Notificador, CriptografiaDeSenha, EmissorDeToken
│   ├── calculos.ts         saldo, valor pago, status e atraso de cada venda
│   └── usecases/           um arquivo por assunto: autenticacao, clientes, vendas, pagamentos, devedores, cobranca, painel
├── adapters/
│   ├── http/
│   │   ├── rotas/          uma rota por recurso
│   │   ├── middlewares/    exigirLogin, limitarTentativas, tratarErros
│   │   ├── schemas.ts      validação de entrada com Zod
│   │   └── parametros.ts   leitura de ids e filtros
│   ├── persistence/        um repositório Prisma por entidade, sempre filtrado pela loja
│   ├── seguranca/          BcryptCriptografia e JwtEmissorDeToken
│   └── notificacao/        WhatsAppLinkNotificador (gera o link wa.me)
├── infra/
│   ├── container.ts        liga cada porta ao seu adaptador (composição)
│   ├── lojaAtual.ts        guarda a loja da requisição (AsyncLocalStorage)
│   └── prisma.ts           cliente do Prisma
├── server.ts               Express: API em /api e o site em produção
└── seed.ts                 loja de demonstração com 8 clientes
```

O frontend é uma SPA em React:

```
frontend/src
├── pages/          uma tela por rota
├── components/     botões, tabelas, modais, layout
└── lib/            cliente da API (api.ts), hooks (useApi, useCobrar), formatação e tipos
```

### Princípio da responsabilidade única

Cada arquivo tem um só motivo para mudar:

- **Casos de uso** só orquestram e falam com o banco pelas portas.
- **Repositórios** são o único lugar que usa o Prisma.
- **Rotas** só leem a requisição, validam com Zod e chamam o caso de uso.
- **Domínio** lança erros de negócio sem saber de HTTP; o `tratarErros` traduz cada tipo para o status certo.

Na prática, trocar o banco mexe só em `adapters/persistence`, e trocar o JWT mexe só em `adapters/seguranca`.

### Padrões usados

| Padrão | Onde |
|---|---|
| Ports and Adapters | `application/ports` e `adapters/*` |
| Repository | `adapters/persistence` |
| Composition Root | `infra/container.ts`, o único lugar que escolhe as implementações |
| Validação na borda | `adapters/http/schemas.ts` (Zod) |
| Erros tipados | `domain/erros.ts` traduzidos em `adapters/http/middlewares/tratarErros.ts` |
| Contexto por requisição | `infra/lojaAtual.ts` (AsyncLocalStorage) leva a loja do token até o banco |

### Caminho de uma requisição

`POST /api/vendas` → `exigirLogin` confere o token e guarda a loja → `vendaSchema` valida o corpo → caso de uso `registrarVenda` busca o cliente da loja, calcula o saldo e aplica RN01 e RN09 → repositório grava a venda → resposta `201` com a venda calculada. Se uma regra falhar, o caso de uso lança `RegraViolada` ou `DadoInvalido` e o `tratarErros` responde `409` ou `400`.

### Diagramas

Em [`docs/c4/diagramas.md`](docs/c4/diagramas.md), desenhados direto pelo GitHub:

1. Contexto (C4 nível 1)
2. Containers (C4 nível 2)
3. Componentes da API (C4 nível 3)
4. Modelo entidade-relacionamento
5. Sequência da venda fiado com checagem de limite
6. Sequência da cobrança por WhatsApp

O mesmo modelo C4 está em Structurizr DSL em [`docs/c4/workspace.dsl`](docs/c4/workspace.dsl). Para visualizar, cole em [playground.structurizr.com](https://playground.structurizr.com) ou rode:

```bash
docker run -it --rm -p 8081:8080 -v "$(pwd)/docs/c4":/usr/local/structurizr structurizr/structurizr local
```

## Modelo de dados

| Entidade | Campos principais |
|---|---|
| `Usuario` (a loja) | `nome`, `nomeLoja`, `email` (único), `senhaHash` |
| `Cliente` | `usuarioId`, `nome`, `telefone`, `email`, `endereco`, `limiteCredito`, `observacao` |
| `Venda` | `clienteId`, `data`, `vencimento`, `total`, `descricao` |
| `Pagamento` | `vendaId`, `clienteId`, `valor`, `forma` (DINHEIRO, PIX, CARTAO), `data` |
| `Notificacao` | `clienteId`, `canal` (WHATSAPP), `mensagem`, `criadaEm` |

Uma loja tem muitos clientes; um cliente tem muitas vendas, pagamentos e cobranças; uma venda tem muitos pagamentos. Valores em dinheiro usam `Decimal(10,2)`. O esquema está em [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma), e as mudanças ficam versionadas em [`backend/prisma/migrations`](backend/prisma/migrations).

## API REST

Base: `/api`. JSON nos dois sentidos. Todas as rotas, exceto `/auth/*` e `/health`, exigem `Authorization: Bearer <token>`.

| Método | Rota | O que faz |
|---|---|---|
| POST | `/auth/cadastro` | Cria a conta da loja e já devolve o token |
| POST | `/auth/login` | Entra e devolve o token |
| GET, POST | `/clientes` | Lista (com `?busca=`) e cria |
| GET, PUT, DELETE | `/clientes/:id` | Detalha, edita e exclui |
| GET, POST | `/vendas` | Lista (com `?status=` e `?clienteId=`) e registra |
| GET, DELETE | `/vendas/:id` | Detalha e cancela |
| GET, POST | `/pagamentos` | Lista (com `?clienteId=`) e registra |
| DELETE | `/pagamentos/:id` | Estorna |
| GET | `/devedores` | Ranking por atraso |
| GET | `/cobrancas` | Histórico de cobranças |
| POST | `/cobrancas/:clienteId` | Gera a cobrança e devolve o link do WhatsApp |
| GET | `/dashboard` | Indicadores do painel |
| GET | `/health` e `/saude` | Saúde da API |

| Status | Significado |
|---|---|
| 200, 201, 204 | Sucesso, criado, sem conteúdo |
| 400 | Entrada inválida ou regra de dado (RN03, RN09) |
| 401 | Sem login, token inválido ou senha errada |
| 404 | Registro não existe ou pertence a outra loja |
| 409 | Regra de negócio violada (RN01, RN04, RN05, RN10) ou e-mail já cadastrado |
| 429 | Tentativas demais de login ou cadastro |

Erros sempre no formato `{ "erro": "mensagem" }`. O contrato completo, com os campos de cada resposta, está em [`docs/API.md`](docs/API.md).

## Segurança

- **Isolamento por loja:** o token traz o id da loja, e todo repositório filtra por ela. Acessar dado de outra loja responde 404.
- **Senhas:** guardadas só como hash bcrypt.
- **Token:** JWT assinado com `JWT_SECRET`, válido por 8 horas.
- **Força bruta:** login e cadastro aceitam 20 tentativas a cada 15 minutos por IP.
- **Validação:** toda entrada passa pelo Zod; ids e filtros inválidos viram 400 ou 404, nunca erro interno.
- **Segredos:** ficam em variáveis de ambiente. O `.env` está no `.gitignore`, e em produção os segredos são gerados pelo Render.
- **CORS:** liberado só em desenvolvimento. Em produção o site e a API estão no mesmo endereço.
- **Datas:** o servidor roda no horário de Brasília (`TZ=America/Sao_Paulo`), para vencimento e atraso não mudarem de dia.

## Como rodar localmente

### Com Docker (recomendado)

Requisito: Docker Desktop ligado.

```bash
docker compose up --build
```

| Serviço | Endereço |
|---|---|
| Aplicação web | http://localhost:8080 |
| API | http://localhost:3333/api |
| PostgreSQL | localhost:5433 (usuário, senha e banco: `fiado`) |

Na primeira subida a API aplica as migrations e cria a loja de demonstração, com 8 clientes e vendas com atrasos variados. Para entrar nela, use **admin@fiado.com / 123456** (senha definida no `docker-compose.yml`, só para uso local). Também dá para criar uma loja nova em "Criar conta".

Para zerar o banco:

```bash
docker compose down -v
```

### Sem Docker para a API e o site

Requisitos: Node.js 20 ou mais novo e um PostgreSQL. O banco pode ser o do Compose:

```bash
docker compose up -d db
```

API:

```bash
cd backend
cp .env.example .env      # ajuste os valores
npm install
npx prisma migrate deploy
npm run build && npm run seed
npm run dev               # http://localhost:3333/api
```

Site, em outro terminal:

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

Sem `VITE_API_URL`, o site usa `http://localhost:3333/api`.

### Scripts

| Pasta | Comando | O que faz |
|---|---|---|
| backend | `npm run dev` | API com recarga automática, lendo o `.env` |
| backend | `npm run build` | Gera o cliente Prisma e compila para `dist/` |
| backend | `npm start` | Roda a API compilada |
| backend | `npm run seed` | Cria a loja de demonstração se o banco estiver vazio |
| backend | `npm run migrate:deploy` | Aplica as migrations pendentes |
| frontend | `npm run dev` | Site em modo desenvolvimento |
| frontend | `npm run build` | Gera o site em `dist/` |

## Variáveis de ambiente

| Variável | Onde | Para que serve | Obrigatória em produção |
|---|---|---|---|
| `DATABASE_URL` | backend | Conexão com o PostgreSQL | Sim |
| `JWT_SECRET` | backend | Chave que assina o token | Sim, a API não sobe sem ela |
| `ADMIN_SENHA` | backend (seed) | Senha da loja de demonstração | Sim, o seed não roda sem ela |
| `NOME_LOJA` | backend (seed) | Nome da loja de demonstração | Não |
| `PORT` | backend | Porta da API (padrão 3333) | Não, o Render define |
| `NODE_ENV` | backend | `production` liga as exigências acima e desliga o CORS | Sim |
| `TZ` | backend | Fuso horário (`America/Sao_Paulo` nas imagens) | Já definido no Dockerfile |
| `VITE_API_URL` | frontend, no build | Endereço da API (`/api` nas imagens) | Já definido no Dockerfile |

De onde vêm os valores:

| Ambiente | Fonte |
|---|---|
| API rodando direto na máquina | `backend/.env` (fora do Git; modelo em `backend/.env.example`) |
| Docker Compose | bloco `environment` do `docker-compose.yml` |
| Render | painel do Render, definido pelo `render.yaml` |

## Docker

| Arquivo | Usado em | Resultado |
|---|---|---|
| `Dockerfile` (raiz) | Produção (Render) | Uma imagem com a API e o site juntos |
| `backend/Dockerfile` | Docker Compose | Imagem da API |
| `frontend/Dockerfile` | Docker Compose | Imagem do site servida pelo nginx |
| `postgres:16-alpine` | Docker Compose | Banco local, com volume `fiado-data` |

Todos os Dockerfiles são **multi-stage**: uma etapa compila e a última leva só o resultado, sem ferramentas de build. O `Dockerfile` da raiz tem três etapas:

1. compila o site em React com `VITE_API_URL=/api`;
2. compila a API em TypeScript e gera o cliente do Prisma;
3. monta a imagem final em `node:22-alpine` com a API compilada e o site em `public/`, que a própria API serve.

Ao iniciar, o container roda em ordem:

```bash
npx prisma migrate deploy && node dist/seed.js && node dist/server.js
```

## Deploy

Produção no **Render** (aplicação) com banco no **Neon** (PostgreSQL gerenciado).

```
GitHub (main) ──► Render monta a imagem do Dockerfile ──► container cobrei
                                                           ├── aplica migrations no Neon
                                                           ├── cria a loja de demonstração (se vazio)
                                                           └── serve /api e o site
```

O serviço é descrito como código no [`render.yaml`](render.yaml), chamado de Blueprint no Render:

| Campo | Valor |
|---|---|
| `runtime` | `docker`, usando o `Dockerfile` da raiz |
| `plan` e `region` | `free`, `ohio` |
| `healthCheckPath` | `/api/saude`, que o Render consulta antes de liberar a nova versão |
| `DATABASE_URL` | `sync: false`: o valor é informado no painel e nunca fica no repositório |
| `JWT_SECRET`, `ADMIN_SENHA` | `generateValue: true`: o Render gera um valor aleatório |

### Primeiro deploy

1. No Neon, criar o projeto e copiar a **conexão direta** (sem `-pooler` no host). O Prisma precisa dela para aplicar as migrations.
2. No Render, criar um Blueprint a partir deste repositório. Ele lê o `render.yaml`.
3. Colar a conexão do Neon em `DATABASE_URL` e confirmar.

### Novo deploy

No painel do Render, abrir o serviço **cobrei** e usar **Manual Deploy > Deploy latest commit**. O Render monta a imagem do último commit da `main`, aplica as migrations pendentes e troca a versão quando `/api/saude` responder. Os dados ficam no Neon e não se perdem entre deploys.

A loja de demonstração em produção usa `admin@fiado.com` e a senha gerada em `ADMIN_SENHA`, visível no painel do Render.

## Estrutura do repositório

```
.
├── backend/              API (Node.js, Express, Prisma)
│   ├── prisma/           schema.prisma e migrations
│   ├── src/              código (ver Arquitetura)
│   ├── Dockerfile        imagem da API para o Compose
│   └── .env.example      modelo das variáveis
├── frontend/             site (React, Vite)
│   ├── src/
│   ├── Dockerfile        imagem do site para o Compose
│   └── nginx.conf
├── docs/
│   ├── requisitos/       documento de requisitos
│   ├── decisoes/         ADR-001 a ADR-007
│   ├── c4/               diagramas (Mermaid e Structurizr)
│   └── API.md            contrato da API
├── Dockerfile            imagem de produção (API e site juntos)
├── docker-compose.yml    ambiente local: db, api e web
├── render.yaml           Blueprint do Render
└── Apresentacao-Cobrei.html  slides da apresentação
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [Documento de requisitos](docs/requisitos/Documento_de_Requisitos_Cobrei.md) | Problema, personas, requisitos funcionais e não funcionais, regras de negócio, casos de uso e glossário |
| [Contrato da API](docs/API.md) | Rotas, corpos, respostas e erros |
| [Diagramas](docs/c4/diagramas.md) | C4, modelo de dados e sequências |
| [Modelo Structurizr](docs/c4/workspace.dsl) | C4 em DSL |
| [Decisões arquiteturais](docs/decisoes) | ADRs |

| ADR | Decisão |
|---|---|
| [ADR-001](docs/decisoes/ADR-001-arquitetura-hexagonal.md) | Arquitetura Hexagonal |
| [ADR-002](docs/decisoes/ADR-002-autenticacao-jwt.md) | Autenticação com JWT |
| [ADR-003](docs/decisoes/ADR-003-comunicacao-rest-json.md) | Comunicação REST/JSON entre frontend e API |
| [ADR-004](docs/decisoes/ADR-004-notificacao-whatsapp-link.md) | Notificação por WhatsApp via link (adaptador simulado) |
| [ADR-005](docs/decisoes/ADR-005-postgresql-prisma.md) | PostgreSQL e Prisma |
| [ADR-006](docs/decisoes/ADR-006-docker-compose.md) | Execução local com Docker Compose |
| [ADR-007](docs/decisoes/ADR-007-regra-de-envelhecimento-da-divida.md) | Regra de envelhecimento da dívida (aging) |

## Limitações e próximos passos

Limitações conhecidas:

- O envio pelo WhatsApp é simulado: o sistema gera o link `wa.me` e o lojista envia a mensagem.
- Não há testes automatizados no repositório. A API foi validada com cenários de ponta a ponta executados à parte.
- A checagem de limite de crédito não bloqueia duas vendas simultâneas para o mesmo cliente.
- O cadastro não confirma o e-mail, e não há recuperação de senha.
- O deploy automático do Render a cada commit não está disparando; o deploy é feito pelo botão manual.

Próximos passos:

- Cobrança automática agendada com a API do WhatsApp Business (RF09).
- Perfis de dono e funcionário dentro da mesma loja (RF10).
- Testes automatizados do domínio com `Relogio` fixo e dos casos de uso com repositórios em memória, rodando no CI.
- Limites de atraso configuráveis por loja.

## Equipe

- [Matheus Rodrigues](https://github.com/matheuszpher)
- [Guilherme Nobre](https://github.com/GuilhermeNobre5)
- [Felipe Araújo](https://github.com/Felipeoliveiraaraujo)
