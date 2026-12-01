import jwt from 'jsonwebtoken';
import { EmissorDeToken } from '../../application/ports';

// Token JWT com o id da loja no campo sub, válido por 8 horas.
export class JwtEmissorDeToken implements EmissorDeToken {
  constructor(private readonly segredo: string) {}

  emitir(usuarioId: number, nome: string) {
    return jwt.sign({ sub: String(usuarioId), nome }, this.segredo, { expiresIn: '8h' });
  }

  lerUsuario(token: string) {
    try {
      const id = Number((jwt.verify(token, this.segredo) as jwt.JwtPayload).sub);
      return Number.isInteger(id) ? id : null;
    } catch {
      return null;
    }
  }
}
