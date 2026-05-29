import {
    anoMesAtual,
    startStr,
    hojeStr,
    setInputVal,
    formatarDataParaBusca,
    formatarDataParaExibicao,
    calcularPontos,
    getMetaDiaria,
} from './shared/context.js';

window.formatarDataParaBusca = formatarDataParaBusca;
window.formatarDataParaExibicao = formatarDataParaExibicao;

window.formatarCpf = function(input) {
  let v = input.value.replace(/\D/g, '').slice(0, 11);
  v = v.replace(/(\d{3})(\d)/, '$1.$2');
  v = v.replace(/(\d{3})(\d)/, '$1.$2');
  v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  input.value = v;
};

window.formatarTelefone = function(input) {
  let v = input.value.replace(/\D/g, '').slice(0, 11);
  v = v.replace(/^(\d{2})(\d)/, '($1) $2');
  v = v.replace(/(\d{5})(\d)/, '$1-$2');
  input.value = v;
};

window.motRayanna = [];
window.motJulia = [];
window.motOutros = [];
window.motoristas = [];
window.motoristaSelecionado = null;
window.chartInstanciaInd = null;
window.chartInstanciaGeral = null;
window.diasUteisTravado = true;
window.bancoDadosCloud = {};
window.configMesesCloud = {};
window.configSlaCloud = {};
window.visibilidadeCloud = {};

setInputVal('dataGlobal',        anoMesAtual);
setInputVal('dataLancamento',    hojeStr);
setInputVal('dataRankingInicio', hojeStr);
setInputVal('dataRankingFim',    hojeStr);
setInputVal('mesFiltro',         anoMesAtual);
setInputVal('dataDomInicio',     startStr);
setInputVal('dataDomFim',        hojeStr);
setInputVal('dataFerInicio',     startStr);
setInputVal('dataFerFim',        hojeStr);
setInputVal('dataProjInicio',    startStr);
setInputVal('dataProjFim',       hojeStr);
setInputVal('dataRotaDia',       hojeStr);

window.calcularPontosMotorista = calcularPontos;
window.getMetaDiaria = getMetaDiaria;

window.aplicarRestricoesInterface = function () {
    const funcao = window.usuarioAtualFuncao || 'operador';

    if (funcao === 'operador') {
        console.log('Modo Operador ativado. Ocultando abas sensiveis...');

        const abaFrota = document.getElementById('btnTabLancamentos');
        if (abaFrota) abaFrota.style.display = 'none';

        const abaAuditoria = document.getElementById('btnTabAuditoria');
        if (abaAuditoria) abaAuditoria.style.display = 'none';

        const btnSistema = document.querySelector('.btn-sistema[onclick="window.abrirModalSistema()"]');
        if (btnSistema) btnSistema.style.display = 'none';

        window.mudarAba('rotas');
    } else {
        console.log('Modo Admin ativado. Acesso total.');
    }
};
