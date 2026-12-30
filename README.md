# Map GTA6

Mapa interativo e checklist dos veículos especiais de GTA 6, com um álbum das cartas colecionáveis. Em português, inglês e francês. Funciona no navegador e pode ser instalado no celular.

**Projeto de fã, gratuito e não oficial.** Sem ligação com a Rockstar Games ou a Take-Two Interactive.

## O que tem
- Mapa com zoom e filtros por categoria, tipo de carro e região
- Lista de veículos com foto, preços, missão, fontes e nível de confiança
- Álbum das 480 cartas colecionáveis, em 18 coleções: marque as que já tem e veja cada uma no mapa
- 130 armas lendárias e 53 segredos, com o passo a passo
- Marcação de "peguei", salva só no seu aparelho

## Sobre os dados
Reunidos de guias, com valores lidos em capturas do jogo quando disponíveis. A maioria das posições (252 de 299) foi medida em capturas do mapa do jogo publicadas pelo PowerPyx; as demais são aproximadas. Pode haver erros ou informações faltando. Cada ficha mostra as fontes.

## Imagens
O mapa é da Rockstar Games e as fotos são dos sites creditados em cada uma. Elas não estão neste repositório: o app as carrega dos sites de origem.

## Como atualizar
Cada publicação tem um número, a começar pela 1.0: acrescente a nova no topo de `dados/versoes.json`, com a data igual a `atualizado_em`. O número aparece em Sobre.

Edite `dados/veiculos.json`, rode `node build.mjs` e copie todo o conteúdo de `app/pwa/` (com as pastas `icones`, `divulgacao`, `fr` e `en`) para `docs/`, que é a pasta publicada no GitHub Pages.

A imagem que aparece ao compartilhar o link e as capturas do manifesto são feitas por `pwa-src/gera-divulgacao.cjs`; refaça se a aparência mudar.

## Idiomas

O app abre em português, inglês ou francês, conforme o idioma do aparelho; o botão PT/EN/FR no topo troca.

- Textos da tela: `app/js/textos.js` (português → inglês, francês).
- Textos dos veículos: `dados/traducoes.json`. Ao mudar um texto em `dados/veiculos.json`, atualize a tradução correspondente; sem ela, o texto aparece em português.
- As traduções foram feitas pelo projeto e podem ter erros. Nomes de veículos, lugares e missões ficam como no jogo.

## Cartas colecionáveis

- Dados em `dados/cartas.json`. Lista e posições: [GTA Playbook](https://gtaplaybook.com/gta6/answers/collectible-cards/) e [PowerPyx](https://www.powerpyx.com/gta-6-all-collectible-card-sets-locations/), com 383 posições medidas em capturas do mapa do jogo. Os textos foram resumidos e traduzidos pelo projeto.
- As imagens não ficam no projeto: são carregadas da [GTA Wiki](https://gta.wiki/w/Collectible_Card_Sets), com link para a página de cada uma. A arte é da Rockstar Games.
- As cartas com nudez aparecem cobertas (`semarte`), com link para a página original.

## Licença

Todos os direitos reservados: veja [LICENSE](LICENSE). O código pode ser lido, mas não copiado nem republicado sem autorização. O que é de terceiros (Rockstar Games, sites das fotos, fonte Changa One) continua com as regras deles.
