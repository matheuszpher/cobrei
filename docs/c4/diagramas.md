# Diagramas do Cobrei

Os mesmos diagramas do modelo [`workspace.dsl`](workspace.dsl) (Structurizr), em Mermaid para renderização direta no GitHub. Esta página inclui ainda o diagrama entidade-relacionamento e os diagramas de sequência da venda fiado e da cobrança.

Todos refletem o código atual: contas por loja, API e site servidos pelo mesmo serviço em produção (Render) e banco PostgreSQL (Neon em produção, Docker em desenvolvimento).

## 1. Contexto (C4 nível 1)

```mermaid
C4Context
    title Contexto do Cobrei

    Person(lojista, "Lojista", "Dono de mercadinho ou padaria. Cria a conta da loja, registra vendas fiado e pagamentos, consulta devedores e cobra clientes.")
    Person_Ext(devedor, "Cliente devedor", "Freguês que compra fiado. Não usa o sistema; recebe a cobrança pelo WhatsApp.")

    System(fiado, "Cobrei", "Controla clientes, vendas fiado e pagamentos de cada loja, lista devedores por tempo de atraso e gera a cobrança por WhatsApp.")
    System_Ext(whatsapp, "WhatsApp", "Abre a conversa com a mensagem pronta a partir do link wa.me.")

    Rel(lojista, fiado, "Usa", "HTTPS")
    Rel(fiado, whatsapp, "Gera link wa.me com a mensagem", "Link, envio simulado")
    Rel(lojista, whatsapp, "Abre o link e envia a mensagem")
    Rel(whatsapp, devedor, "Entrega a mensagem de cobrança")
```

## 2. Containers (C4 nível 2)

```mermaid
C4Container
    title Containers do Cobrei

    Person(lojista, "Lojista", "Usa o sistema no navegador")

    System_Boundary(fiado, "Cobrei") {
        Container(web, "Aplicação Web", "React, Vite, TypeScript, Tailwind, Recharts", "SPA do lojista. Em produção é servida pela própria API.")
        Container(api, "API Backend", "Node.js, Express 5, TypeScript, Prisma, Zod", "API REST em /api com regras de negócio em Arquitetura Hexagonal.")
        ContainerDb(db, "Banco de Dados", "PostgreSQL 16", "Usuários (lojas), clientes, vendas, pagamentos e notificações.")
    }

    Rel(lojista, web, "Usa", "HTTPS")
    Rel(web, api, "Faz requisições", "JSON/HTTPS (REST) + JWT Bearer")
    Rel(api, db, "Lê e grava dados", "SQL via Prisma")
```

## 3. Componentes da API (C4 nível 3)

A API segue a Arquitetura Hexagonal: o domínio não depende de ninguém, os casos de uso dependem do domínio e das portas (interfaces), e os adaptadores ficam nas bordas implementando essas portas. O `container` é o único lugar que liga cada porta ao seu adaptador. Cada componente tem uma responsabilidade só.

```mermaid
flowchart TB
    web["Aplicação Web<br/>(React)"]
    db[("PostgreSQL")]
    wa["WhatsApp<br/>(link wa.me)"]

    subgraph api["API Backend (Node.js + Express + Prisma)"]
        direction TB

        subgraph entrada["adapters/http: entrada"]
            rotas["Rotas REST por recurso<br/>(Express + schemas Zod)"]
            jwt["exigirLogin<br/>define a loja da requisição"]
            limite["limitarTentativas<br/>login e cadastro"]
            erros["tratarErros<br/>tipo de erro → status HTTP"]
        end

        subgraph app["application"]
            uc["Casos de uso, um arquivo por assunto<br/>autenticação, clientes, vendas, pagamentos,<br/>devedores, cobrança e painel"]
            portas["Portas<br/>repositórios, Relogio, Notificador,<br/>CriptografiaDeSenha, EmissorDeToken"]
        end

        subgraph dom["domain (regras puras)"]
            dominio["status da venda, dias de atraso,<br/>nível EM_DIA / ATENCAO / CRITICO,<br/>limite, vencimento, mensagem<br/>e erros de negócio"]
        end

        subgraph saida["adapters: saída"]
            repo["Repositórios Prisma<br/>um por entidade, filtro por loja"]
            seg["BcryptCriptografia<br/>JwtEmissorDeToken"]
            notif["WhatsAppLinkNotificador"]
            rel["Relógio do sistema"]
        end

        subgraph infra["infra"]
            loja["lojaAtual<br/>(AsyncLocalStorage)"]
            comp["container<br/>(composição)"]
        end
    end

    web -->|"REST/JSON + JWT"| rotas
    rotas --> jwt
    rotas --> limite
    jwt --> loja
    rotas --> uc
    rotas -.-> erros
    uc --> dominio
    uc --> portas
    repo -. implementa .-> portas
    seg -. implementa .-> portas
    notif -. implementa .-> portas
    rel -. implementa .-> portas
    repo --> loja
    comp -. liga portas a adaptadores .-> portas
    repo -->|SQL| db
    notif -.->|"gera link"| wa
```

