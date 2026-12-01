import bcrypt from 'bcryptjs';
import { CriptografiaDeSenha } from '../../application/ports';

// Senhas guardadas só como hash bcrypt (custo 10).
export class BcryptCriptografia implements CriptografiaDeSenha {
  gerarHash(senha: string) {
    return bcrypt.hash(senha, 10);
  }

  conferir(senha: string, hash: string) {
    return bcrypt.compare(senha, hash);
  }
}
