import { useState } from 'react';
import { Search } from 'lucide-react';
import { FaqItem, FaqSecao } from '../components/Faq';

export function Ajuda() {
  const [busca, setBusca] = useState('');
  const termo = busca.trim().toLowerCase();

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Ajuda e Perguntas Frequentes</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Clique em uma pergunta para ver a resposta. Use a busca abaixo para encontrar um assunto rapidamente.
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" size={16} />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por uma palavra (ex: validade, FEFO, senha, backup...)"
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-slate-100 py-2 pl-9 pr-3 text-sm"
        />
      </div>

      {termo && (
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Dica: use Ctrl+F (ou Cmd+F no Mac) do seu navegador para pular direto para "{busca}" nesta pagina.
        </p>
      )}

      <FaqSecao titulo="Visao geral do sistema">
        <FaqItem pergunta="Para que serve este sistema?">
          <p>
            Ele controla produtos que possuem unidades com datas de validade diferentes entre si. Cada produto e'
            cadastrado uma unica vez, e o controle de validade e' feito atraves de "lotes" - grupos de unidades que
            compartilham a mesma data de vencimento.
          </p>
        </FaqItem>
        <FaqItem pergunta="Qual a diferenca entre Produto, Lote e Estoque?">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Produto</strong>: o item em si (ex: "Alcool 70%"). Cadastrado uma unica vez.</li>
            <li><strong>Lote</strong>: uma quantidade de unidades daquele produto com a mesma validade (pode ser 1 unidade ou 500).</li>
            <li><strong>Estoque</strong>: e' sempre calculado automaticamente, somando as quantidades de todos os lotes ainda dentro da validade. Voce nunca digita o estoque diretamente.</li>
          </ul>
        </FaqItem>
        <FaqItem pergunta="Quais sao os dois perfis de usuario e o que cada um pode fazer?">
          <p>
            <strong>Usuario</strong>: consulta produtos, estoque e validades; registra entradas, saidas, ajustes e
            transferencias no dia a dia.
          </p>
          <p>
            <strong>Administrador</strong>: faz tudo que o Usuario faz, e tambem cadastra/edita produtos, categorias,
            unidades, locais; importa planilhas; altera configuracoes do sistema; gerencia outros usuarios (incluindo
            trocar a permissao deles); e gera backups do banco de dados.
          </p>
        </FaqItem>
      </FaqSecao>

      <FaqSecao titulo="Produtos">
        <FaqItem pergunta="Como cadastro um novo produto?">
          <p>
            Va em <strong>Produtos → Novo produto</strong>. Preencha nome, categoria, unidade de medida e,
            opcionalmente, estoque minimo/maximo e descricao. O <strong>codigo interno e' gerado automaticamente</strong>
            pelo sistema (numerico e sequencial: 1, 2, 3...) assim que voce salva - nao precisa (nem consegue) digitar
            um codigo manualmente.
          </p>
        </FaqItem>
        <FaqItem pergunta="Por que nao consigo editar o codigo de um produto?">
          <p>
            Isso e' proposital: o codigo e' gerado automaticamente para evitar duplicidade e erros de digitacao.
            Ele nunca muda depois de criado.
          </p>
        </FaqItem>
        <FaqItem pergunta="Como faco para 'excluir' um produto?">
          <p>
            O sistema nunca apaga produtos de verdade (isso preserva o historico de movimentacoes). Ao clicar em
            excluir, o produto e' apenas <strong>desativado</strong> - ele deixa de aparecer nas listas normais e
            nos formularios de entrada/saida, mas continua existindo com todo o seu historico.
          </p>
        </FaqItem>
        <FaqItem pergunta="Como filtro e ordeno a lista de produtos?">
          <p>
            Na tela de Produtos, use os campos de busca (por nome ou codigo) e os seletores de categoria, unidade e
            status. O menu "Ordenar" permite organizar por nome, codigo, quantidade em estoque ou data de cadastro.
          </p>
        </FaqItem>
      </FaqSecao>

      <FaqSecao titulo="Validade e lotes">
        <FaqItem pergunta="Qual a diferenca entre cadastrar 'por lote' e 'individualmente'?">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Por lote</strong>: use quando varias unidades tem exatamente a mesma validade (ex: 50 caixas
              vencendo em 10/10/2026). Voce informa a quantidade e uma unica data.
            </li>
            <li>
              <strong>Individual</strong>: use quando cada unidade tem uma validade diferente (ex: 4 produtos com 4
              datas diferentes). O sistema abre um campo de data para cada unidade.
            </li>
          </ul>
        </FaqItem>
        <FaqItem pergunta="O que significa cada cor/status de validade?">
          <ul className="list-disc space-y-1 pl-5">
            <li>🔴 <strong>Vencido</strong>: a data de validade ja passou.</li>
            <li>🔴 <strong>Vence hoje</strong>: vence exatamente hoje.</li>
            <li>🟠 <strong>Critico</strong>: dentro da janela de alerta critico (padrao: 7 dias).</li>
            <li>🟡 <strong>Alerta/Atencao</strong>: dentro das janelas de alerta ou atencao (padrao: 30 e 60 dias).</li>
            <li>🟢 <strong>Valido</strong>: fora de qualquer janela de alerta.</li>
          </ul>
          <p>Esses periodos podem ser ajustados por um Administrador em Configuracoes.</p>
        </FaqItem>
        <FaqItem pergunta="Onde vejo todos os produtos organizados por validade?">
          <p>
            Na tela <strong>Validades</strong>. Ela tem filtros rapidos (vencidos, vence hoje, vence em 7/30/60 dias,
            validos) e um botao "Mais proximos do vencimento" que ordena tudo do mais urgente para o menos urgente.
          </p>
        </FaqItem>
        <FaqItem pergunta="Produtos vencidos ainda contam no estoque?">
          <p>
            Nao. Lotes vencidos continuam registrados no sistema (nada e' apagado), mas deixam de contar como
            estoque disponivel para uso normal, e nao entram na fila de saida automatica (FEFO).
          </p>
        </FaqItem>
      </FaqSecao>

      <FaqSecao titulo="Estoque e movimentacoes">
        <FaqItem pergunta="O que e' FEFO e como ele funciona nas saidas?">
          <p>
            FEFO significa "First Expire, First Out" (o que vence primeiro, sai primeiro). Quando voce registra uma
            saida de estoque, o sistema automaticamente retira as unidades dos lotes com validade mais proxima
            primeiro, sem voce precisar escolher manualmente de qual lote tirar.
          </p>
        </FaqItem>
        <FaqItem pergunta="Qual a diferenca entre Entrada, Saida, Ajuste e Transferencia?">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Entrada</strong>: adiciona novas unidades ao estoque (com validade).</li>
            <li><strong>Saida</strong>: remove unidades do estoque, usando a logica FEFO.</li>
            <li><strong>Ajuste</strong>: correcao manual de quantidade (para mais ou para menos), usada em casos excepcionais como perdas ou contagens divergentes.</li>
            <li><strong>Transferencia</strong>: move um lote de um local de armazenamento para outro, sem alterar a quantidade total.</li>
          </ul>
        </FaqItem>
        <FaqItem pergunta="Posso deixar o estoque ficar negativo?">
          <p>
            Por padrao, nao - o sistema bloqueia saidas maiores que o disponivel. Um Administrador pode habilitar
            "Permitir estoque negativo" em Configuracoes, para casos especificos onde isso e' aceitavel.
          </p>
        </FaqItem>
        <FaqItem pergunta="Onde vejo o historico de tudo que ja aconteceu com o estoque?">
          <p>
            Na tela <strong>Movimentacoes</strong>. Todo evento (entrada, saida, ajuste, transferencia) fica
            registrado para sempre, com data, usuario responsavel e motivo - nada e' apagado, para fins de
            auditoria.
          </p>
        </FaqItem>
      </FaqSecao>

      <FaqSecao titulo="Dashboard e relatorios">
        <FaqItem pergunta="O que os cards do Dashboard mostram?">
          <p>
            Total de produtos cadastrados, estoque total, quantidade vencida, vencendo hoje, vencendo em 7 e 30
            dias, e quantos produtos estao com estoque abaixo do minimo configurado.
          </p>
        </FaqItem>
        <FaqItem pergunta="Como exporto um relatorio?">
          <p>
            Va em <strong>Relatorios</strong>, escolha o tipo (estoque, vencidos, proximos do vencimento ou
            movimentacoes) e clique em CSV, Excel ou PDF. O arquivo e' baixado direto no seu navegador.
          </p>
        </FaqItem>
      </FaqSecao>

      <FaqSecao titulo="Cadastros auxiliares">
        <FaqItem pergunta="Como funcionam Categorias, Unidades e Locais?">
          <p>
            Sao classificacoes auxiliares usadas nos produtos e lotes. Ficam todas na tela <strong>Cadastros</strong>,
            organizadas em abas. Um Administrador pode criar, desativar e reativar itens em cada uma.
          </p>
        </FaqItem>
        <FaqItem pergunta="O que acontece quando eu desativo uma categoria/unidade/local?">
          <p>
            O item para de aparecer como opcao em novos cadastros, mas continua existindo (nada e' apagado). Ele vai
            automaticamente para o final da lista, com um botao <strong>"Reativar"</strong> visivel caso voce
            precise usa-lo de novo no futuro.
          </p>
        </FaqItem>
        <FaqItem pergunta="Como um Administrador cria um novo usuario?">
          <p>
            Na aba <strong>Usuarios</strong> dentro de Cadastros, preencha nome, e-mail, senha e escolha o perfil
            (Usuario ou Administrador), depois clique em Criar.
          </p>
        </FaqItem>
        <FaqItem pergunta="Como altero a permissao de um usuario depois de criado?">
          <p>
            Na mesma aba Usuarios, cada usuario tem um seletor ao lado do nome para trocar entre "Usuario" e
            "Administrador" a qualquer momento. Por seguranca, voce nao pode alterar a propria permissao nem se
            desativar.
          </p>
        </FaqItem>
      </FaqSecao>

      <FaqSecao titulo="Minha conta">
        <FaqItem pergunta="Como troco minha propria senha?">
          <p>
            Clique no icone de chave ("Alterar minha senha") na parte de baixo do menu lateral. Voce precisa
            informar a senha atual e a nova senha para confirmar.
          </p>
        </FaqItem>
        <FaqItem pergunta="Esqueci minha senha, o que faco?">
          <p>
            O sistema ainda nao tem recuperacao automatica de senha por e-mail. Peca para um Administrador acessar
            <strong> Cadastros → Usuarios</strong> e redefinir sua senha por voce (o campo de edicao de usuario
            aceita uma nova senha).
          </p>
        </FaqItem>
        <FaqItem pergunta="Como mudo entre tema claro e escuro?">
          <p>
            Clique no icone de sol/lua no topo do menu lateral. A preferencia fica salva no seu navegador e e'
            lembrada da proxima vez que voce entrar.
          </p>
        </FaqItem>
      </FaqSecao>

      <FaqSecao titulo="Configuracoes e backup">
        <FaqItem pergunta="O que posso configurar em 'Configuracoes'?">
          <p>
            Os prazos de alerta de vencimento (critico, alerta, atencao), o estoque minimo/maximo padrao para novos
            produtos, e se o sistema deve permitir estoque negativo. Essas opcoes so podem ser alteradas por um
            Administrador.
          </p>
        </FaqItem>
        <FaqItem pergunta="Como faco um backup do sistema?">
          <p>
            Va em <strong>Configuracoes → Backup do banco de dados</strong> (visivel apenas para Administradores) e
            clique em "Gerar backup agora". Depois, use o botao de download para salvar o arquivo no seu computador.
          </p>
        </FaqItem>
        <FaqItem pergunta="Com que frequencia devo gerar backups?">
          <p>
            Recomendamos gerar um backup regularmente (por exemplo, uma vez por semana, ou antes de qualquer
            atualizacao importante do sistema) e <strong>baixar o arquivo para fora da VPS</strong> - seu computador
            ou um servico de nuvem - ja que os backups gerados pela tela ficam guardados dentro do proprio servidor.
          </p>
        </FaqItem>
      </FaqSecao>

      <FaqSecao titulo="Importacao e exportacao">
        <FaqItem pergunta="Como importo varios produtos de uma vez via planilha?">
          <p>
            Va em <strong>Estoque → Importar produtos via Excel/CSV</strong>, selecione o arquivo e clique em
            "Gerar previa". O sistema mostra quais linhas estao corretas e quais tem erros antes de confirmar - nada
            e' salvo ate voce clicar em "Confirmar importacao".
          </p>
        </FaqItem>
      </FaqSecao>

      <p className="pb-2 text-center text-xs text-slate-400 dark:text-slate-500">
        Nao encontrou o que procurava? Fale com o administrador do sistema na sua empresa.
      </p>
    </div>
  );
}
