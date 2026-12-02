<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/j5-logo-sem-assinatura.svg">
  <img src="assets/j5-logo-sem-assinatura-navy.svg" alt="JOTA5" height="72">
</picture>

### Comunicação inteligente sem perder clientes.

Site da **JOTA5 Telefonia & Suporte**, de Santos/SP. Telefonia em nuvem com **GoTo Connect** e WhatsApp com vários atendentes no **JOTA5 Chat**.

[**jota5.com.br**](https://jota5.com.br) · [Instagram](https://instagram.com/jota5telecom)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Sem framework](https://img.shields.io/badge/framework-nenhum-13254d?style=flat-square)
![Sem build](https://img.shields.io/badge/build-nenhum-13254d?style=flat-square)
![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![LGPD](https://img.shields.io/badge/LGPD-consentimento-1565ff?style=flat-square)

<img src="docs/capturas/home.jpg" alt="Topo da página inicial da JOTA5" width="100%">

</div>

---

## Sobre

A JOTA5 é parceira da GoTo e cuida da comunicação de empresas: o telefone, com o **GoTo Connect**, e o WhatsApp, com o **JOTA5 Chat**, sistema próprio da JOTA5. O site apresenta os dois produtos, mostra quanto um atendimento sem resposta custa e leva o visitante para uma conversa no WhatsApp.

É um site **estático**, feito à mão em HTML, CSS e JavaScript puros: não tem framework, etapa de build nem banco de dados. Cada página é um arquivo `.html` que o navegador abre direto.

## Páginas

| Página | Endereço | O que mostra |
|---|---|---|
| Início | [`/`](https://jota5.com.br/) | Os dois produtos, a Recepcionista de IA, a calculadora de prejuízo, o globo de ligações e os depoimentos |
| JOTA5 Chat | [`/jota5chat/`](https://jota5.com.br/jota5chat/) | O sistema de WhatsApp da JOTA5, com vídeo narrado e telas reais do produto |
| Saúde | [`/saude/`](https://jota5.com.br/saude/) | Clínicas, consultórios, laboratórios e hospitais |
| Escritórios | [`/escritorios/`](https://jota5.com.br/escritorios/) | Advocacia, contabilidade e consultoria |
| Imobiliárias | [`/imobiliarias/`](https://jota5.com.br/imobiliarias/) | Corretores atendendo pelo número da imobiliária |
| Lojas | [`/lojas/`](https://jota5.com.br/lojas/) | Varejo e e-commerce vendendo pelo WhatsApp e pelo Instagram |
| Escolas | [`/escolas/`](https://jota5.com.br/escolas/) | Secretaria, matrículas e avisos para as famílias |
| Privacidade | [`/politica-de-privacidade.html`](https://jota5.com.br/politica-de-privacidade.html) | Política de privacidade e cookies |

## Tecnologias

| Item | O que é usado |
|---|---|
| **Linguagem** | HTML, CSS e JavaScript puros, sem transpilação |
| **Framework** | Nenhum |
| **Banco de dados** | Nenhum: o formulário abre o WhatsApp da JOTA5 com a mensagem pronta |
| **Hospedagem** | Servidor com cPanel |
| **DNS, CDN e HTTPS** | Cloudflare |
| **Atendimento no site** | Widget do próprio JOTA5 Chat |
| **Medição** | Google Analytics 4 e Google Ads, só depois do aceite de cookies (Consent Mode v2) |
| **Fontes** | Codec Pro (títulos), servida pelo próprio site |

## Destaques

- **Fundo do topo interativo:** uma grade de pontos que se afasta do mouse e volta com efeito de mola.
- **Demonstração ao vivo no topo:** uma central simulada com ligação, URA, WhatsApp e venda. Os nomes e telefones são sorteados a cada visita.
- **Calculadora "Faça a conta":** mostra quantos clientes e quanto dinheiro podem estar se perdendo por mês e por ano, com textos próprios para cada segmento.
- **Globo de ligações:** feito em canvas, com mais de 60 países da lista de ligações internacionais do GoTo, todas as linhas saindo do Brasil. Dá para arrastar e girar.
- **Player de vídeo próprio:** a prévia toca sem som quando aparece na tela. Tem botão "Assistir com som", barra de progresso, volume que abre com o mouse sobre o botão de som, tela cheia e tela final com convite. O celular recebe o arquivo em 720p.
- **Quadro "Um dia no..."** nas páginas por segmento: compara o dia de hoje com o dia usando a JOTA5 e alterna sozinho enquanto está na tela.
- **Cursor e barra de rolagem próprios**, só no computador. A barra é arrastável e tem um marcador para cada seção.
- **Cookies conforme a LGPD:** opções de aceitar, recusar e personalizar, nada pré-marcado. Nenhuma ferramenta de medição carrega antes do aceite.
- **Acessível:** respeita "reduzir movimento", tem rótulos ARIA, navegação por teclado e controles escondidos fora do Tab (`inert`).
- **Leve:** imagens em WebP, vídeo baixado só perto da tela e nenhuma biblioteca de JavaScript: todo o código é próprio.

## Galeria

<table>
  <tr>
    <td width="50%"><img src="docs/capturas/jota5chat.jpg" alt="Página do JOTA5 Chat"><p align="center"><sub>JOTA5 Chat</sub></p></td>
    <td width="50%"><img src="docs/capturas/jota5chat-video.jpg" alt="Vídeo da página do JOTA5 Chat"><p align="center"><sub>Vídeo com player próprio</sub></p></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/home-calculadora.jpg" alt="Calculadora de prejuízo"><p align="center"><sub>Calculadora "Faça a conta"</sub></p></td>
    <td><img src="docs/capturas/home-globo.jpg" alt="Globo de ligações internacionais"><p align="center"><sub>Globo de ligações</sub></p></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/saude.jpg" alt="Página de saúde"><p align="center"><sub>Saúde</sub></p></td>
    <td><img src="docs/capturas/escritorios.jpg" alt="Página para escritórios"><p align="center"><sub>Escritórios, com o quadro "Um dia no..."</sub></p></td>
  </tr>
</table>

<p align="center">
  <img src="docs/capturas/mobile-home.jpg" alt="Página inicial no celular" width="30%">
  &nbsp;
  <img src="docs/capturas/mobile-jota5chat.jpg" alt="JOTA5 Chat no celular" width="30%">
  &nbsp;
  <img src="docs/capturas/mobile-imobiliarias.jpg" alt="Página de imobiliárias no celular" width="30%">
</p>

## Estrutura

```
.
├── index.html                  página inicial
├── styles.css                  estilos de todas as páginas
├── main.js                     menu, animações, calculadora, formulário, barra de rolagem
├── consent.js                  banner de cookies (LGPD) e eventos de medição
├── cursor.js                   cursor próprio (só no computador)
├── politica-de-privacidade.html
├── sitemap.xml · robots.txt · favicon.svg · og-home.png
├── jota5chat/                  página do JOTA5 Chat (jota5chat.css e jota5chat.js, prefixo c-)
├── saude/                      página de saúde (saude.css e saude.js)
├── escritorios/ imobiliarias/ lojas/ escolas/
│                               páginas por segmento (usam assets/segmento.css e .js, prefixo s-)
├── assets/
│   ├── fonts/                  Codec Pro (fora do repositório)
│   ├── jota5chat/              telas reais do JOTA5 Chat
│   ├── jota5chat-marca/        logos do JOTA5 Chat
│   ├── marcas/  depoimentos/   logos e fotos da seção de clientes (fora do repositório)
│   └── video/                  vídeo do JOTA5 Chat em 1080p e 720p, e a capa
└── docs/capturas/              imagens deste README
```

## Rodar no computador

Basta um servidor de arquivos estáticos. Com o Python instalado:

```bash
python -m http.server 5180
```

Depois, abra <http://localhost:5180>.

### O que não está no repositório

Três pastas não estão no repositório, porque não podem ser distribuídas:

| Pasta | Por quê |
|---|---|
| `assets/fonts/` | A fonte Codec Pro tem licença paga. Sem ela, os títulos aparecem na fonte padrão do sistema. |
| `assets/depoimentos/` | Fotos de clientes reais. |
| `assets/marcas/` | Logos das empresas atendidas. |

Sem elas o site funciona, só que sem a fonte dos títulos, as fotos e os logos.

## Direitos

© JOTA5 Telefonia & Suporte. Todos os direitos reservados.

O código fica aberto para consulta, mas o site, os textos, as imagens e a marca JOTA5 são de uso exclusivo da JOTA5. As marcas GoTo e GoTo Connect pertencem à GoTo, e a JOTA5 as usa como parceira.
