import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// O CÃ‰REBRO: CARREGA TUDO DO SUPABASE
// =============================================================
async function carregarDadosDoSupabase() {
    try {
        window.motoristas = [];
        window.motRayanna = [];
        window.motJulia   = [];
        window.motOutros  = [];
        window.motoristasInativos = [];

        // 1. LanÃ§amentos
        const { data: lancs, error: erroLancs } = await supabase
            .from('lancamentos')
            .select('*')
            .is('cancelado_em', null);

        if (erroLancs) throw erroLancs;
        const { data: mots, error: erroMots } = await supabase
        .from('motoristas')
        .select('*');

        if (erroMots) throw erroMots;

        window.bancoDadosCloud = {};

        if (lancs) {
            lancs.forEach(l => {
                if (!window.bancoDadosCloud[l.data]) {
                    window.bancoDadosCloud[l.data] = {};
                }
                window.bancoDadosCloud[l.data][l.motorista_nome.toUpperCase().trim()] = {
                    anexoNome: l.anexo_nome,
                    anexoUrl: l.anexo_url,
                    anexoPath: l.anexo_path,
                    anexoTipo: l.anexo_tipo,
                    servicos: l.quantidade_servicos,
                    valor: parseFloat(l.valor_faturamento) || 0,
                    isFeriado: l.is_feriado,
                    ganhouBonusSemana: l.ganhou_bonus_semana,
                    tipoVeiculo: l.tipo_veiculo,
                    valorExtra: parseFloat(l.valor_extra) || 0,
                    pontos: l.quantidade_servicos,
                    observacao: l.observacao,
                    status: l.status_servico,
                };
            });
        }

        // 2. Motoristas
        window.motoristasInativos = []; // lista dos inativos
        if (mots) {
          mots.forEach(m => {
        const nomeNorm = m.nome.toUpperCase().trim();
if (m.status === 'inativo') {
    window.motoristasInativos.push(nomeNorm);
    return;
}
window.motoristas.push(nomeNorm);
if (m.turno === 'dia')        window.motRayanna.push(nomeNorm);
else if (m.turno === 'noite') window.motJulia.push(nomeNorm);
else                          window.motOutros.push(nomeNorm);
    });
}
        window.motoristas.sort();

        // 3. Dias Ãšteis
        const { data: configs } = await supabase.from('config_meses').select('*');
        window.configMesesCloud = {};
        if (configs) configs.forEach(c => { window.configMesesCloud[c.ano_mes] = c.dias_uteis_sla; });

        // 4. SLAs individuais
        const { data: slas } = await supabase.from('config_slas').select('*');
        window.configSlaCloud = {};
        if (slas) slas.forEach(s => { window.configSlaCloud[s.chave] = parseFloat(s.valor); });

        // 5. Visibilidade do MÃªs
        const { data: visib } = await supabase.from('visibilidade_mes').select('*');
        window.visibilidadeCloud = {};
        if (visib) {
            visib.forEach(v => {
                const firstUnder = v.chave.indexOf('_');
                const mesKey = v.chave.substring(0, firstUnder);
                const nomKey = v.chave.substring(firstUnder + 1);
                if (!window.visibilidadeCloud[mesKey]) window.visibilidadeCloud[mesKey] = {};
                window.visibilidadeCloud[mesKey][nomKey] = v.status;
            });
        }

        // Atualiza a tela
        window.reconstruirListasMotoristas();

        if (window.motoristaSelecionado) {
            window.carregarHistoricoMotorista();
            window.atualizarResumosDoMotorista();
            window.atualizarGraficosProjecao();
            window.atualizarSlaInput();
        }

        window.sincronizarMesFiltro();
        window.atualizarResumosGlobais();
        window.gerarRankingPeriodo();
        window.gerarRankingMensal();
        window.gerarPainelFeriados();

       // âœ… REGRAS DE PERMISSÃƒO â€” chamada uma Ãºnica vez aqui
        window.aplicarRestricoesInterface();

        const loader = document.getElementById('loader');
        if (loader) {
            loader.style.opacity = '0';
            setTimeout(() => { loader.style.display = 'none'; }, 500);
        }
    } catch (error) {
        console.error('ERRO AO CARREGAR:', error);
        alert('Erro ao carregar dados: ' + error.message);
        
        const loader = document.getElementById('loader');
        if (loader) { 
            loader.style.opacity = '0';
            setTimeout(() => { loader.style.display = 'none'; }, 500);
        }
    }
}

window.carregarDadosDoSupabase = carregarDadosDoSupabase;
// =============================================================
// GRAVAÃ‡ÃƒO DE LANÃ‡AMENTOS
// =============================================================
window.syncToSupabase = async function (dataStr, motoristaNome) {
    const lanc = window.bancoDadosCloud[dataStr]?.[motoristaNome];
    if (!lanc) return;

    const dadosParaSalvar = {
    anexo_nome:           lanc.anexoNome    || null,
    anexo_url:            lanc.anexoUrl     || null,
    anexo_path:           lanc.anexoPath    || null,
    anexo_tipo:           lanc.anexoTipo    || null,
    data:                 dataStr,
    motorista_nome:       motoristaNome,
    status_servico:       lanc.status,
    tipo_veiculo:         lanc.tipoVeiculo,
    quantidade_servicos:  lanc.servicos,
    valor_faturamento:    lanc.valor,
    valor_extra:          lanc.valorExtra,
    is_feriado:           lanc.isFeriado,
    ganhou_bonus_semana:  lanc.ganhouBonusSemana,
    observacao:           lanc.observacao,
    cancelado_em:         null,
    cancelado_por:        null,
    cancelado_por_email:  null,
    motivo_cancelamento:  null,
};

    const { error } = await supabase
        .from('lancamentos')
        .upsert(dadosParaSalvar, { onConflict: 'data,motorista_nome' });

    if (error) {
        console.error('Erro na nuvem:', error.message);
        alert('Erro ao salvar: ' + error.message);
    }
};

// =============================================================
