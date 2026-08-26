import { PrismaClient, Perfil } from '@prisma/client';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const prisma = new PrismaClient();

async function main() {
  // Usuario administrador padrao
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@estoque.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminNome = process.env.ADMIN_NAME || 'Administrador';

  const existente = await prisma.usuario.findUnique({ where: { email: adminEmail } });
  if (!existente) {
    const senhaHash = await bcrypt.hash(adminPassword, 10);
    await prisma.usuario.create({
      data: { nome: adminNome, email: adminEmail, senhaHash, perfil: Perfil.ADMINISTRADOR },
    });
    console.log(`Usuario administrador criado: ${adminEmail} / senha: ${adminPassword}`);
  } else {
    console.log('Usuario administrador ja existe, pulando criacao.');
  }

  // Unidades de medida padrao
  const unidades = [
    { nome: 'Unidade', sigla: 'UN' },
    { nome: 'Caixa', sigla: 'CX' },
    { nome: 'Pacote', sigla: 'PCT' },
    { nome: 'Quilograma', sigla: 'KG' },
    { nome: 'Grama', sigla: 'G' },
    { nome: 'Litro', sigla: 'L' },
    { nome: 'Mililitro', sigla: 'ML' },
    { nome: 'Metro', sigla: 'M' },
    { nome: 'Par', sigla: 'PAR' },
    { nome: 'Kit', sigla: 'KIT' },
    { nome: 'Frasco', sigla: 'FR' },
    { nome: 'Bisnaga', sigla: 'BSN' },
    { nome: 'Galao', sigla: 'GAL' },
  ];
  for (const u of unidades) {
    await prisma.unidade.upsert({ where: { sigla: u.sigla }, update: {}, create: u });
  }

  // Categorias padrao
  const categorias = ['Medicamentos', 'Alimentos', 'Material de limpeza', 'Material de escritorio', 'Equipamentos', 'Outros'];
  for (const nome of categorias) {
    await prisma.categoria.upsert({ where: { nome }, update: {}, create: { nome } });
  }

  // Locais padrao
  const locais = ['Almoxarifado', 'Deposito', 'Refrigerador'];
  for (const nome of locais) {
    await prisma.local.upsert({ where: { nome }, update: {}, create: { nome } });
  }

  // Configuracoes padrao
  const configs: Record<string, string> = {
    dias_alerta_critico: '7',
    dias_alerta: '30',
    dias_atencao: '60',
    estoque_minimo_padrao: '10',
    estoque_maximo_padrao: '100',
    permitir_estoque_negativo: 'false',
    // Contador usado para gerar o codigo interno automatico dos produtos (numerico, incremental)
    proximo_codigo_produto: '1',
  };
  for (const [chave, valor] of Object.entries(configs)) {
    await prisma.configuracao.upsert({ where: { chave }, update: {}, create: { chave, valor } });
  }

  console.log('Seed concluido.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
