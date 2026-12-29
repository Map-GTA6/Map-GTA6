# Notas da pesquisa (2026-12-23)

App de fãs, não oficial. 299 veículos: 186 carros, 42 motos, 30 outros, 19 barcos, 12 aviões, 10 helicópteros.

## Confiança
- `confirmado` (236): duas origens abertas concordam no local. Regra: PowerPyx + (texto do menu do jogo reproduzido pelo GTABase, ou GTA Boss com redação própria e mesmo tipo de lugar, ou relato de jogador); sem PowerPyx, GTABase + GTA Boss.
  - 176 têm GTA Boss ou jogador como segunda origem.
  - 60 dependem de PowerPyx + texto do próprio jogo. O texto é da Rockstar, não do PowerPyx, mas o GTABase só o transcreve. Se quiser um critério mais duro, rebaixe esses.
  - Não há como provar que dois guias não se consultaram. Rótulos curtos do GTAPlaybook e a área do mapa do GTABase não contam.
- `provavel` (50): uma página aberta. `nao_verificado` (13): trecho de busca ou relato único.
- `local_divergencia`: texto quando as fontes discordam.

## Fotos
- `foto_url`: 296. PowerPyx 253, GTA Boss 42, GTA Playbook 1.
- Sem foto: `vamos-74-vermelho-referencia-a-dom`, `homenagem-a-christine-modelo-nao-informado`, `shirley-s-penumbra`.
- `foto_pagina`: 296 (os mesmos três ficam sem).
- Conferidas visualmente em folhas de miniaturas. PowerPyx: cena do jogo com o veículo; em algumas ele aparece pequeno ou de costas. GTA Boss: render do modelo, não é captura no local.
- O nome no painel do jogo confirmou a identidade do veículo na maioria das fotos do PowerPyx. Em `status-rsx` o painel é do caminhão que carrega o carro ('97 Benson).
- Cada URL respondeu como imagem com Referer de outro site e sem Cross-Origin-Resource-Policy restritivo.
- As imagens são de terceiros (Rockstar e os sites). Só as URLs e o crédito foram registrados; isso não é uma licença de uso, e os sites podem bloquear ou trocar os arquivos.
- As fotos do GTABase foram removidas porque o site bloqueia exibição em outros domínios.

## Mapa
- `ponto_oficial`: 289. Com `ponto_precisao: "captura"` (252), o ponto foi medido alinhando a captura do mapa do jogo publicada pelo PowerPyx ao mapa oficial (diferença típica de 2 a 3 px em 2805x3840), e a `grade` foi recalculada a partir dele. Sem esse campo (37), é o centro de um rótulo impresso no mapa (aproximado).
- `grade`: 283 (quadrados do índice de lugares do mgn.gg). Sem grade nem ponto: 16.
- `mapa` (esquema de reserva): 292. Sem posição: `audacity-sandking`, `highwayman-sanchez`, `kd-s-sfb-1000`, `yago-s-elegy`, `raul-s-tempesta`, `homenagem-a-christine-modelo-nao-informado`, `shirley-s-penumbra`.
- Pins que caíam no mar foram para a âncora da região (menos precisos que antes), inclusive os da base de Goose Key. Ficaram na água os barcos, a ponte e as ilhas nomeadas.
- `regiao` é uma classificação nossa por proximidade; nenhuma fonte aberta define os limites das seis regiões.

## Preços e missões
- `preco_venda_perfeito`: 210; `preco_registro`: 199 (o nome do campo foi mantido, mas o valor do painel NÃO é garantidamente "em estado perfeito").
- 177 preços foram lidos a olho no painel de escaneamento do jogo (capturas do PowerPyx), com o nome no painel conferido. `precos_confianca`: 182 confirmado, 27 provável, 7 não verificado, 83 sem preço.
- Em 56 itens um guia informava outro valor (54 na venda, muitas vezes cerca do dobro). Ficou o valor da tela; o do guia está em `precos_obs`. Hipótese não verificada: o guia mostra o valor sem danos ou sem o rastreador.
- Sem valor no painel: maioria dos carrinhos, barcos, aeronaves e bicicletas (o painel não mostra venda) e itens sem captura com painel.
- `missao_status`: 50 necessária, 5 não precisa, 244 desconhecido.

## Fontes e limites
- Base: PowerPyx (coleções), GTAPlaybook, GTABase, GTA Boss; guias avulsos nas `fontes` de cada item.
- Fóruns: `www.reddit.com` e `gtaforums.com` bloqueados pela rede. Só comentários de jogadores do GTABase foram usados; nenhum nome de usuário foi guardado.
- Recusaram acesso automatizado e foram deixados de lado: `alcasthq.com`, `www.theclick.gg`, `metaforge.app`. `allthings.how` recusou na checagem final de fotos.
- Os marcadores do mapa do GTABase estão ofuscados e não foram decodificados.
- Ids removidos por duplicidade: `ganado-promocional-bar-de-sucos` (= `smush-ganado`), `shitzu-squalo-ultimate` (= `typhoon-squalo`), `grotti-cheetah-95` (= `preziosa-cheetah`), `toros-de-ouro-macico-placa-cashtlks` (= `lustrous-toros`). Progresso salvo com esses ids é ignorado pelo app.

## Segurança dos veículos (24/12/2026)
- `seguranca` em cada veículo: `acesso` (destrancado, trancado, clonador), `alarme` (sim, nao, desligado) e `rastreador` (nenhum, padrao, avancado). `null` = não informado.
- Fonte: página de cada veículo no GTA Boss (258 de 299). Quando o rastreador já tinha sido lido na tela do jogo (`lido: true`, 167), vale o da tela; em 6 casos o GTA Boss informa outro valor (`guia`) e a ficha mostra a divergência.
- Correção: 11 veículos traziam "Key Cloner" nos requisitos, mas o carro do local está destrancado. O requisito saiu.
- Explicações de alarme, chave e rastreador: GTA Playbook (stealing-a-car, trackers) e GTABase (how-to-remove-trackers). Não testado no jogo.
- 13 veículos sem página própria no GTA Boss têm só o que a própria ficha já dizia: rastreador lido na tela do jogo (10) e "Key Cloner" dos requisitos (6). Ficam sem `fonte`; o resto é `null`.

## Divergências em aberto (25/12/2026)
- Carta `americas-next-top-hooker--angel-gold`: a área diz Catalan Key, mas o pino do guia (75.1, 47.9) cai onde os veículos citam Catalan Island; as outras cartas de Catalan Key ficam perto de (74, 62). Falta conferir na página.
- Andares: os guias usam a contagem americana ("third floor" = 2 andares acima da rua). Em francês as cartas dizem "3e niveau"; em português ficou "3º andar".

## Armas lendárias (`armas.json`, 28/12/2026)

- 130 armas. Lista, lugar e pino: GTA Playbook, conferidos com GTA Boss (104) e HeistAtlas (89); divergências em `dv`. Textos com redação nossa, em três idiomas.
- `st` = dano, precisão, manuseio e alcance, de 0 a 10. Vem do GTA Boss; onde ele não tem a arma, do GTA6 Pocket (alguns valores são os do modelo comum); Monty’s 1922, da tela do jogo. Tacos e facas (9) não têm atributos em nenhuma fonte.
- `perde`: ao menos um guia avisa que dá para perder.
- Fotos: GTA6 Pocket, por endereço (`foto` + `-l.webp`), as 130 no mesmo estilo, conferidas uma a uma.
- Sem pino: Mister Mangrove Laird 350, Furry DW-9, Duval Signature ES9 e Caminos Signature K17.

## Segredos novos (28/12/2026)

- 27 itens com `novo: 1`. Base: GTA Playbook; segunda fonte quando existe (VGTimes, Beebom, Gfinity, The Loadout). Só uma fonte: pássaros, bandeira, boxeador, canavial e zorb.
- O pino do cachorro no jet ski é só um exemplo de mar aberto. Domestobot está sem foto.
