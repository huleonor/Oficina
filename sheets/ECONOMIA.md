# Economia do programa de pontos

As regras vivem na sheet (aba **Gestão Regras**) e mudam-se na página de gestão: **Prémios, Mudar regras**.
A página pública **não** mostra estes custos: são só para a oficina.

## Duas faces do mesmo ponto

| Para o cliente | Para a oficina |
| --- | --- |
| Gasta **1 €** → ganha **1 ponto** (`pontos_por_euro`) | Cada ponto trocado custa **0,03 €** |
| Recebe de volta **3%** do que gasta, em prémios (`retorno_percent`) | 1 ponto = 3% ÷ 1 ponto por euro |

Exemplo: o cliente gasta **500 €** → **500 pontos**, que valem cerca de **15 €** em prémios (3%).

Os pontos ganham-se sozinhos: ao **Entregar** um carro, a página pergunta quanto pagou e dá os pontos.
As trocas tiram os pontos e uma unidade do stock do prémio.

## Indicações (trazer clientes)

| Regra | Valor |
| --- | --- |
| Pontos por indicação (`pontos_por_indicacao`) | **300** |
| Custo à oficina a 3% | **9 €** (300 × 0,03) |

Só contar a indicação quando o novo cliente **já fez o primeiro serviço** (ficha do cliente, Dar pontos, Trouxe um amigo).

## Calibrar um prémio

```
pontos_do_premio ≈ custo_real_para_a_oficina ÷ 0,03
```

A página faz a conta: ao escrever o custo de um prémio, sugere os pontos, e o botão **Ajustar aos 3%** acerta todos.

## Catálogo inicial (a 3%)

A coluna "Valor ao cliente" é o que os pontos valem a 3%. O custo real à oficina é menor, porque nos serviços
só se paga a mão de obra e os produtos a preço de compra (estimativa com mão de obra a cerca de 20 €/h).

| Prémio | Pontos | Valor ao cliente (3%) | Custo real estimado |
| --- | --- | --- | --- |
| Aromatizante | 100 | 3 € | 1 a 1,50 € |
| Protetor de para-brisas | 300 | 9 € | 4 a 5 € |
| Check-up rápido (cerca de 20 min) | 500 | 15 € | cerca de 7 € |
| Pré-inspeção (30 a 40 min) | 1000 | 30 € | cerca de 12 € |
| Limpeza interior e exterior (1h a 1h30) | 1200 | 36 € | 18 a 20 € |

A limpeza completa vale mais pontos do que a pré-inspeção porque leva mais tempo de trabalho.
Custo total esperado: cerca de 1,2 a 1,6% da faturação dos clientes que trocam pontos (menos na prática,
porque nem todos trocam).

Nos prémios que se compram (aromatizante, protetor de para-brisas) preencha o **stock** e o **link de compra**.
**Evitar no catálogo:** peças por modelo (escovas, filtros, etc.).
