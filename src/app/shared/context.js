import {
    formatarDataParaBusca,
    formatarDataParaExibicao,
    ultimoDiaDoMes,
    getAnoMesAtual,
    getHojeStr,
    primeiroDiaDoMes,
    dataEstaNoMes,
    dataEstaNoIntervalo,
} from '../../utils/date.js';

import {
    formatarMoeda,
    formatarValorNumerico,
    formatarQuantidade,
    formatarQuantidadeMista,
    formatarPercentual,
    formatarNumeroInteligente,
} from '../../utils/format.js';

import {
    calcularValorDia,
    calcularPontos,
    getMetaDiaria,
    getConfigVeiculo,
} from '../../business/financeiro.js';

const supabase = window.supabaseClient;
const hojeStr = getHojeStr();
const anoMesAtual = getAnoMesAtual();
const startStr = primeiroDiaDoMes(anoMesAtual);

function setInputVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val;
}

export {
    supabase,
    hojeStr,
    anoMesAtual,
    startStr,
    setInputVal,
    formatarDataParaBusca,
    formatarDataParaExibicao,
    ultimoDiaDoMes,
    getAnoMesAtual,
    getHojeStr,
    primeiroDiaDoMes,
    dataEstaNoMes,
    dataEstaNoIntervalo,
    formatarMoeda,
    formatarValorNumerico,
    formatarQuantidade,
    formatarQuantidadeMista,
    formatarPercentual,
    formatarNumeroInteligente,
    calcularValorDia,
    calcularPontos,
    getMetaDiaria,
    getConfigVeiculo,
};
