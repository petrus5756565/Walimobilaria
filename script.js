const STORAGE_IMOVEIS_KEY = "imobiliariaWal.imoveis";
const STORAGE_MENSAGENS_KEY = "imobiliariaWal.mensagens";
const STORAGE_BROKER_TOKEN_KEY = "imobiliariaWal.brokerToken";

const imoveisIniciais = [
    {
        id: 1,
        titulo: "Casa Moderna com Piscina",
        local: "Jardins, São Paulo",
        preco: "R$ 1.200.000",
        area: "320 m²",
        quartos: 4,
        banheiros: 3,
        vaga: 2,
        descricao: "Casa elegante com piscina, área gourmet e acabamento premium.",
        imagens: [
            "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1460317442991-0ec209397118?auto=format&fit=crop&w=1200&q=80"
        ]
    },
    {
        id: 2,
        titulo: "Apartamento Vista Mar",
        local: "Copacabana, Rio de Janeiro",
        preco: "R$ 850.000",
        area: "180 m²",
        quartos: 3,
        banheiros: 2,
        vaga: 1,
        descricao: "Apartamento com vista panorâmica, varanda e excelente localização.",
        imagens: [
            "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80"
        ]
    },
    {
        id: 3,
        titulo: "Cobertura Duplex",
        local: "Meireles, Fortaleza",
        preco: "R$ 2.100.000",
        area: "410 m²",
        quartos: 5,
        banheiros: 4,
        vaga: 3,
        descricao: "Cobertura sofisticada com espaço gourmet, piscina e vista privilegiada.",
        imagens: [
            "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80"
        ]
    }
];

function normalizarImagens(imagens) {
    if (Array.isArray(imagens)) {
        return imagens.filter(Boolean);
    }

    if (typeof imagens === "string") {
        return imagens.split(/\n|,/).map(url => url.trim()).filter(Boolean);
    }

    return [];
}

function carregarDados() {
    try {
        const imoveisSalvos = JSON.parse(localStorage.getItem(STORAGE_IMOVEIS_KEY));
        const mensagensSalvas = JSON.parse(localStorage.getItem(STORAGE_MENSAGENS_KEY));

        return {
            imoveis: Array.isArray(imoveisSalvos) && imoveisSalvos.length ? imoveisSalvos : imoveisIniciais,
            mensagens: Array.isArray(mensagensSalvas) ? mensagensSalvas : []
        };
    } catch {
        return {
            imoveis: imoveisIniciais,
            mensagens: []
        };
    }
}

let listaImoveis = carregarDados().imoveis;
let slideAtual = 0;
let timerCarrossel = null;
let brokerToken = localStorage.getItem(STORAGE_BROKER_TOKEN_KEY) || "";

function salvarImoveis() {
    localStorage.setItem(STORAGE_IMOVEIS_KEY, JSON.stringify(listaImoveis));
}

function salvarMensagem(mensagem) {
    const mensagens = JSON.parse(localStorage.getItem(STORAGE_MENSAGENS_KEY) || "[]");
    mensagens.push(mensagem);
    localStorage.setItem(STORAGE_MENSAGENS_KEY, JSON.stringify(mensagens));
}

function renderizarImoveis(imoveis = listaImoveis) {
    const grid = document.getElementById("gridImoveis");
    if (!grid) return;

    grid.innerHTML = "";

    if (imoveis.length === 0) {
        grid.innerHTML = "<p class='empty-state'>Nenhum imóvel encontrado.</p>";
        return;
    }

    imoveis.forEach(imovel => {
        const imagens = normalizarImagens(imovel.imagens);
        const imagemPrincipal = imagens[0] || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80";

        const card = `
            <article class="card-imovel">
                <div class="card-photo">
                    <img src="${imagemPrincipal}" alt="${imovel.titulo}">
                    <span class="photo-badge">${imagens.length} foto${imagens.length > 1 ? "s" : ""}</span>
                </div>
                <div class="card-info">
                    <div class="card-header">
                        <h3>${imovel.titulo}</h3>
                        <span class="tag">Destaque</span>
                    </div>
                    <p class="local">📍 ${imovel.local}</p>
                    <p class="descricao">${imovel.descricao}</p>
                    <div class="details">
                        <span>Área: ${imovel.area}</span>
                        <span>Quartos: ${imovel.quartos}</span>
                        <span>Banheiros: ${imovel.banheiros}</span>
                        <span>Vagas: ${imovel.vaga}</span>
                    </div>
                    <div class="card-footer">
                        <p class="preco">${imovel.preco}</p>
                        <button type="button">Agendar visita</button>
                    </div>
                </div>
            </article>
        `;

        grid.innerHTML += card;
    });
}

