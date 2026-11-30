// Central de Utilidades: cálculos, validações e atualização da interface.

const moeda = (valor) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const despesas = [];
let proximoIdDespesa = 1;

function mostrarResultado(formulario, mensagem, erro = false) {
  const resultado = document.querySelector(`#painel-${formulario.dataset.formulario} .resultado`);
  resultado.textContent = mensagem;
  resultado.classList.remove('vazio');
  resultado.classList.toggle('erro', erro);
}

function numeroDoCampo(formulario, nome) {
  const campo = formulario.elements.namedItem(nome);
  const valor = campo.valueAsNumber;
  if (campo.value.trim() === '' || !Number.isFinite(valor)) return null;
  return valor;
}

function calcularDesconto(preco, percentual) {
  const economia = preco * percentual / 100;
  return { economia, precoFinal: preco - economia };
}

function calcularParcela(total, quantidade) {
  return total / quantidade;
}

function simularInvestimento(inicial, aporteMensal, taxaPercentual, meses) {
  let saldo = inicial;
  let totalInvestido = inicial;
  for (let mes = 1; mes <= meses; mes++) {
    saldo *= 1 + taxaPercentual / 100;
    saldo += aporteMensal;
    totalInvestido += aporteMensal;
  }
  return { saldoFinal: saldo, totalInvestido, rendimento: saldo - totalInvestido };
}

function mostrarErroDespesas(mensagem) {
  const resumo = document.querySelector('[data-resumo-despesas]');
  resumo.textContent = mensagem;
  resumo.classList.add('erro');
  resumo.classList.remove('vazio');
}

function atualizarResumoDespesas() {
  const lista = document.querySelector('[data-lista-despesas]');
  const resumo = document.querySelector('[data-resumo-despesas]');
  const saidaTotal = document.querySelector('[data-total-despesas]');
  const pessoasCampo = document.querySelector('#pessoas');
  const pessoas = pessoasCampo.valueAsNumber;
  let total = 0;
  let indice = 0;
  if (despesas.length > 0) {
    do {
      total += despesas[indice].valor;
      indice++;
    } while (indice < despesas.length);
  }

  lista.replaceChildren();
  for (const despesa of despesas) {
    const item = document.createElement('li');
    item.className = 'item-despesa';
    const descricao = document.createElement('span');
    descricao.textContent = `${despesa.nome}: ${moeda(despesa.valor)}`;
    const remover = document.createElement('button');
    remover.type = 'button';
    remover.className = 'remover-despesa';
    remover.dataset.removerDespesa = despesa.id;
    remover.setAttribute('aria-label', `Remover ${despesa.nome}`);
    remover.textContent = 'Remover';
    item.append(descricao, remover);
    lista.append(item);
  }

  resumo.classList.remove('erro');
  resumo.classList.toggle('vazio', despesas.length === 0);
  resumo.textContent = despesas.length ? `${despesas.length} despesa(s) cadastrada(s).` : 'Adicione uma despesa para começar.';
  const pessoasValidas = Number.isInteger(pessoas) && pessoas > 0;
  saidaTotal.innerHTML = `Total: ${moeda(total)}<br>Cada pessoa paga: ${pessoasValidas ? moeda(total / pessoas) : 'Informe uma quantidade válida de pessoas.'}`;
  saidaTotal.classList.toggle('erro', !pessoasValidas);
}

function adicionarDespesa() {
  const nomeCampo = document.querySelector('#nome-despesa');
  const valorCampo = document.querySelector('#valor-despesa');
  const nome = nomeCampo.value.trim();
  const valor = valorCampo.valueAsNumber;

  if (!nome || !Number.isFinite(valor) || valor <= 0) {
    mostrarErroDespesas('Informe uma descrição e um valor maior que zero para cadastrar a despesa.');
    if (!nome) nomeCampo.focus();
    else valorCampo.focus();
    return;
  }

  despesas.push({ id: proximoIdDespesa++, nome, valor });
  nomeCampo.value = '';
  valorCampo.value = '';
  nomeCampo.focus();
  atualizarResumoDespesas();
}

