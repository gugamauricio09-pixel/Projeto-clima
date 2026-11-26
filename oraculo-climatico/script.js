const formBusca = document.getElementById('form-busca');
const inputCidade = document.getElementById('input-cidade');
const statusMsg = document.getElementById('status-msg');
const cardResultado = document.getElementById('resultado');

// Mapeamento dos códigos meteorológicos da Open-Meteo (WMO)
const codigosClima = {
    0: { texto: 'Céu limpo', icone: '☀️' },
    1: { texto: 'Predominantemente limpo', icone: '🌤️' },
    2: { texto: 'Parcialmente nublado', icone: '⛅' },
    3: { texto: 'Nublado', icone: '☁️' },
    45: { texto: 'Neblina', icone: '🌫️' },
    48: { texto: 'Nevoeiro denso', icone: '🌫️' },
    51: { texto: 'Garoa leve', icone: '🌦️' },
    53: { texto: 'Garoa moderada', icone: '🌦️' },
    55: { texto: 'Garoa intensa', icone: '🌧️' },
    61: { texto: 'Chuva leve', icone: '🌧️' },
    63: { texto: 'Chuva moderada', icone: '🌧️' },
    65: { texto: 'Chuva forte', icone: '⛈️' },
    80: { texto: 'Pancadas de chuva leves', icone: '🌦️' },
    81: { texto: 'Pancadas de chuva moderadas', icone: '🌧️' },
    82: { texto: 'Pancadas de chuva violentas', icone: '⛈️' },
    95: { texto: 'Trovoadas', icone: '⛈️' },
    96: { texto: 'Trovoadas com granizo', icone: '⛈️' },
    99: { texto: 'Tempestade severa', icone: '⛈️' }
};

// Gera uma visão geral amigável baseada na temperatura e condição
function gerarVisaoGeral(temp, codigo) {
    let faixaTemp = '';
    if (temp < 13) {
        faixaTemp = 'Faz bastante frio na região; ideal separar casacos pesados.';
    } else if (temp >= 13 && temp < 20) {
        faixaTemp = 'Clima ameno e friozinho agradável, pede um agasalho leve.';
    } else if (temp >= 20 && temp < 28) {
        faixaTemp = 'Temperatura muito agradável e confortável para atividades ao ar livre.';
    } else if (temp >= 28 && temp < 34) {
        faixaTemp = 'Dia quente! Lembre-se de beber bastante água e usar protetor solar.';
    } else {
        faixaTemp = 'Calor intenso! Evite exposição direta ao sol nos horários de pico e hidrate-se.';
    }

    const temChuva = [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(codigo);
    const avisoChuva = temChuva ? ' Há registro de chuva no momento, leve um guarda-chuva.' : '';

    return `${faixaTemp}${avisoChuva}`;
}

function mostrarStatus(mensagem, isErro = false) {
    statusMsg.textContent = mensagem;
    statusMsg.className = isErro ? 'status erro' : 'status';
    statusMsg.classList.remove('hidden');
    cardResultado.classList.add('hidden');
}

async function buscarClima(termoBusca) {
    mostrarStatus('Consultando o Oráculo...');

    try {
        // 1. Separa cidade e estado caso o usuário digite "Curitiba, PR" ou "Curitiba - PR"
        const partes = termoBusca.split(/[,-]/).map(p => p.trim());
        const nomeCidade = partes[0];
        const filtroEstado = partes[1] ? partes[1].toLowerCase() : null;

        // 2. Busca coordenadas da cidade (API Geocoding Open-Meteo)
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nomeCidade)}&count=10&language=pt&format=json`;
        const geoResp = await fetch(geoUrl);
        const geoData = await geoResp.json();

        if (!geoData.results || geoData.results.length === 0) {
            mostrarStatus('Localidade não encontrada. Verifique a ortografia e tente novamente.', true);
            return;
        }

        // Filtra apenas resultados do Brasil (country_code === 'BR')
        let locaisBrasil = geoData.results.filter(local => local.country_code === 'BR');

        if (locaisBrasil.length === 0) {
            mostrarStatus('Nenhuma cidade brasileira encontrada com esse nome.', true);
            return;
        }

        // Se o usuário informou o estado (ex: "SP" ou "São Paulo"), tenta filtrar por ele
        let localEscolhido = locaisBrasil[0];
        if (filtroEstado) {
            const matchEstado = locaisBrasil.find(l => 
                l.admin1 && l.admin1.toLowerCase().includes(filtroEstado)
            );
            if (matchEstado) {
                localEscolhido = matchEstado;
            }
        }

        // 3. Busca o clima atual usando latitude e longitude
        const { latitude, longitude, name, admin1 } = localEscolhido;
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=America%2FSao_Paulo`;
        
        const weatherResp = await fetch(weatherUrl);
        const weatherData = await weatherResp.json();
        const atual = weatherData.current;

        // 4. Atualiza a interface
        const tempArredondada = Math.round(atual.temperature_2m);
        const infoClima = codigosClima[atual.weather_code] || { texto: 'Condição variável', icone: '🌡️' };

        document.getElementById('nome-cidade').textContent = name;
        document.getElementById('estado-pais').textContent = `${admin1 ? admin1 + ' - ' : ''}Brasil`;
        document.getElementById('icone-clima').textContent = infoClima.icone;
        document.getElementById('temperatura').textContent = tempArredondada;
        document.getElementById('descricao-clima').textContent = infoClima.texto;
        document.getElementById('visao-geral').textContent = gerarVisaoGeral(tempArredondada, atual.weather_code);
        
        document.getElementById('sensacao').textContent = `${Math.round(atual.apparent_temperature)}°C`;
        document.getElementById('umidade').textContent = `${atual.relative_humidity_2m}%`;
        document.getElementById('vento').textContent = `${Math.round(atual.wind_speed_10m)} km/h`;

        statusMsg.classList.add('hidden');
        cardResultado.classList.remove('hidden');

    } catch (erro) {
        console.error(erro);
        mostrarStatus('Erro ao conectar com o serviço meteorológico. Tente novamente.', true);
    }
}

formBusca.addEventListener('submit', (e) => {
    e.preventDefault();
    const valor = inputCidade.value.trim();
    if (valor) {
        buscarClima(valor);
    }
});