# Fernweh Viagens

Diário de viagens de moto do casal **Fernweh Riders (P&D)** — Paola e Deverson, base em Pato Branco–PR.
Projeto pessoal, feito por hobby.

**App:** https://fernwehridersmc.github.io/RiderMC/

## O que faz (versão 5)
- Importa um ou vários arquivos GPX (viagem de vários dias = vários GPX numa viagem só)
- Viagem já feita sem GPX: marca a saída, as paradas e a chegada (busca pelo nome ou toque no mapa) e o app traça o caminho pelas estradas (OSRM, grátis e sem chave). Fica marcado como estimado e dá pra editar depois
- Mostra a rota no mapa (OpenStreetMap) e calcula km e datas
- Paradas: toca no mapa (ou usa o GPS do celular), escolhe o tipo (posto, comida, ponto turístico, monumento, pernoite), escreve a observação, põe fotos e o link do vídeo
- Paradas aparecem como marcos de km na linha do tempo da viagem
- Início com o total do ano (km, viagens, dias, paradas) e todas as rotas no mesmo mapa
- 5 abas: Início, Viagens, Mapa, Moto e Mais
- Gastos por viagem (combustível, comida, hospedagem, pedágio, manutenção, outros) com custo por km
- Abastecimentos com litros e odômetro; km/l pelo método do tanque cheio
- Manutenção da moto com aviso por km e por meses (óleo, corrente, relação, freios, pneus, filtro, revisão)
- Resumo do ano: km por mês, gasto por categoria e recordes
- Mapa geral com filtro por ano e por tipo de parada; botão "Ir com Waze" em cada parada
- Recebe GPX pelo "Compartilhar" do Android (com o app instalado na tela inicial)
- Estatísticas do GPX: tempo rodando, tempo total, média, máxima, altitude, subida acumulada, km por dia e perfil de altitude
- Lugares favoritos ("vale voltar") com Waze
- Rota Biker: lista dos monumentos, visitados e faltando, ligação com a parada do tipo monumento, camada no mapa
- Planejar viagem: roteiro de destinos (abre no Google Maps), checklist de bagagem e "Começar viagem"
- Mídia em cada viagem: fotos, vídeos (360 ou normais, ligados a uma parada) e postagens
- Galeria com todas as fotos, filtro por viagem e tipo
- Postagens: Instagram, Estrada X ou outra; ideia/produzindo/postado; série, link e views; sugestões de favoritos e monumentos sem post
- Imagem pra postar (story 9:16 ou feed 4:5) com rota, números, logo e foto de fundo; compartilha direto pelo Android
- Backup: exporta e importa um arquivo `.json` com tudo, fotos incluídas (lê também backups da versão 1)

## Onde ficam os dados
Só no celular: viagens no `localStorage`, fotos no `IndexedDB`. Nada vai para servidor, nenhuma chave de API.
Exporte o backup depois de cada viagem e guarde no Drive.

## Offline
O `sw.js` guarda o app e os pedaços de mapa já vistos. Sem sinal, o app abre normal; só áreas do mapa nunca vistas ficam em branco.

## Como editar
- O código fica em `src/app.html`.
- Rode `python3 tools/build.py` para gerar o `index.html` (ele embute o Leaflet 1.9.4 de `tools/vendor/`).

## App Android (gravação do trajeto)
- Baixar: https://github.com/fernwehridersmc/RiderMC/releases/latest/download/diario-fernweh.apk
- É o mesmo `index.html` embrulhado com Capacitor 7 (pasta `android-app/`), mais o plugin
  `@capacitor-community/background-geolocation`, que grava com a tela apagada (notificação fixa "Gravando a viagem").
- Cada push no `index.html`, em `assets/` ou em `android-app/` dispara o GitHub Actions (`.github/workflows/android.yml`),
  que gera o APK e publica em Releases.
- O APK é assinado com `android-app/fernweh-app.keystore` (chave fixa, pra atualização instalar por cima).
  Projeto pessoal: a senha está no `scripts/patch_android.py`. Se um dia for pra Play Store, trocar por uma chave guardada em segredo.
- O app e o site guardam os dados separados: use Backup → Exportar num e Importar no outro.


## Versão 2 (dez/2026): Fernweh Viagens
- Visual novo ("hora dourada na serra"): noite de araucária + brasa do pôr do sol, fontes Archivo e IBM Plex Mono embutidas (funcionam offline).
- Dados no IndexedDB (sem o limite de 5 MB do localStorage); a versão antiga é migrada sozinha na primeira abertura.
- **Revisar dados**: acha consumo impossível, odômetro que voltou (com correção em 1 toque quando faltou um dígito), preço sem vírgula, datas no futuro.
- Validação ao lançar abastecimento: preço "629" vira R$ 6,29; avisa odômetro fora de ordem e km/l absurdo antes de salvar.
- **Check-ins** com foto e o mapa **Nosso Brasil** (estados visitados, desenhado no app, offline) + imagem pra postar.
- Juntar viagens (ida e volta gravadas separadas), km corrigido à mão, diário por dia.
- Painel de bordo na gravação: abastecimento e check-in durante a viagem, autonomia, avisar a família pelo WhatsApp, fechar a viagem guiado. Se o Android recarregar o app, a gravação continua sozinha.
- Documentos com vencimento, ficha de emergência, checklist da moto, previsão do tempo no roteiro (Open-Meteo), conquistas, passaporte da Rota Biker.
- Código em `src/` (template, styles, js/*); `python3 tools/build.py` gera o `index.html`.

## Versão 2.2 (dez/2026): imagem "Mapa e fotos"
- Novo modelo na Imagem pra postar: o mapa de verdade da região fica no fundo (OpenStreetMap escurecido, com o crédito no canto), a rota por cima e até 3 fotos escolhidas da galeria do celular.
- Com 1 ou 2 fotos os quadros se ajustam à largura; sem foto, a rota ganha mais espaço. Sem internet, cai no fundo de curvas de nível.
- O modelo antigo continua como "Clássico".

## Versão 2.4 (dez/2026): Linha do tempo do Google
- Nova viagem → **Da Linha do tempo do Google**: escolhe o arquivo `Timeline.json` que o Google Maps exporta (Android: Configurações > Localização > Serviços de localização > Linha do tempo > Exportar dados da Linha do tempo), toca no dia e a viagem fica pronta com o caminho no mapa.
- Lê também o formato do iPhone e os arquivos antigos do Google Takeout (`Records.json` e os arquivos de cada mês).
- Corta sozinho o tempo parado antes de sair e depois de chegar (dá pra ajustar a hora), junta dias seguidos numa viagem só e pode colocar o caminho numa viagem que já foi registrada sem trajeto.
- "Seguir pelas estradas": liga os pontos do Google pelo caminho das estradas (OSRM, grátis, sem chave). Fica marcado como estimado, com Desfazer.
- O arquivo é lido no celular; nada é enviado. Código em `src/js/10-timeline.js`.
