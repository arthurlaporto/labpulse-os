import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: 'Informe seu nome completo' })
  nome!: string;

  @IsEmail({}, { message: 'Informe um e-mail válido' })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'Informe sua matrícula ou CPF' })
  matriculaCpf!: string;

  @IsString()
  @IsNotEmpty({ message: 'Informe seu vínculo institucional' })
  vinculoInstitucional!: string;

  @IsBoolean()
  ehUff!: boolean;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter pelo menos 8 caracteres' })
  senha!: string;
}