function renderizarCarrossel() {
    const track = document.getElementById("carouselTrack");
    if (!track) return;

    const slides = listaImoveis.slice(0, 4).map(imovel => {
        const imagens = normalizarImagens(imovel.imagens);
        const imagemPrincipal = imagens[0] || "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1400&q=80";

        return `
            <div class="carousel-slide">
                <img src="${imagemPrincipal}" alt="${imovel.titulo}">
                <div class="carousel-caption">
                    <h3>${imovel.titulo}</h3>
                    <p>${imovel.local}</p>
                </div>
            </div>
        `;
    }).join("");

    track.innerHTML = slides;

    if (listaImoveis.length > 1) {
        iniciarCarrossel();
    }
}

function mostrarSlide(index) {
    const slides = document.querySelectorAll(".carousel-slide");
    if (!slides.length) return;

    if (index >= slides.length) slideAtual = 0;
    if (index < 0) slideAtual = slides.length - 1;

    slides.forEach((slide, i) => {
        slide.classList.toggle("active", i === slideAtual);
    });
}

function iniciarCarrossel() {
    clearInterval(timerCarrossel);

    timerCarrossel = setInterval(() => {
        slideAtual++;
        mostrarSlide(slideAtual);
    }, 5000);

    mostrarSlide(slideAtual);
}

function buscarImoveis() {
    const termoBusca = document.getElementById("searchInput").value.trim().toLowerCase();

    const imoveisFiltrados = listaImoveis.filter(imovel => {
        return imovel.local.toLowerCase().includes(termoBusca) ||
               imovel.titulo.toLowerCase().includes(termoBusca) ||
               imovel.descricao.toLowerCase().includes(termoBusca);
    });

    renderizarImoveis(imoveisFiltrados);
}

async function carregarImoveisDoServidor() {
    try {
        const response = await fetch("/api/properties");
        const data = await response.json();
        if (data.ok && Array.isArray(data.properties) && data.properties.length) {
            listaImoveis = data.properties;
            salvarImoveis();
            renderizarImoveis();
            renderizarCarrossel();
            renderizarListaBroker();
        }
    } catch {
        console.log("Usando armazenamento local fallback.");
    }
}

function renderizarListaBroker() {
    const list = document.getElementById("brokerPropertiesList");
    if (!list) return;

    list.innerHTML = listaImoveis.slice(0, 6).map(imovel => `
        <div class="broker-property-item">
            <div>
                <strong>${imovel.titulo}</strong>
                <span>${imovel.local} • ${imovel.preco}</span>
            </div>
            <div class="broker-actions">
                <button type="button" class="btn-mini btn-photo" data-action="add-photo" data-id="${imovel.id}">+ foto</button>
                <button type="button" class="btn-mini btn-delete" data-action="delete" data-id="${imovel.id}">Excluir</button>
            </div>
        </div>
    `).join("");
}

async function adicionarFotoAoImovel(id) {
    const imovel = listaImoveis.find(item => String(item.id) === String(id));
    if (!imovel) return;

    const inputArquivo = document.createElement("input");
    inputArquivo.type = "file";
    inputArquivo.accept = "image/*";
    inputArquivo.multiple = true;
    inputArquivo.style.display = "none";

    inputArquivo.addEventListener("change", async () => {
        const arquivos = Array.from(inputArquivo.files || []);
        if (!arquivos.length) return;

        const imagensNovas = await Promise.all(arquivos.map(lerArquivoComoDataUrl));
        const imagensAtualizadas = normalizarImagens([...normalizarImagens(imovel.imagens), ...imagensNovas]);
        imovel.imagens = imagensAtualizadas;
        salvarImoveis();
        renderizarImoveis();
        renderizarCarrossel();
        renderizarListaBroker();
        showBrokerFeedback(`Foto adicionada ao imóvel "${imovel.titulo}".`, "success");
    });

    document.body.appendChild(inputArquivo);
    inputArquivo.click();
    inputArquivo.remove();
}

