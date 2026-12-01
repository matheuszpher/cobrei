workspace "Cobrei: Vendas Fiado para Pequenos Comércios" "Modelo C4 do trabalho final do Cobrei" {

    !identifiers hierarchical

    model {
        lojista = person "Lojista" "Dono ou responsável por mercadinho ou padaria. Registra vendas fiado e pagamentos, consulta devedores e cobra clientes."
        devedor = person "Cliente devedor" "Freguês que compra fiado. Não usa o sistema; recebe a cobrança pelo WhatsApp." "Externo"

        whatsapp = softwareSystem "WhatsApp" "Aplicativo de mensagens. Abre a conversa com a mensagem de cobrança preenchida a partir do link wa.me." "Externo"

        fiado = softwareSystem "Cobrei" "Controla clientes, vendas fiado e pagamentos de cada loja, lista os devedores por tempo de atraso e gera a cobrança por WhatsApp." {
            web = container "Aplicação Web" "SPA do lojista: cadastro, login, clientes, vendas, pagamentos, devedores, cobranças e painel. Em produção é servida pela própria API." "React + Vite + TypeScript + Tailwind + Recharts" "Browser"
            api = container "API Backend" "API REST em /api com as regras do fiado, organizada em Arquitetura Hexagonal (domain, application, adapters, infra)." "Node.js + Express 5 + TypeScript + Prisma + Zod" {
                rotas = component "Rotas REST" "Rotas Express, validação de entrada com Zod e limite de tentativas no login e no cadastro (adaptador de entrada)." "Express + Zod"
                authMiddleware = component "Middleware JWT" "Valida o token Bearer em todas as rotas, exceto /auth e /health, e define a loja da requisição." "jsonwebtoken"
                erros = component "Tratamento de erros" "Converte ErroDeNegocio e erros de validação em status HTTP e JSON {erro}." "Express"
                casosDeUso = component "Casos de uso" "Clientes, vendas, pagamentos, devedores, cobrança e painel." "Application"
                portas = component "Portas" "Interfaces Relogio e Notificador." "Application (interfaces)"
                dominio = component "Domínio" "Regras puras: status da venda, dias de atraso, nível (EM_DIA, ATENCAO, CRITICO), limite de crédito e mensagem de cobrança." "Domain (TypeScript puro)"
                repositorios = component "Repositórios Prisma" "Acesso a dados com filtro pela loja atual em toda consulta." "Prisma Client"
                lojaAtual = component "lojaAtual" "Guarda o id da loja durante a requisição autenticada." "AsyncLocalStorage"
                notificadorWhats = component "WhatsAppLinkNotificador" "Monta o link wa.me com a mensagem. Envio simulado." "Adaptador de saída"
                relogio = component "Relógio do sistema" "Fornece a data atual aos casos de uso." "Adaptador de saída"
            }
            db = container "Banco de Dados" "Armazena usuários (lojas), clientes, vendas, pagamentos e notificações." "PostgreSQL 16" "Database"
        }

        # Relações no nível de contexto
        lojista -> fiado "Registra vendas e pagamentos, consulta devedores e gera cobranças"
        fiado -> whatsapp "Gera link wa.me com a mensagem de cobrança" "Link (envio simulado)"
        lojista -> whatsapp "Abre o link e envia a mensagem" "WhatsApp"
        whatsapp -> devedor "Entrega a mensagem de cobrança"

        # Relações no nível de container
        lojista -> fiado.web "Usa" "HTTPS"
        fiado.web -> fiado.api "Faz requisições" "JSON/HTTPS (REST) + JWT"
        fiado.api -> fiado.db "Lê e grava dados" "SQL (via Prisma)"

        # Relações no nível de componente
        fiado.web -> fiado.api.rotas "Faz requisições" "JSON/HTTPS (REST) + JWT"
        fiado.api.rotas -> fiado.api.authMiddleware "Passa por"
        fiado.api.authMiddleware -> fiado.api.lojaAtual "Define a loja"
        fiado.api.rotas -> fiado.api.casosDeUso "Chama"
        fiado.api.rotas -> fiado.api.erros "Encaminha erros"
        fiado.api.casosDeUso -> fiado.api.dominio "Usa regras"
        fiado.api.casosDeUso -> fiado.api.portas "Depende de"
        fiado.api.casosDeUso -> fiado.api.repositorios "Lê e grava"
        fiado.api.repositorios -> fiado.api.lojaAtual "Filtra pela loja"
        fiado.api.notificadorWhats -> fiado.api.portas "Implementa Notificador"
        fiado.api.relogio -> fiado.api.portas "Implementa Relogio"
        fiado.api.repositorios -> fiado.db "Lê e grava" "SQL (Prisma)"
        fiado.api.notificadorWhats -> whatsapp "Gera link wa.me" "Link"
    }

    views {
        systemContext fiado "Contexto" {
            include *
            autolayout lr
            description "Diagrama de Contexto (C4 nível 1) do Cobrei."
        }

        container fiado "Containers" {
            include *
            exclude whatsapp
            exclude devedor
            autolayout lr
            description "Diagrama de Containers (C4 nível 2) do Cobrei."
        }

        component fiado.api "Componentes" {
            include *
            exclude fiado.web
            autolayout tb
            description "Diagrama de Componentes (C4 nível 3) da API, em Arquitetura Hexagonal."
        }

        styles {
            element "Person" {
                shape Person
                background #08427b
                color #ffffff
            }
            element "Software System" {
                background #1168bd
                color #ffffff
            }
            element "Externo" {
                background #999999
                color #ffffff
            }
            element "Container" {
                background #438dd5
                color #ffffff
            }
            element "Component" {
                background #85bbf0
                color #000000
            }
            element "Database" {
                shape Cylinder
            }
            element "Browser" {
                shape WebBrowser
            }
        }
    }
}