## 4. Diagrama entidade-relacionamento

Cada `Usuario` é uma loja. Saldo, valor pago, status da venda e dias de atraso não são armazenados: são calculados pelo domínio a partir das vendas e dos pagamentos.

```mermaid
erDiagram
    Usuario {
        int id PK
        string nome
        string nomeLoja
        string email UK
        string senhaHash
        datetime criadoEm
    }
    Cliente {
        int id PK
        int usuarioId FK
        string nome
        string telefone
        string email
        string endereco
        decimal limiteCredito
        string observacao
        datetime criadoEm
    }
    Venda {
        int id PK
        int clienteId FK
        datetime data
        datetime vencimento
        decimal total
        string descricao
    }
    Pagamento {
        int id PK
        int vendaId FK
        int clienteId FK
        decimal valor
        string forma "DINHEIRO, PIX, CARTAO"
        datetime data
    }
    Notificacao {
        int id PK
        int clienteId FK
        string canal "WHATSAPP"
        string mensagem
        datetime criadaEm
    }

    Usuario ||--o{ Cliente : "atende"
    Cliente ||--o{ Venda : "compra fiado"
    Venda ||--o{ Pagamento : "recebe"
    Cliente ||--o{ Pagamento : "paga"
    Cliente ||--o{ Notificacao : "é cobrado por"
```

## 5. Sequência: venda fiado com checagem de limite

Fluxo de `POST /api/vendas` (RN01).

```mermaid
sequenceDiagram
    actor L as Lojista
    participant W as Aplicação Web
    participant R as Rotas + JWT
    participant U as Caso de uso registrarVenda (usecases/vendas)
    participant D as Domínio
    participant P as Repositórios (Prisma)

    L->>W: Preenche cliente, valor e vencimento
    W->>R: POST /api/vendas + JWT
    R->>R: Valida o token (define a loja) e a entrada (Zod)
    R->>U: registrarVenda(dados)
    U->>P: buscar cliente da loja e vendas em aberto
    P-->>U: cliente, limite e vendas
    U->>D: cabeNoLimite(saldo, compra, limite)
    alt passa do limite
        D-->>U: false
        U-->>R: RegraViolada
        R-->>W: 409 {erro: "Limite de crédito excedido"}
    else dentro do limite
        D-->>U: true
        U->>P: gravar venda
        P-->>U: venda
        U-->>R: venda com status ABERTA
        R-->>W: 201 {venda}
    end
```

## 6. Sequência: cobrança por WhatsApp

Fluxo de `POST /api/cobrancas/:clienteId`. A data de referência vem da porta `Relogio`, e o envio é simulado: o lojista abre o link e envia a mensagem.

```mermaid
sequenceDiagram
    actor L as Lojista
    participant W as Aplicação Web
    participant R as Rotas + JWT
    participant U as Caso de uso cobrarCliente (usecases/cobranca)
    participant D as Domínio
    participant P as Repositórios (Prisma)
    participant N as WhatsAppLinkNotificador
    participant Z as WhatsApp

    L->>W: Clica em "Cobrar" no ranking de devedores
    W->>R: POST /api/cobrancas/:clienteId + JWT
    R->>U: cobrarCliente(clienteId)
    U->>P: vendas em aberto e cliente da loja
    P-->>U: vendas e cliente
    U->>D: saldo, vencimento mais antigo e dias de atraso
    D-->>U: saldo e diasAtraso
    alt cliente sem saldo em aberto
        U-->>R: RegraViolada
        R-->>W: 409 {erro}
    else cliente com saldo
        U->>D: mensagemDeCobranca(nome, saldo, dias, loja)
        U->>N: enviar(telefone, mensagem)
        N-->>U: link https://wa.me/55...?text=...
        U->>P: gravar Notificacao
        U-->>R: {notificacao, mensagem, link}
        R-->>W: 201
        W->>Z: abre o link em nova aba
        L->>Z: confere a mensagem e envia ao cliente
    end
```
