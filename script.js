// Variável global para armazenar os dados do evento
let eventData = {};

// Constantes para formatação
const FORMATACAO = {
    dias: {
        'dia1': '27/08',
        'dia2': '28/08',
        'dia3': '29/08'
    },
    turnos: {
        'manha': 'Manhã',
        'tarde': 'Tarde'
    }
};

document.addEventListener('DOMContentLoaded', function() {
    // Carregar os dados do JSON antes de inicializar a aplicação
    carregarDadosEvento()
        .then(() => {
            // Configurar funcionalidades principais
            configurarBusca();
            configurarFiltroAtividades();
            configurarEventosModal();
            
            // Definir valores padrão para os filtros
            document.getElementById('dayFilter').value = 'dia1';
            document.getElementById('shiftFilter').value = 'manha';
            
            // Carregar atividades com os filtros padrão
            filtrarAtividades('dia1', 'manha');
            
            // Focar o campo de busca automaticamente quando a página carrega
            document.getElementById('searchInput').focus();
        })
        .catch(error => {
            console.error('Erro ao carregar dados:', error);
            // Exibir mensagem de erro para o usuário
            document.getElementById('activitiesContent').innerHTML = 
                '<div class="col-12"><div class="alert alert-danger">Erro ao carregar dados. Por favor, recarregue a página.</div></div>';
        });
});

// Função para carregar os dados do JSON
async function carregarDadosEvento() {
    try {
        const response = await fetch('event-data.json');
        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }
        eventData = await response.json();
        return eventData;
    } catch (error) {
        console.error('Erro ao carregar dados JSON:', error);
        throw error;
    }
}

// Variável global para armazenar a instância do modal
let teamModalInstance = null;

// Função para configurar o filtro de atividades
function configurarFiltroAtividades() {
    const dayFilter = document.getElementById('dayFilter');
    const shiftFilter = document.getElementById('shiftFilter');
    const filterButton = document.getElementById('filterButton');
    
    // Função para aplicar filtros
    function aplicarFiltros() {
        const diaFiltrado = dayFilter.value;
        const turnoFiltrado = shiftFilter.value;
        filtrarAtividades(diaFiltrado, turnoFiltrado);
    }
    
    // Eventos para filtros
    filterButton.addEventListener('click', aplicarFiltros);
    dayFilter.addEventListener('change', aplicarFiltros);
    shiftFilter.addEventListener('change', aplicarFiltros);
}

// Função para filtrar atividades com base nos critérios selecionados
function filtrarAtividades(diaFiltrado, turnoFiltrado) {
    const activitiesContent = document.getElementById('activitiesContent');
    activitiesContent.innerHTML = '';
    
    // Array para armazenar todas as atividades filtradas
    const atividadesFiltradas = [];
    
    // Coletar atividades que correspondem aos filtros
    for (const dia in eventData) {
        if (diaFiltrado !== 'all' && dia !== diaFiltrado) continue;
        
        for (const turno in eventData[dia]) {
            if (turnoFiltrado !== 'all' && turno !== turnoFiltrado) continue;
            
            eventData[dia][turno].forEach(atividade => {
                atividadesFiltradas.push({
                    ...atividade,
                    dia: dia,
                    turno: turno
                });
            });
        }
    }
    
    // Verificar se há resultados
    if (atividadesFiltradas.length === 0) {
        activitiesContent.innerHTML = '<div class="col-12"><div class="no-results">Nenhuma atividade encontrada com os filtros selecionados.</div></div>';
        return;
    }
    
    // Exibir as atividades filtradas
    atividadesFiltradas.forEach(atividade => {
        const colDiv = document.createElement('div');
        colDiv.className = 'col-12';
        
        const card = document.createElement('div');
        card.className = 'card schedule-item shadow-sm';
        card.setAttribute('data-id', atividade.id);
        
        card.innerHTML = `
            <div class="card-body p-2">
                <h4 class="card-title h6 mb-1">${atividade.titulo}</h4>
                <div class="d-flex justify-content-between align-items-center">
                    <div class="schedule-time">
                        <i class="far fa-clock me-1"></i>${atividade.horario}
                    </div>
                    <div class="schedule-info">
                        <span class="badge bg-primary me-1">${formatarDia(atividade.dia)}</span>
                        <span class="badge bg-secondary">${formatarTurno(atividade.turno)}</span>
                    </div>
                </div>
            </div>
        `;
        
        // Adicionar evento de clique para mostrar os detalhes da equipe
        card.addEventListener('click', () => {
            // Adicionar efeito de feedback ao clicar
            card.classList.add('bg-light');
            setTimeout(() => card.classList.remove('bg-light'), 300);
            
            mostrarDetalhesEquipe(atividade);
        });
        
        colDiv.appendChild(card);
        activitiesContent.appendChild(colDiv);
    });
}

