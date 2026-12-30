# Sete Ondas

Um ritual de Ano-Novo no navegador. Você escreve na areia o que fica no ano velho, o mar apaga, você pula sete ondas e cada pedido vira fogos no céu.

**[Abrir o Sete Ondas](https://laraemi.github.io/sete-ondas/)**

![Uma pessoa de branco no mar, à noite, vendo "2027" escrito com fogos](docs/sete-ondas.jpg)

## O ritual

1. **Areia:** escreva com o dedo, com o mouse ou pelo teclado. Chame a onda e ela leva tudo.
2. **Sete ondas:** pule quando a espuma chegar aos pés. Paz, saúde, amor, dinheiro, coragem, calma e alegria sobem em cores diferentes, enquanto anoitece.
3. **Céu:** toque para soltar fogos, escreva uma palavra no céu e mande por link para alguém.

O relógio mostra quanto falta para a virada. Se a página estiver aberta à meia-noite, ela faz a contagem de dez a um e começa a queima de fogos sozinha.

O que você escreve na areia não é salvo nem enviado. A palavra do céu só sai do aparelho se você compartilhar o link.

## Como rodar

Você precisa do [Node.js](https://nodejs.org) 20 ou mais novo e de internet, porque Bootstrap, ícones e fontes vêm de CDNs. Não há nada para instalar.

```sh
npm start
```

Abra <http://localhost:4175>. Para rodar os testes, use `npm test`.

## Tecnologias

- **Bootstrap 5.3**: formulários, botões, janela de ajuda e avisos, com tema próprio.
- **WebGL 2**: areia, mar, céu e fogos, sem biblioteca gráfica.
- **Web Audio API**: mar, pulos e fogos sintetizados.
- **JavaScript puro** em módulos ES, sem etapa de build.

## Estrutura

```
index.html        página e componentes Bootstrap
css/ondas.css     tema e layout
js/app.js         os três atos, controles e relógio
js/world.js       shaders de areia, mar e céu
js/fireworks.js   simulação dos fogos e letras no céu
js/figure.js      a pessoa de branco
js/ritual.js      regras: anos, contagem, pedidos, link
js/sound.js       sons
test/             testes automáticos
```

Veja os detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Licença

[MIT](LICENSE)
