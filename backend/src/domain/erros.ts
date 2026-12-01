// Erros de negócio. O domínio diz o que deu errado; o adaptador HTTP decide o status.
export abstract class ErroDeNegocio extends Error {}

/** O registro não existe ou pertence a outra loja. */
export class NaoEncontrado extends ErroDeNegocio {}

/** A operação fere uma regra de negócio (limite, saldo, cancelamento...). */
export class RegraViolada extends ErroDeNegocio {}

/** O dado enviado não faz sentido para o negócio (valor, vencimento...). */
export class DadoInvalido extends ErroDeNegocio {}

/** E-mail ou senha não conferem. */
export class CredenciaisInvalidas extends ErroDeNegocio {}