// Função para mostrar os detalhes da equipe
function mostrarDetalhesEquipe(item) {
    // Validar se o item existe
    if (!item) {
        console.error('Erro: Item não definido');
        return;
    }
    
    try {
        // Preencher o conteúdo do modal
        document.getElementById('modalTitle').textContent = item.titulo || 'Sem título';
        document.getElementById('modalScheduleTime').innerHTML = `
            <i class="far fa-calendar-alt me-1"></i> ${formatarDia(item.dia)} 
            <i class="far fa-clock ms-2 me-1"></i> ${formatarTurno(item.turno)} - ${item.horario}
        `;
        
        const teamList = document.getElementById('teamList');
        teamList.innerHTML = '';
        
        // Verificar se a equipe existe e tem membros
        if (item.equipe && item.equipe.length > 0) {
            // Adicionar cada membro da equipe à lista
            item.equipe.forEach(membro => {
                const li = document.createElement('li');
                li.className = 'list-group-item d-flex justify-content-between align-items-center';
                li.innerHTML = `
                    <span><i class="fas fa-user me-2 text-primary"></i>${membro.nome}</span>
                    <span class="badge bg-primary rounded-pill">${membro.funcao}</span>
                `;
                teamList.appendChild(li);
            });
        } else {
            // Caso não tenha equipe, mostrar mensagem
            teamList.innerHTML = '<li class="list-group-item text-center text-muted">Nenhum membro na equipe</li>';
        }
        
        // Inicializar o modal
        const modalElement = document.getElementById('teamModal');
        
        // Descartar qualquer instância anterior
        if (teamModalInstance) {
            teamModalInstance.dispose();
            teamModalInstance = null;
        }
        
        // Criar uma nova instância do modal sem backdrop
        teamModalInstance = new bootstrap.Modal(modalElement, {
            backdrop: false
        });
        
        // Mostrar o modal
        teamModalInstance.show();
    } catch (error) {
        console.error('Erro ao mostrar detalhes da equipe:', error);
        alert('Ocorreu um erro ao exibir os detalhes. Por favor, tente novamente.');
    }
}

// Formatar o nome do dia
function formatarDia(dia) {
    return FORMATACAO.dias[dia] || dia;
}

// Formatar o nome do turno
function formatarTurno(turno) {
    return FORMATACAO.turnos[turno] || turno;
}

// Função para configurar a busca
function configurarBusca() {
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.getElementById('searchButton');
    const resultsContent = document.getElementById('resultsContent');
    
    // Mostrar a área de resultados por padrão, mas vazia
    resultsContent.innerHTML = '<div class="no-results">Digite um nome para buscar membros da equipe.</div>';
    
    // Função para realizar a busca
    function realizarBusca() {
        const termoBusca = searchInput.value.trim().toLowerCase();
        
        if (termoBusca === '') {
            resultsContent.innerHTML = '<div class="no-results">Digite um nome para buscar membros da equipe.</div>';
            return;
        }
        
        // Limpar resultados anteriores
        resultsContent.innerHTML = '';
        
        // Array para armazenar os resultados
        const resultados = [];
        
        // Percorrer todos os dias, turnos e itens
        for (const dia in eventData) {
            for (const turno in eventData[dia]) {
                eventData[dia][turno].forEach(item => {
                    // Verificar cada membro da equipe
                    item.equipe.forEach(membro => {
                        if (membro.nome.toLowerCase().includes(termoBusca)) {
                            // Adicionar ao resultado
                            resultados.push({
                                membro: membro,
                                atividade: item.titulo,
                                dia: dia,
                                turno: turno,
                                horario: item.horario,
                                item: item
                            });
                        }
                    });
                });
            }
        }
        
        exibirResultadosBusca(resultados, termoBusca);
    }
    
    // Função para exibir os resultados da busca
    function exibirResultadosBusca(resultados, termoBusca) {
        if (resultados.length > 0) {
            // Adicionar contagem de resultados
            const countDiv = document.createElement('div');
            countDiv.className = 'alert alert-success mb-3';
            countDiv.innerHTML = `<i class="fas fa-check-circle me-2"></i>Encontrados <strong>${resultados.length}</strong> resultados para "${termoBusca}"`;
            resultsContent.appendChild(countDiv);
            
            resultados.forEach(resultado => {
                const resultadoItem = document.createElement('div');
                resultadoItem.className = 'result-item';
                resultadoItem.innerHTML = `
                    <h3>${resultado.membro.nome}</h3>
                    <div class="badge bg-secondary mb-2">${resultado.membro.funcao}</div>
                    <p><strong>Atividade:</strong> ${resultado.atividade}</p>
                    <p>
                        <i class="far fa-calendar-alt me-1"></i>
                        <strong>${formatarDia(resultado.dia)}</strong> - ${formatarTurno(resultado.turno)}
                    </p>
                    <p>
                        <i class="far fa-clock me-1"></i>
                        ${resultado.horario}
                    </p>
                `;
                
                resultsContent.appendChild(resultadoItem);
            });
        } else {
            // Mensagem caso não encontre resultados
            resultsContent.innerHTML = '<div class="no-results">Nenhum membro encontrado com esse nome.</div>';
        }
    }
    
    // Evento de clique no botão de busca
    searchButton.addEventListener('click', realizarBusca);
    
    // Evento de pressionar Enter no campo de busca
    searchInput.addEventListener('keypress', function(event) {
        if (event.key === 'Enter') {
            realizarBusca();
        }
    });
    
    // Adicionar evento de input para busca em tempo real após 500ms de inatividade
    let timeoutId;
    searchInput.addEventListener('input', function() {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(realizarBusca, 500);
    });
}

// Adicionar esta função no final do arquivo ou dentro do DOMContentLoaded
function configurarEventosModal() {
    const modalElement = document.getElementById('teamModal');
    
    // Adicionar evento para limpar quando o modal for fechado
    modalElement.addEventListener('hidden.bs.modal', function () {
        if (teamModalInstance) {
            teamModalInstance.dispose();
            teamModalInstance = null;
        }
        
        // Garantir que o backdrop seja removido
        const backdrop = document.querySelector('.modal-backdrop');
        if (backdrop) {
            backdrop.remove();
        }
        
        // Remover classes que o Bootstrap adiciona ao body
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
    });
}
