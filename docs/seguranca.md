# Segurança

## O que foi corrigido

| Problema | Correção |
| --- | --- |
| O material pago abriria para qualquer pessoa com o link | Página, scripts e imagens só são entregues com sessão válida (`middleware.js`) |
| Nenhuma política contra injeção de scripts | CSP estrita: só arquivos do próprio site, sem código embutido no HTML, sem `innerHTML` |
| O material não envia dados, mas nada impedia um envio | `connect-src 'none'`: o navegador bloqueia envios por script |
| Fontes do Google recebiam o IP de cada visitante | Fontes hospedadas no próprio site |
| A página podia ser aberta dentro de outro site | `frame-ancestors 'none'` e `X-Frame-Options` |
| Restos da ferramenta de criação, que exportavam os textos digitados para ela | Removidos |
| "Excluir tudo" confirmava mesmo se a exclusão falhasse, e a imagem final continuava na página | Só confirma depois de apagar, e a imagem também sai |

## Como funciona o acesso

1. Depois do pagamento, o Stripe leva a pessoa para `/api/confirmar` com o número da compra.
2. O servidor consulta o Stripe e só libera se a compra foi feita por este link de pagamento, está paga e não foi devolvida nem contestada.
3. A pessoa recebe um cookie assinado, válido por 90 dias, que os scripts da página não conseguem ler, e vai para `/materiais`.
4. Lá ela vê um código pessoal, criado a partir da compra, para entrar em outro aparelho.

Sem sessão, a página Materiais, o link do grupo e o produto não são entregues.

## Aulas

O login das aulas é separado: quem comprou o produto não entra nas aulas, e quem entra nas aulas não abre o produto. E-mails e senha ficam só nas variáveis da Vercel. O cookie, válido por 30 dias, leva a validade e uma assinatura, sem e-mail nem senha. Tirar um e-mail da lista ou trocar a senha derruba a sessão.

## Limites conhecidos

- O login das aulas também não limita tentativas, e uma senha é mais fácil de adivinhar que um código. Crie no Firewall da Vercel um limite para `/api/aulas-entrar`.
- As respostas do caderno ficam só no navegador da pessoa, sem criptografia. Quem usar o mesmo navegador vê as mesmas respostas, mesmo com outro e-mail.

- O código pessoal, o link de retorno do Stripe e o link do grupo podem ser repassados. Dá para bloquear um código; no WhatsApp, redefina o link ou ative a aprovação de participantes.
- Reembolso feito depois da entrada não corta o acesso sozinho: use `CODIGOS_BLOQUEADOS`.
- Quem tem acesso consegue salvar uma cópia da página.
- Não há limite de tentativas no código. O tamanho dos códigos torna a adivinhação inviável; uma regra de limite no Firewall da Vercel para `/api/entrar` evita excesso de chamadas.
- Os textos e fotos ficam sem criptografia no aparelho da pessoa. Em aparelho compartilhado, ela deve usar "Excluir tudo".
