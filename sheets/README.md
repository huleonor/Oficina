# Google Sheet da INOVACAR

Uma sheet, um script: [`Codigo.gs`](Codigo.gs) serve o site público (`/pontos/`, consulta do saldo com o código de cliente)
e a página de gestão (`/gestao/`, carros, tempos, clientes, pontos e prémios).

- Gestão e instalação: [GESTAO.md](GESTAO.md)
- Economia dos pontos (3%): [ECONOMIA.md](ECONOMIA.md)

Sheet: https://docs.google.com/spreadsheets/d/1Y4kAFBR1wPxucrGMxHn6jyOFDQi50SGtrAhb7XHWlFs/edit

## Códigos de cliente

O site não aceita o telemóvel: cada cliente consulta os pontos com um **código só dele** (8 letras e algarismos,
ex.: `ABCD-2345`), que não se adivinha. O script dá um código a cada cliente da **Gestão Clientes** (coluna
`codigo`) quando a sheet abre, quando a gestão grava um cliente, ou no menu **INOVACAR > Gerar códigos dos clientes**.
A aba **Pontos** mostra o código e o **link** de cada cliente (`/pontos/?c=CÓDIGO`, abre o saldo sem escrever nada):
envie-o por WhatsApp ou SMS. **INOVACAR > Ver o código do cliente selecionado** mostra-o para uma linha.
Mais de 30 códigos errados num minuto fecham a consulta durante 1 minuto.

**Não partilhe a sheet com o link aberto**: tem nomes e telemóveis. O site e a gestão falam com o script, não com a folha.
As abas antigas escondidas (Clientes, Carros, Movimentos, Premios, Regras, Demo, Entrada, Inscricoes) são de um protótipo
e já não são usadas.
