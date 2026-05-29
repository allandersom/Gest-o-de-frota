import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// RESTAURAÃ‡ÃƒO DE BACKUP
// =============================================================
window.processarRestauracaoBackup = function (event) {
    const arquivo = event.target.files?.[0];
    if (!arquivo) return;
    alert('AtenÃ§Ã£o: A funÃ§Ã£o de restaurar backup via arquivo estÃ¡ temporariamente desativada no modo SQL para evitar corrupÃ§Ã£o de dados.');
    const elInput = document.getElementById('inputRestaurarBackup');
    if (elInput) elInput.value = '';
};

// =============================================================
