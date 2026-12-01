// Casos de uso de acesso: criar a conta da loja e entrar.
import { CredenciaisInvalidas, RegraViolada } from '../../domain/erros';
import { Usuario } from '../ports';
import { criptografia, emissorDeToken, usuarios } from '../../infra/container';

const sessao = (u: Usuario) => ({
  token: emissorDeToken.emitir(u.id, u.nome),
  usuario: { id: u.id, nome: u.nome, nomeLoja: u.nomeLoja, email: u.email },
});

export async function cadastrar(dados: { nomeLoja: string; nome: string; email: string; senha: string }) {
  if (await usuarios.buscarPorEmail(dados.email)) throw new RegraViolada('Já existe uma conta com este e-mail');
  const { senha, ...resto } = dados;
  const u = await usuarios.criar({ ...resto, senhaHash: await criptografia.gerarHash(senha) });
  return sessao(u);
}

export async function entrar(email: string, senha: string) {
  const u = await usuarios.buscarPorEmail(email);
  if (!u || !(await criptografia.conferir(senha, u.senhaHash))) throw new CredenciaisInvalidas('E-mail ou senha inválidos');
  return sessao(u);
}
