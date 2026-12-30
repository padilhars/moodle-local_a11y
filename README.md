# A11Y for Moodle

[![License: GPL v3+](https://img.shields.io/badge/license-GPL%20v3%2B-blue.svg)](https://www.gnu.org/licenses/gpl-3.0.html)
[![Moodle](https://img.shields.io/badge/Moodle-5.0%2B-orange.svg)](https://moodle.org)
[![PHP](https://img.shields.io/badge/PHP-8.2%2B-777bb4.svg)](https://www.php.net)

*This section is in English, for international administrators evaluating the plugin. The rest of this README (starting at [A11Y for Moodle - Plugin de Acessibilidade para Moodle](#a11y-for-moodle---plugin-de-acessibilidade-para-moodle)) is in Portuguese, the primary language of the development team and of the institution this plugin was built for.*

An accessibility plugin for Moodle 5.0+ that adds a floating button (FAB) and a panel with **30 accessibility options** organised into 5 categories and **9 ready-made profiles**, available on every page of the site - no third-party browser extension or custom theme required.

## Authorship & copyright

Developed by two Brazilian federal civil servants at Universidade Federal de Pelotas (UFPel):

- **Rodrigo Padilha Silveira** — <padilhars@gmail.com>
- **Jerônimo Medina Madruga** — <jeronimo.madruga@gmail.com>

Copyright is held by **Universidade Federal de Pelotas - UFPel**, not by the individual authors, and not by any separate legal entity. Early development commits used a placeholder copyright notice ("2026 A11y for Moodle project") before this was formalised across the codebase; "A11Y for Moodle"/"A11y for Moodle project" is only ever the plugin's own product/display name, never a separate organisation. Under Brazilian federal public-service law, software the authors developed in their capacity as UFPel employees belongs to the institution, not to them individually - so every file in this repository now consistently credits UFPel as the copyright holder, and the two individuals as `@author`.

## Requirements

- Moodle 5.0 to 5.3 - minimum build 5.0.2+ (Build: 20250906), `2025041402.07` (range confirmed by real CI against the `MOODLE_500_STABLE`, `MOODLE_501_STABLE`, `MOODLE_502_STABLE` and `MOODLE_503_STABLE` branches, plus a real install + PHPUnit run on that exact 5.0.2+ build - see `version.php`'s `$plugin->requires`/`$plugin->supported` and `DECISIONS.md` D92, D95-D99, D108; test against other versions before assuming compatibility).
- PHP minimum depends on the exact Moodle build, not a single number - Moodle core itself raises its own PHP floor over time within the same supported branches, and this plugin never adds a stricter one of its own. The plugin's declared floor, Moodle 5.0.2+ (Build: 20250906) `2025041402.07`, needs only PHP 8.2+ (that exact build's own `admin/environment.xml`/`composer.json` - confirmed by a real PHPUnit run, 64/64 green, under PHP 8.2.36 against a real checkout of it). A later point in the same `MOODLE_500_STABLE` branch already needs PHP 8.3+ (real CI evidence, `DECISIONS.md` D66) - this is why CI only tests PHP 8.3/8.4. Check your own site's exact build against its `admin/environment.xml`, don't assume either number; see `DECISIONS.md` D109.
- No packaged third-party dependencies for installing the plugin itself (the Atkinson Hyperlegible, Lexend and OpenDyslexic fonts, and MediaPipe's WASM runtime, are all bundled locally - nothing is downloaded from a third-party CDN for those). Runtime exceptions: Face Navigation's MediaPipe JavaScript bundle (fetched from jsDelivr) and face-tracking model (fetched from Google's CDN, with SHA-256 integrity verification), the browser's speech synthesis (which may use a remote voice when the device has none for the page language), and the browser's own native `SpeechRecognition` API used by Voice Commands (see "Voice Commands and speech recognition", further down in the Portuguese section, for the full disclosure).

## Installation

1. Extract `local_a11y.zip` so the `a11y` directory ends up at `<moodleroot>/local/a11y` (on Moodle's modern `public/`-webroot layout, that's `<moodleroot>/public/local/a11y`).
2. Visit **Site administration → Notifications** to complete installation, or run:
   ```bash
   php admin/cli/upgrade.php --non-interactive
   ```
3. Done - the accessibility button now appears on every page, for every user (including guests, by default).

---

# A11Y for Moodle - Plugin de Acessibilidade para Moodle

[![Licença: GPL v3+](https://img.shields.io/badge/licença-GPL%20v3%2B-blue.svg)](https://www.gnu.org/licenses/gpl-3.0.html)
[![Moodle](https://img.shields.io/badge/Moodle-5.0%2B-orange.svg)](https://moodle.org)
[![PHP](https://img.shields.io/badge/PHP-8.2%2B-777bb4.svg)](https://www.php.net)
[![Documentação](https://img.shields.io/badge/docs-phpDocumentor%20%7C%20JSDoc%20%7C%20KSS-6f42c1.svg)](docs/README.md)

Um plugin de acessibilidade para Moodle 5.0+ que adiciona um botão flutuante (FAB) e um painel com **30 opções de acessibilidade** organizadas em 5 categorias e **9 perfis prontos**, disponível em qualquer página do site. 

![Acessibilidade para Moodle - Mais inclusão, mais aprendizagem: banner de apresentação do local_a11y com o painel de acessibilidade aberto sobre o painel do Moodle, mostrando os 9 perfis de acessibilidade e a categoria Texto e Tipografia](.github/screenshots/hero/hero-overview.png)

## Autoria

Desenvolvido por dois servidores públicos federais da Universidade Federal de Pelotas (UFPel):

- **Rodrigo Padilha Silveira** — <padilhars@gmail.com>
- **Jerônimo Medina Madruga** — <jeronimo.madruga@gmail.com>

## Motivação

O Moodle não oferece, nativamente, um conjunto abrangente e granular de ferramentas de acessibilidade que o próprio usuário final possa ativar e ajustar em qualquer página, independentemente do tema instalado. Como instituição pública federal, a UFPel tem a responsabilidade — reforçada pela Lei Brasileira de Inclusão (Lei nº 13.146/2015) e pelo eMAG (Modelo de Acessibilidade em Governo Eletrônico) — de garantir que seu ambiente virtual de aprendizagem seja utilizável pela maior parcela possível da comunidade acadêmica, incluindo pessoas com deficiência visual, auditiva, motora e cognitiva.

Este plugin nasceu para preencher essa lacuna: uma camada de personalização de acessibilidade nativa do Moodle, sob controle do próprio usuário, sem depender de extensões de navegador de terceiros ou de temas customizados que exigiriam manutenção contínua e nem sempre cobririam todas as páginas e plugins instalados.

## Por que usar

- **Sem dependências externas empacotadas** — nenhum script ou fonte de terceiro é *baixado* pelo navegador do usuário final além de duas exceções documentadas: a biblioteca JavaScript do MediaPipe (`vision_bundle.mjs`, buscada do jsDelivr) e o modelo de rastreamento facial da Navegação por Face (`face_landmarker.task`, buscado ao vivo do CDN do Google — não empacotado localmente porque a licença de redistribuição desse arquivo específico não é declarada de forma explícita pelo fabricante, ao contrário do restante do MediaPipe, que é Apache-2.0 e por isso já vem empacotado localmente em `mediapipe/` — com verificação de integridade SHA-256 vinculada ao código que de fato executa, via `modelAssetBuffer`); e o ícone ONU. **Comandos por Voz é uma terceira exceção, de natureza diferente**: usa a API nativa `SpeechRecognition` do navegador, que em navegadores baseados em Chromium processa o áudio do microfone em um serviço de reconhecimento de fala remoto do próprio fabricante do navegador (não operado por este plugin nem por este site) — ver "Comandos por Voz e reconhecimento de fala" abaixo.
- **30 opções reais, não uma lista de marketing** — cada uma foi implementada, testada em auditoria de segurança e código morto, e documentada (PHPDoc/JSDoc/KSS completos, ver [`docs/`](docs/README.md)).
- **Zero FOUC**: as preferências do usuário são aplicadas antes da primeira pintura da página, via script inline síncrono.
- **Privacidade real**: a única informação pessoal armazenada *por este plugin* é a preferência de acessibilidade do próprio usuário; a única tabela própria do plugin é 100% agregada e anônima (opcional, desligada por padrão — ver "Estatísticas de uso" abaixo); nada é compartilhado com terceiros *por este plugin* (a exceção de Comandos por Voz acima é comportamento do próprio navegador do usuário, fora do controle do plugin).
- **Feito para produção**: controle de acesso via capabilities do Moodle (`local/a11y:view`), Hooks API (não callbacks legados), auditado quanto a segurança e código morto antes de cada publicação.

## Capturas de tela

<table>
<tr>
<td width="50%"><img src=".github/screenshots/m4/m4-01-profile-dyslexia.png" alt="Perfil de Dislexia ativo: fonte alterada na página e painel mostrando 'Perfil Ativo: Dislexia' com 4 opções ativas"></td>
<td width="50%"><img src=".github/screenshots/bugfix-effects/contrast-dark.png" alt="Modo de contraste escuro aplicado a toda a página, incluindo drawers e navbar"></td>
</tr>
<tr>
<td width="50%"><img src=".github/screenshots/m5/m5-01-virtual-keyboard.png" alt="Teclado virtual em tela aberto na parte inferior da página, com o painel de opções visível simultaneamente"></td>
<td width="50%"><img src=".github/screenshots/bugfix-effects/focus-mode.png" alt="Modo Foco ativo: drawers laterais e abas secundárias ocultos, conteúdo centralizado"></td>
</tr>
</table>

## Requisitos

- A Navegação por Face e os Comandos por Voz exigem HTTPS (contexto seguro do navegador).
- Moodle 5.0 ou superior, até 5.3 - build mínimo 5.0.2+ (Build: 20250906), `2025041402.07` (faixa confirmada por CI real contra as branches `MOODLE_500_STABLE`, `MOODLE_501_STABLE`, `MOODLE_502_STABLE` e `MOODLE_503_STABLE`, mais instalação real + PHPUnit nesse build 5.0.2+ exato - ver `version.php:$plugin->requires`/`$plugin->supported` e DECISIONS.md D92, D95-D99, D108; testar contra outras versões antes de assumir compatibilidade).
- O mínimo de PHP depende do build exato do Moodle, não de um único número - o próprio core do Moodle sobe seu piso de PHP com o tempo dentro das mesmas branches suportadas, e este plugin nunca impõe um piso próprio mais estrito. O piso declarado pelo plugin, Moodle 5.0.2+ (Build: 20250906) `2025041402.07`, exige só PHP 8.2+ (`admin/environment.xml`/`composer.json` desse build exato - confirmado por uma rodada real de PHPUnit, 64/64 verde, sob PHP 8.2.36 contra um checkout real dele). Um ponto mais recente da mesma branch `MOODLE_500_STABLE` já exige PHP 8.3+ (evidência real de CI, `DECISIONS.md` D66) - por isso o CI só testa PHP 8.3/8.4. Confira o build exato do seu site contra o próprio `admin/environment.xml` dele, sem supor nenhum dos dois números; ver `DECISIONS.md` D109.
- Sem dependências externas empacotadas para a instalação do plugin em si (as fontes Atkinson Hyperlegible, Lexend e OpenDyslexic, e o WASM do MediaPipe, são empacotados localmente - nada disso é baixado de CDN de terceiro). Exceções em tempo de execução, detalhadas na seção "Por que usar" acima: a biblioteca (jsDelivr) e o modelo de rastreamento facial da Navegação por Face (buscado ao vivo, com verificação de integridade) e a API nativa de reconhecimento de fala usada por Comandos por Voz.

## Instalação

1. Extraia `local_a11y.zip` de forma que o diretório `a11y` fique em `<moodleroot>/local/a11y` (no layout de webroot moderno do Moodle, com diretório `public/`, isso é `<moodleroot>/public/local/a11y`).
2. Acesse **Administração do site → Notificações** para concluir a instalação, ou rode:
   ```bash
   php admin/cli/upgrade.php --non-interactive
   ```
3. Pronto — o botão de acessibilidade já aparece em todas as páginas para todos os usuários (inclusive visitantes, por padrão).

## O que o plugin faz

### Botão flutuante + painel

- Botão circular (ou quadrado) fixo, canto configurável, com contador de opções ativas.
- Painel com busca, seção de perfis de acessibilidade e categorias de opções — todas colapsáveis individualmente, para não virar uma lista extensa de rolagem.
- Em telas de desktop, o formato do painel é configurável (popover ancorado no botão, gaveta lateral ou modal centralizado); em celulares e tablets pequenos, o painel sempre abre no estilo gaveta, independente dessa configuração — não há espaço de tela suficiente para um popover ou modal flutuante funcionar bem.
- 12 das opções com mais nuances (Dicas de Ferramentas, Leitura Biônica, Ocultar Imagens, Pausar Animações, Silenciar Mídia, Guia de Leitura, Máscara de Leitura, Lupa, Leitor de Tela, Teclado Virtual, Comandos por Voz, Navegação por Face) têm um botão de ajuda "?" com instruções de uso, além da descrição curta que já acompanha cada opção — 13 quando a integração com o VLibras está ativa, que soma Libras à lista.
- **Atalho global `Alt + A`** abre/fecha o painel de qualquer página.
- Focus trap (WCAG 2.2), `Esc` fecha e devolve o foco ao botão, `aria-live` no contador de opções ativas.

### As 30 opções (5 categorias)

| Categoria | Opções |
|---|---|
| Texto e Tipografia | Fonte Legível, Fonte para Dislexia, Destacar Títulos/Links/Botões, Tamanho do Texto, Altura da Linha, Espaçamento do Texto, Espaçamento entre Palavras, Alinhamento do Texto, Leitura Biônica |
| Cores e Contraste | Contraste (4 níveis), Inverter Cores, Mudar Cores (correção de cores para daltonismo via SVG), Saturação, Filtro de Luz Azul |
| Mídia e Animação | Ocultar Imagens, Pausar Animações, Silenciar Mídia, Dicas de Ferramentas |
| Foco e Navegação | Guia de Leitura, Máscara de Leitura, Lupa, Cursor (3 níveis), Modo Foco (4 níveis), Ampliar Conteúdo (4 níveis) |
| Recursos Avançados | Leitor de Tela (texto-para-fala), Teclado Virtual, Comandos por Voz, Navegação por Face |

### Os 9 perfis

Baixa Visão, Daltonismo, Dislexia, TDAH/Foco, Idoso/Sênior, Epilepsia, Deficiência Motora, Cognitivo e Modo Noturno — cada um aplica um conjunto de opções otimizado com um clique (e reseta o restante).

### Persistência

- **Usuários logados**: preferência do usuário (`local_a11y_settings`), sincronizada em todas as páginas e dispositivos.
- **Visitantes**: `localStorage` do navegador. No login, passa para a conta só se foi escolhido na mesma aba nos 10 minutos anteriores e a conta ainda não tem preferência; em qualquer caso é apagado do navegador.
- Aplicação **sem FOUC**: um script inline no topo do `<body>` aplica as classes de acessibilidade antes da primeira pintura da página.

## Configuração (administrador)

**Administração do site → Plugins → Plugins locais → Acessibilidade (A11y)**, organizada em 5 seções — todas com descrição em cada campo, explicando o que ele faz:

- **Geral** — ativar/desativar o plugin globalmente; mostrar (ou não) para visitantes; padrões de URL a excluir; quais das 30 opções ficam disponíveis para os usuários.
- **Botão Flutuante (FAB)** — posição na tela, ícone e forma (círculo/quadrado).
- **Painel** — formato em telas de desktop (popover/gaveta/modal — em celulares e tablets pequenos o painel sempre abre no estilo gaveta, veja acima); densidade (compacta/regular/confortável); mostrar ou não a seção de perfis; texto do rodapé do painel.
- **Cores** — 5 cores independentes: acento do botão/painel, e as cores de "Destacar Títulos", "Destacar Links", "Destacar Botões" e "Guia de Leitura" (cada uma configurável separadamente, para não depender de uma única cor cumprindo vários papéis).
- **Estatísticas** — liga/desliga a coleta de contadores de uso agregados e anônimos (desligada por padrão); ver [Estatísticas de uso](#estatísticas-de-uso-opcional-desligada-por-padrão) abaixo.

## Privacidade

O plugin implementa a Privacy API do Moodle (`classes/privacy/provider.php`): a única informação pessoal *armazenada por este plugin* é a preferência `local_a11y_settings` do próprio usuário (suas opções de acessibilidade escolhidas). Nada é compartilhado com terceiros *pelo código deste plugin*. Visitantes usam apenas `localStorage` do navegador, fora do alcance do Moodle. O navegador guarda também o aceite dos avisos de câmera e microfone (por usuário) e, só na aba, a calibração facial. O nome do perfil não é gravado, mas pode ser deduzido da combinação de opções salva (por exemplo, o perfil Dislexia), por isso a preferência deve ser tratada como dado potencialmente sensível. Ver também "Comandos por Voz e reconhecimento de fala" logo abaixo — a única exceção conhecida, e é comportamento do navegador do usuário, não deste plugin.

### Comandos por Voz e reconhecimento de fala

A opção "Comandos por Voz" usa a API nativa `SpeechRecognition`/`webkitSpeechRecognition` do navegador — este plugin nunca implementa reconhecimento de fala próprio nem envia áudio a lugar nenhum por conta própria. Em navegadores baseados em Chromium (Chrome, Edge, etc.), essa API do próprio navegador envia o áudio captado pelo microfone a um serviço de reconhecimento de fala remoto operado pelo fabricante do navegador (documentado pela [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)) para transcrevê-lo em texto — esse envio é feito pelo navegador, fora do alcance de qualquer código deste plugin ou deste site. Por isso:

- A primeira vez que a opção é ativada em cada navegador, um aviso é mostrado (`vc_privacynotice`) informando isso, antes de qualquer captura de áudio começar; se recusado, a opção não é ativada.
- `classes/privacy/provider.php` declara essa exceção via `add_external_location_link()`, a forma correta da Privacy API do Moodle para "uma funcionalidade opcional faz o navegador conversar com um terceiro", ainda que o próprio plugin não seja parte dessa troca.
- Em navegadores sem esse comportamento (ex.: Firefox, dependendo da configuração), a opção simplesmente não fica disponível (`vc_notsupported`) — não há um modo alternativo de processamento local implementado por este plugin.

### Leitor de Tela e vozes remotas

O Leitor de Tela usa a síntese de voz do navegador e prefere uma voz instalada no aparelho. Se não houver nenhuma para o idioma da página, o navegador pode enviar o texto clicado ao serviço de voz do fabricante. A ajuda da opção e a Privacy API informam isso.

### Estatísticas de uso (opcional, desligada por padrão)

O plugin pode manter, opcionalmente, uma única tabela própria (`local_a11y_stats`) com contadores agregados de uso — quantas vezes cada opção de acessibilidade foi ativada, no site inteiro. Ficam guardados, por opção: o total acumulado e a data da última atualização; o total de cada dia; e o total separado entre contas autenticadas e a conta Visitante. Em sites de pouco uso, contagens pequenas podem permitir inferências quando cruzadas com os logs do servidor. **Nenhum identificador de usuário, sessão, curso ou IP é armazenado**, e não há registro de data/hora por evento individual — não é possível reconstruir o comportamento de nenhuma pessoa específica a partir desses dados. Desativada por padrão; ative em **Administração do site → Plugins → Plugins locais → Acessibilidade (A11y) → Estatísticas**, seção "Coletar estatísticas de uso". O relatório fica em **Administração do site → Plugins → Plugins locais → Acessibilidade (A11y) → Estatísticas de uso**, protegido pela capability `local/a11y:viewstats` (concedida por padrão só ao arquétipo `manager`). Ver DECISIONS.md D47 para a justificativa completa da abordagem agregada.

## Desempenho: cache e compressão do MediaPipe

A "Navegação por Face" baixa um arquivo WebAssembly de cerca de 9,5 MB de `local/a11y/mediapipe/`. Quem entrega arquivos estáticos é o servidor web, e não o plugin; sem configuração, o arquivo pode ir sem compressão (cerca de 2,9 MB com gzip) e sem cache.

Nginx (dentro do bloco `server`; ajuste o caminho se o Moodle estiver num subdiretório):

```nginx
location ^~ /local/a11y/mediapipe/ {
    gzip on;
    gzip_types application/wasm application/javascript;
    gzip_comp_level 6;
    add_header Cache-Control "public, max-age=604800";
}
```

O `^~` impede que um bloco por extensão (`location ~* \.js$`), comum em configurações do Moodle, assuma os arquivos `.js` desta pasta.

Apache (`mod_deflate` e `mod_headers`):

```apache
<Location "/local/a11y/mediapipe/">
    AddOutputFilterByType DEFLATE application/wasm application/javascript
    Header set Cache-Control "public, max-age=604800"
</Location>
```

## Desenvolvimento

A folha de estilo é `a11y.css`, servida por `css.php` só nas páginas em que o plugin está ativo. Os módulos de cada recurso terminam em `-lazy.js` e só são baixados quando o recurso é ligado.

Ver [`docs/`](docs/README.md) para instruções de como gerar localmente a documentação de API completa (phpDocumentor para PHP, JSDoc para os módulos AMD e um style guide KSS para `a11y.css` — nenhuma delas fica versionada no repositório, são geradas sob demanda) e `CHANGELOG.md` para o histórico de versões.

```bash
# Recompilar AMD após editar amd/src/*.js
npx grunt amd --root=local/a11y

# Testes PHPUnit
vendor/bin/phpunit --configuration local/a11y/phpunit.xml
```

## Licença

GNU GPL v3 ou posterior — ver `LICENSE` (texto integral) nesta pasta. Bibliotecas/
assets de terceiros empacotados junto (fontes, ícones) estão listados em
`thirdpartylibs.xml`, conforme exigido pelo Moodle Plugins Directory; ver também a
seção abaixo.

### Atribuição de terceiros

`pix/accessibility-un.svg` (uma das opções de ícone do botão flutuante — "Logo de
acessibilidade da ONU") é uma cópia local de
["Accessibility logo (UN)"](https://commons.wikimedia.org/wiki/File:Accessibility_logo.svg),
Wikimedia Commons — design original de **United Nations, Graphic Design Unit**,
vetorização de **Pablo Busatto** — licenciado sob
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (Creative Commons
Attribution-ShareAlike 4.0 International). A geometria (paths/circles) é idêntica ao
arquivo original; o único ajuste foi substituir o bloco `<style>`/classes CSS do
arquivo original por atributos de apresentação equivalentes aplicados diretamente
nos elementos, para que o SVG possa ser inserido com segurança inline na página do
Moodle (sem depender de nomes de classe CSS globais que poderiam colidir com outros
elementos da página). Ver `classes/icons.php::un_accessibility_svg()`.

`fonts/atkinson-hyperlegible-*.woff2` (Atkinson Hyperlegible, Braille Institute of
America), `fonts/lexend-variable.woff2` (Lexend, The Lexend Project Authors) e
`fonts/opendyslexic-*.woff2` (OpenDyslexic, Abbie Gonzalez) são licenciadas sob a
SIL Open Font License 1.1 — texto completo em `fonts/OFL-atkinson-hyperlegible.txt`,
`fonts/OFL-lexend.txt` e `fonts/OFL-opendyslexic.txt`, respectivamente. "Fonte para
Dislexia" deixou de aplicar só a Lexend e agora deixa escolher entre as duas (D75).

`pix/accessibility-default.svg` (ícone padrão do botão flutuante desde D60) é do
conjunto de ícones [Ionicons](https://github.com/ionic-team/ionicons) (Ionic),
baixado via [svgrepo.com](https://www.svgrepo.com/svg/327598/accessibility) —
licenciado sob **MIT** (Copyright (c) 2015-present Ionic, http://ionic.io/; texto
completo em `thirdpartylibs.xml` e no
[repositório oficial](https://github.com/ionic-team/ionicons/blob/main/LICENSE)).
O único ajuste feito na geometria original foi trocar `fill="#000000"` por
`fill="currentColor"`, para o ícone tematizar como todos os outros do plugin. Ver
`classes/icons.php::default_accessibility_svg()` e `DECISIONS.md` D61.
