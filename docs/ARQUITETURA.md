# Arquitetura

## Atos

`app.js` guarda o ato atual (`gift`, `sand`, `jump` ou `sky`), mostra a seção correspondente e chama a função de passo dele a cada quadro.

## Areia

O traço é desenhado em um canvas 2D que serve de mapa de profundidade. O shader calcula a inclinação desse mapa e ilumina os sulcos. Quando a onda passa, `washSand()` clareia o mapa acima da linha da água até ele sumir.

## Ondas

O progresso da onda vai de 0 (horizonte) a 1 (pés). Ao chegar em 1, `clears()` verifica se a altura do pulo basta. Cada erro aumenta a tolerância da próxima tentativa, então ninguém fica preso.

## Fogos e reflexo

`Fireworks` simula até 9.000 pontos na CPU. `World` desenha esses pontos em uma textura que apaga aos poucos, o que cria os rastros. O shader do mar lê a mesma textura duas vezes: uma no céu e outra espelhada e ondulada na água.

Para escrever no céu, `textPoints()` desenha a palavra em um canvas oculto e transforma a tinta em pontos de destino. Em telas estreitas, a frase quebra em duas linhas.

## Virada

`years()` usa o relógio do aparelho. De 1º a 15 de janeiro, a página trata o ano atual como o novo e não mostra contagem.

## Link

A palavra vai depois de `#ceu=`, parte do endereço que o navegador não envia ao servidor. `cleanWord()` limita a 12 caracteres e remove símbolos fora de letras, números e pontuação simples.

## Acessibilidade

Tudo funciona por teclado: a areia aceita texto digitado e o pulo usa espaço ou o botão. Cada pedido é anunciado para leitores de tela. Com movimento reduzido, o mar fica mais lento, os fogos saem com menos frequência e os clarões quase desaparecem.