function excluirImovelDoSite(id) {
    const imovel = listaImoveis.find(item => String(item.id) === String(id));
    if (!imovel) return;

    const confirmar = window.confirm(`Deseja excluir o imóvel "${imovel.titulo}"?`);
    if (!confirmar) return;

    listaImoveis = listaImoveis.filter(item => String(item.id) !== String(id));
    salvarImoveis();
    renderizarImoveis();
    renderizarCarrossel();
    renderizarListaBroker();
    showBrokerFeedback(`Imóvel "${imovel.titulo}" excluído.`, "success");
}

function showBrokerFeedback(message, type = "info") {
    const status = document.getElementById("brokerStatus");
    if (!status) return;
    status.textContent = message;
    status.className = `broker-status ${type}`;
}

function mostrarPainelBroker() {
    const auth = document.getElementById("brokerAuth");
    const panel = document.getElementById("brokerPanel");
    if (!auth || !panel) return;

    if (brokerToken) {
        auth.classList.add("hidden");
        panel.classList.remove("hidden");
    } else {
        auth.classList.remove("hidden");
        panel.classList.add("hidden");
    }
}

window.buscarImoveis = buscarImoveis;

document.addEventListener("DOMContentLoaded", () => {
    renderizarImoveis();
    renderizarCarrossel();
    renderizarListaBroker();
    mostrarPainelBroker();
    carregarImoveisDoServidor();

    document.getElementById("brokerLoginForm")?.addEventListener("submit", async function (e) {
        e.preventDefault();
        const payload = {
            email: this.email.value,
            password: this.password.value
        };

        try {
            const response = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (data.ok && data.token) {
                brokerToken = data.token;
                localStorage.setItem(STORAGE_BROKER_TOKEN_KEY, brokerToken);
                mostrarPainelBroker();
                alert("Login realizado com sucesso.");
            } else {
                alert("Credenciais inválidas.");
            }
        } catch {
            alert("Não foi possível entrar no painel do corretor.");
        }
    });

    document.getElementById("logoutBroker")?.addEventListener("click", () => {
        brokerToken = "";
        localStorage.removeItem(STORAGE_BROKER_TOKEN_KEY);
        mostrarPainelBroker();
    });

    document.getElementById("brokerPropertiesList")?.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const action = button.getAttribute("data-action");
        const id = button.getAttribute("data-id");

        if (action === "add-photo") {
            adicionarFotoAoImovel(id);
        }

        if (action === "delete") {
            excluirImovelDoSite(id);
        }
    });

    document.getElementById("brokerPropertyForm")?.addEventListener("submit", async function (e) {
        e.preventDefault();

        const imagens = await coletarImagensDoFormulario(this);
        const novoImovel = {
            id: Date.now(),
            titulo: this.titulo.value,
            local: this.local.value,
            preco: this.preco.value,
            area: this.area.value,
            quartos: Number(this.quartos.value),
            banheiros: Number(this.banheiros.value),
            vaga: Number(this.vaga.value),
            descricao: this.descricao.value,
            imagens
        };

        listaImoveis.unshift(novoImovel);
        salvarImoveis();
        renderizarImoveis();
        renderizarCarrossel();
        renderizarListaBroker();

        try {
            await fetch("/api/properties", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-broker-token": brokerToken
                },
                body: JSON.stringify(novoImovel)
            });
        } catch {
            console.log("Falha ao persistir remoto; mantido no armazenamento local.");
        }

        showBrokerFeedback("Imóvel salvo e publicado no site.", "success");
        this.reset();
    });

    document.getElementById("contactForm")?.addEventListener("submit", function (e) {
        e.preventDefault();

        const mensagem = {
            nome: this.nome.value,
            email: this.email.value,
            mensagem: this.mensagem.value,
            data: new Date().toLocaleString("pt-BR")
        };

        salvarMensagem(mensagem);

        alert("Obrigado! Sua mensagem foi enviada com sucesso.");
        this.reset();
    });

    const prevButton = document.getElementById("prevSlide");
    const nextButton = document.getElementById("nextSlide");

    if (prevButton && nextButton) {
        prevButton.addEventListener("click", () => {
            slideAtual--;
            mostrarSlide(slideAtual);
        });

        nextButton.addEventListener("click", () => {
            slideAtual++;
            mostrarSlide(slideAtual);
        });
    }
});