function executarCalculo(formulario) {
  const tipo = formulario.dataset.formulario;
  let mensagem;
  switch (tipo) {
    case 'desconto': {
      const preco = numeroDoCampo(formulario, 'preco');
      const percentual = numeroDoCampo(formulario, 'percentual');
      if (preco === null || percentual === null || preco < 0 || percentual < 0 || percentual > 100) {
        mostrarResultado(formulario, 'Informe um preço válido e um desconto entre 0% e 100%.', true);
        return;
      }
      const resultado = calcularDesconto(preco, percentual);
      mensagem = `Preço original: ${moeda(preco)}\nDesconto: ${percentual}%\nEconomia: ${moeda(resultado.economia)}\nPreço final: ${moeda(resultado.precoFinal)}`;
      break;
    }
    case 'parcelas': {
      const total = numeroDoCampo(formulario, 'total');
      const quantidade = numeroDoCampo(formulario, 'quantidade');
      if (total === null || quantidade === null || total < 0 || !Number.isInteger(quantidade) || quantidade < 1) {
        mostrarResultado(formulario, 'Informe um valor válido e um número inteiro de parcelas maior que zero.', true);
        return;
      }
      mensagem = `Valor total: ${moeda(total)}\n${quantidade} parcela(s) de ${moeda(calcularParcela(total, quantidade))}, sem juros.`;
      break;
    }
    case 'investimento': {
      const inicial = numeroDoCampo(formulario, 'inicial');
      const aporte = numeroDoCampo(formulario, 'aporte');
      const taxa = numeroDoCampo(formulario, 'taxa');
      const meses = numeroDoCampo(formulario, 'meses');
      if ([inicial, aporte, taxa, meses].some((valor) => valor === null || valor < 0) || !Number.isInteger(meses) || meses < 1) {
        mostrarResultado(formulario, 'Preencha valores não negativos. O período deve ser um número inteiro de meses.', true);
        return;
      }
      const resultado = simularInvestimento(inicial, aporte, taxa, meses);
      mensagem = `Saldo final: ${moeda(resultado.saldoFinal)}\nTotal investido: ${moeda(resultado.totalInvestido)}\nRendimento: ${moeda(resultado.rendimento)}`;
      break;
    }
    default:
      mostrarResultado(formulario, 'Não foi possível identificar essa ferramenta.', true);
      return;
  }
  mostrarResultado(formulario, mensagem);
}

document.querySelectorAll('.formulario').forEach((formulario) => {
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    executarCalculo(formulario);
  });
});

function selecionarFerramenta(nome, rolar = false) {
  document.querySelectorAll('.aba').forEach((aba) => {
    const selecionada = aba.dataset.ferramenta === nome;
    aba.classList.toggle('ativa', selecionada);
    aba.setAttribute('aria-selected', String(selecionada));
    aba.tabIndex = selecionada ? 0 : -1;
  });
  document.querySelectorAll('.painel-ferramenta').forEach((painel) => {
    const selecionado = painel.id === `painel-${nome}`;
    painel.classList.toggle('ativa', selecionado);
    painel.hidden = !selecionado;
  });
  if (rolar) document.querySelector('#ferramentas').scrollIntoView({ behavior: 'smooth' });
}

document.querySelectorAll('.aba').forEach((aba) => {
  aba.addEventListener('click', () => selecionarFerramenta(aba.dataset.ferramenta));
  aba.addEventListener('keydown', (evento) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(evento.key)) return;
    evento.preventDefault();
    const abas = [...document.querySelectorAll('.aba')];
    const atual = abas.indexOf(aba);
    const passo = evento.key === 'ArrowRight' ? 1 : -1;
    const proxima = abas[(atual + passo + abas.length) % abas.length];
    selecionarFerramenta(proxima.dataset.ferramenta);
    proxima.focus();
  });
});

document.querySelectorAll('[data-abrir]').forEach((botao) => {
  botao.addEventListener('click', () => selecionarFerramenta(botao.dataset.abrir, true));
});

document.querySelector('[data-adicionar-despesa]').addEventListener('click', adicionarDespesa);
document.querySelector('[data-lista-despesas]').addEventListener('click', (evento) => {
  const botao = evento.target.closest('[data-remover-despesa]');
  if (!botao) return;
  const indice = despesas.findIndex((despesa) => despesa.id === Number(botao.dataset.removerDespesa));
  if (indice !== -1) despesas.splice(indice, 1);
  atualizarResumoDespesas();
});
document.querySelector('#pessoas').addEventListener('input', atualizarResumoDespesas);
document.querySelector('#nome-despesa').addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter') {
    evento.preventDefault();
    document.querySelector('#valor-despesa').focus();
  }
});
document.querySelector('#valor-despesa').addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter') {
    evento.preventDefault();
    adicionarDespesa();
  }
});

atualizarResumoDespesas();
