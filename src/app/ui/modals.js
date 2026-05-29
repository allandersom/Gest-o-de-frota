import {
    supabase, hojeStr, anoMesAtual, startStr, setInputVal,
    formatarDataParaBusca, formatarDataParaExibicao, ultimoDiaDoMes, getAnoMesAtual, getHojeStr, primeiroDiaDoMes, dataEstaNoMes, dataEstaNoIntervalo,
    formatarMoeda, formatarValorNumerico, formatarQuantidade, formatarQuantidadeMista, formatarPercentual, formatarNumeroInteligente,
    calcularValorDia, calcularPontos, getMetaDiaria, getConfigVeiculo,
} from '../shared/context.js';

// MODAL SISTEMA / BACKUP
// =============================================================
window.abrirModalSistema = function () {
    const modal = document.getElementById('modalSistema');
    if (!modal) { alert('Modal de sistema nÃ£o encontrado no HTML.'); return; }
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    lucide.createIcons();
};

window.fecharModalSistema = function () {
    const modal = document.getElementById('modalSistema');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.style.display = 'none';
    const codigoIA = document.getElementById('codigoIA');
    if (codigoIA) codigoIA.value = '';
};

window.gerarBackup = function () {
    const dadosStr = JSON.stringify(window.bancoDadosCloud, null, 2);
    const blob = new Blob([dadosStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_sgc_${getHojeStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert('Backup gerado com sucesso! Guarde o arquivo .json em um local seguro.');
};

window.apagarTudo = async function () {
    alert('ExclusÃ£o total desativada por seguranÃ§a.');
};

window.importarDadosIA = async function () {
    const jsonText = document.getElementById('codigoIA').value.trim();
    if (!jsonText) { alert('Cole o cÃ³digo gerado pela IA antes de importar!'); return; }

    let dados;
    try {
        dados = JSON.parse(jsonText);
    } catch (e) {
        alert('Erro no cÃ³digo da IA! Verifique se o JSON estÃ¡ correto.');
        return;
    }

    const loader = document.getElementById('loader');
    if (loader) { loader.style.display = 'flex'; loader.style.opacity = '1'; }

    const upsertArray = [];

    dados.forEach(lanc => {
        const dataStr = lanc.data;
        const mot = lanc.motorista.toUpperCase().trim();
        if (!window.motoristas.includes(mot)) return;

        let statusFinal    = (lanc.status || 'normal').toLowerCase();
        let servicosFinais = parseInt(lanc.qtd);
        if (isNaN(servicosFinais)) servicosFinais = 0;

        const isFeriadoFinal   = lanc.isFeriado === true;
        const tipoVeiculoFinal = lanc.veiculo || (window.motOutros.includes(mot) ? 'cacamba' : 'poliguindaste');
        let valorExtraFinal    = parseFloat(lanc.extra) || 0;
        const observacaoFinal  = lanc.observacao || '';

        if (statusFinal !== 'normal') { servicosFinais = 0; valorExtraFinal = 0; }

        const { valorBase, bateuMetaSemana } = calcularValorDia({
            motoristaNome: mot,
            dataStr,
            servicos: servicosFinais,
            tipoVeiculo: tipoVeiculoFinal,
            isFeriado: isFeriadoFinal,
            status: statusFinal,
            bancoDados: window.bancoDadosCloud,
            formatarData: formatarDataParaBusca,
        });

        upsertArray.push({
            data:                 dataStr,
            motorista_nome:       mot,
            status_servico:       statusFinal,
            tipo_veiculo:         tipoVeiculoFinal,
            quantidade_servicos:  servicosFinais,
            valor_faturamento:    valorBase + valorExtraFinal,
            valor_extra:          valorExtraFinal,
            is_feriado:           isFeriadoFinal,
            ganhou_bonus_semana:  bateuMetaSemana,
            observacao:           observacaoFinal,
        });
    });

    if (upsertArray.length > 0) {
        const { error } = await supabase
            .from('lancamentos')
            .upsert(upsertArray, { onConflict: 'data,motorista_nome' });

        if (error) {
            alert('Erro ao importar: ' + error.message);
            if (loader) { loader.style.opacity = '0'; setTimeout(() => { loader.style.display = 'none'; }, 300); }
            return;
        }
        await window.carregarDadosDoSupabase();
    }

    window.fecharModalSistema();
    alert(`Sucesso! ${upsertArray.length} lanÃ§amentos da IA foram injetados.`);
};

// =============================================================
// GERENCIAR MOTORISTAS
// =============================================================
window.gerenciarMotoristas = function () { window.abrirModalGerenciar(); };

window.abrirModalGerenciar = function () {
    const modal    = document.getElementById('modalGerenciar');
    const selOcultar = document.getElementById('ocultarMotNome');
    const selMostrar = document.getElementById('mostrarMotNome');
    const elMes    = document.getElementById('dataGlobal');
    const mesAtualFiltro = elMes?.value ? elMes.value.substring(0, 7) : getAnoMesAtual();

    const lblMes = document.getElementById('lblMesGerenciar');
    if (lblMes) lblMes.innerText = mesAtualFiltro;

    selOcultar.innerHTML = '<option value="">Selecione quem retirar...</option>';
    selMostrar.innerHTML = '<option value="">Selecione quem adicionar...</option>';

    const visibMes = window.visibilidadeCloud[mesAtualFiltro] || {};
    window.motoristas.forEach(m => {
        const isVisible = visibMes[m] !== 'hide';
        if (isVisible) selOcultar.innerHTML += `<option value="${m}">${m}</option>`;
        else           selMostrar.innerHTML += `<option value="${m}">${m}</option>`;
    });

    modal.classList.remove('hidden');
    lucide.createIcons();
};

window.fecharModalGerenciar = function () {
    document.getElementById('modalGerenciar').classList.add('hidden');
    document.getElementById('novoMotNome').value = '';
};

window.addMotoristaModal = async function () {
    const nome  = document.getElementById('novoMotNome').value.toUpperCase().trim();
    const turno = document.getElementById('novoMotTurno').value;
    const elMes = document.getElementById('dataGlobal');
    const mesAtualFiltro = elMes?.value ? elMes.value.substring(0, 7) : getAnoMesAtual();

    if (!nome) { alert('Informe o nome do motorista.'); return; }

    const { error: erroMotorista } = await supabase
        .from('motoristas')
       .upsert({ nome, turno, status: 'ativo' }, { onConflict: 'nome' });

    if (erroMotorista) { alert('Erro ao cadastrar motorista: ' + erroMotorista.message); return; }

    const { error: erroVisibilidade } = await supabase
        .from('visibilidade_mes')
        .upsert({ chave: `${mesAtualFiltro}_${nome}`, status: 'show' }, { onConflict: 'chave' });

    if (erroVisibilidade) { alert('Motorista cadastrado, mas erro ao adicionar no mÃªs: ' + erroVisibilidade.message); return; }

    await window.carregarDadosDoSupabase();
    document.getElementById('novoMotNome').value = '';
    window.fecharModalGerenciar();
    alert('Motorista cadastrado com sucesso!');
};

window.ocultarMotoristaMes = async function () {
    const nome = document.getElementById('ocultarMotNome').value;
    const elMes = document.getElementById('dataGlobal');
    const mesAtualFiltro = elMes?.value ? elMes.value.substring(0, 7) : getAnoMesAtual();
    if (!nome) return;
    await supabase.from('visibilidade_mes').upsert({ chave: `${mesAtualFiltro}_${nome}`, status: 'hide' }, { onConflict: 'chave' });
    await window.carregarDadosDoSupabase();
    window.fecharModalGerenciar();
};

window.mostrarMotoristaMes = async function () {
    const nome = document.getElementById('mostrarMotNome').value;
    const elMes = document.getElementById('dataGlobal');
    const mesAtualFiltro = elMes?.value ? elMes.value.substring(0, 7) : getAnoMesAtual();
    if (!nome) return;
    await supabase.from('visibilidade_mes').upsert({ chave: `${mesAtualFiltro}_${nome}`, status: 'show' }, { onConflict: 'chave' });
    await window.carregarDadosDoSupabase();
    window.fecharModalGerenciar();
};

window.apagarMotoristaDefinitivo = async function () {
    let nome = prompt('âš ï¸ ZONA DE PERIGO: Para APAGAR um motorista definitivamente do painel, digite o NOME EXATO dele abaixo:');
    if (!nome) return;
    nome = nome.toUpperCase().trim();

    if (confirm(`Tem certeza absoluta que deseja EXCLUIR "${nome}"? Ele sumirÃ¡ dos rankings e das listas.`)) {
        await supabase.from('motoristas').update({ status: 'inativo' }).eq('nome', nome);
        await window.carregarDadosDoSupabase();
        window.fecharModalGerenciar();
        alert(`ðŸ—‘ï¸ Motorista ${nome} apagado com sucesso!`);
        if (window.motoristaSelecionado === nome) location.reload();
    }
};

// =============================================================
