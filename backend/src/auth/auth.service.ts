import {
  ConflictException,
  ForbiddenException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from './auth-user';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const email = this.config.get<string>('ADMIN_EMAIL');
    const senha = this.config.get<string>('ADMIN_SENHA');
    if (!email || !senha) return;

    const adminsComSenha = await this.prisma.usuario.count({
      where: { tipoUsuario: 'ADMINISTRADOR', senhaHash: { not: null } },
    });
    if (adminsComSenha > 0) return;

    const senhaHash = await bcrypt.hash(senha, 10);
    await this.prisma.usuario.upsert({
      where: { email },
      update: { senhaHash, tipoUsuario: 'ADMINISTRADOR', statusAprovacao: 'APROVADA' },
      create: {
        nome: this.config.get<string>('ADMIN_NOME') ?? 'Administrador',
        email,
        matriculaCpf: 'admin',
        tipoUsuario: 'ADMINISTRADOR',
        vinculoInstitucional: 'Administrador do sistema',
        ehUff: true,
        statusAprovacao: 'APROVADA',
        senhaHash,
      },
    });
  }

  async cadastrar(dto: RegisterDto) {
    const existente = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });
    if (existente) {
      throw new ConflictException('Já existe um cadastro com este e-mail.');
    }

    const senhaHash = await bcrypt.hash(dto.senha, 10);
    const criado = await this.prisma.usuario.create({
      data: {
        nome: dto.nome,
        email: dto.email,
        matriculaCpf: dto.matriculaCpf,
        vinculoInstitucional: dto.vinculoInstitucional,
        ehUff: dto.ehUff,
        tipoUsuario: dto.ehUff ? 'INTERNO_UFF' : 'EXTERNO',
        statusAprovacao: 'PENDENTE',
        senhaHash,
      },
      select: { id: true, nome: true, email: true, statusAprovacao: true },
    });

    return {
      mensagem:
        'Solicitação de cadastro enviada com sucesso. Aguarde a aprovação do administrador para entrar.',
      usuario: criado,
    };
  }

  async login(email: string, senha: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email },
      omit: { senhaHash: false },
    });
    const confere = usuario?.senhaHash
      ? await bcrypt.compare(senha, usuario.senhaHash)
      : false;
    if (!usuario || !confere) {
      throw new UnauthorizedException('E-mail ou senha incorretos');
    }

    if (usuario.statusAprovacao === 'PENDENTE') {
      throw new ForbiddenException(
        'Seu cadastro está pendente de aprovação pelo administrador.',
      );
    }
    if (usuario.statusAprovacao === 'RECUSADA') {
      throw new ForbiddenException(
        'Sua solicitação de acesso foi recusada pelo administrador.',
      );
    }

    const payload: AuthUser = {
      sub: usuario.id,
      email: usuario.email,
      tipoUsuario: usuario.tipoUsuario,
    };
    return {
      accessToken: await this.jwt.signAsync(payload),
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        tipoUsuario: usuario.tipoUsuario,
      },
    };
  }

  async perfil(id: number) {
    return this.prisma.usuario.findUnique({
      where: { id },
      select: { id: true, nome: true, email: true, tipoUsuario: true },
    });
  }
}
