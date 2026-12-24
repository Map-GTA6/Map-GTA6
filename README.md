# Garagem Leonida

Mapa interativo e checklist dos veículos especiais de GTA 6, em português. Funciona no navegador e pode ser instalado no celular.

**Projeto de fã, gratuito e não oficial.** Sem ligação com a Rockstar Games ou a Take-Two Interactive.

## O que tem
- Mapa com zoom e filtros por categoria e região
- Lista de veículos com foto, preços, missão, fontes e nível de confiança
- Marcação de "peguei", salva só no seu aparelho

## Sobre os dados
Reunidos de guias, com valores lidos em capturas do jogo quando disponíveis. A maioria das posições (252 de 299) foi medida em capturas do mapa do jogo publicadas pelo PowerPyx; as demais são aproximadas. Pode haver erros ou informações faltando. Cada ficha mostra as fontes.

## Imagens
O mapa é da Rockstar Games e as fotos são dos sites creditados em cada uma. Elas não estão neste repositório: o app as carrega dos sites de origem.

## Como atualizar
Edite `dados/veiculos.json`, rode `node build.mjs` e copie o conteúdo de `app/pwa/` para `docs/`, que é a pasta publicada no GitHub Pages.

## Idiomas

O app abre em português, inglês ou francês, conforme o idioma do aparelho; o botão PT/EN/FR no topo troca.

- Textos da tela: `app/js/textos.js` (português → inglês, francês).
- Textos dos veículos: `dados/traducoes.json`. Ao mudar um texto em `dados/veiculos.json`, atualize a tradução correspondente; sem ela, o texto aparece em português.
- As traduções foram feitas pelo projeto e podem ter erros. Nomes de veículos, lugares e missões ficam como no jogo.
