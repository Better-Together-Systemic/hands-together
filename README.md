# Hands Together

Dois serviços independentes, cada um com seu projeto na Vercel:

| Serviço | O que é | Acesso |
| --- | --- | --- |
| `apps/convite` | Página de vendas | Público |
| `apps/material` | Produto vendido (mapa 2027) | Só para quem pagou |

```
apps/
  convite/
    src/            o que vai ao ar: index.html, estilos/, scripts/, assets/
    vercel.json     configuração e cabeçalhos de segurança
  material/
    src/            index.html (produto), entrar.html (pede o código), estilos/, scripts/, assets/
    api/confirmar.js  recebe a pessoa do Stripe e confere o pagamento
    api/materiais.js  página Materiais: botão do produto, botão do WhatsApp e código pessoal
    api/entrar.js     entrada com código
    lib/              regras de acesso, consulta ao Stripe e modelo de página
    middleware.js   barra quem não tem sessão, antes de entregar qualquer arquivo
    testes/
    vercel.json
docs/seguranca.md   o que está protegido e os limites
scripts/            servidor local e gerador de códigos
```

Os serviços não compartilham código, para que um possa ser publicado sem afetar o outro. Por isso `moeda.js`, `fogos.js`, `util.js`, `fontes.css` e as fontes existem nos dois: ao mudar um, copie para o outro.

## Rodar no computador

Precisa do Node 22 ou mais novo.

```bash
npm install --prefix apps/material
npm run codigo                 # copie as duas linhas para apps/material/.env.local
npm run dev:convite            # http://localhost:3000
npm run dev:material           # http://localhost:3001 (use o Chrome)
npm test
```

## Publicar na Vercel

1. Suba para um repositório **privado** no GitHub: ele contém o produto e o link do grupo.
2. Na Vercel, importe o repositório **duas vezes**, um projeto para cada serviço:

| Projeto | Root Directory | Variáveis de ambiente |
| --- | --- | --- |
| convite | `apps/convite` | nenhuma |
| material | `apps/material` | `SEGREDO_SESSAO` e `STRIPE_CHAVE` |

O resto já está em cada `vercel.json`. Sem as variáveis, ninguém entra no material. Depois de mudar uma variável, faça um novo deploy.

## Ligar o Stripe

1. **Chave:** no Stripe, crie uma chave restrita com permissão só de **leitura** em Checkout Sessions, Payment Links, Payment Intents e Charges. Cadastre na Vercel como `STRIPE_CHAVE`. Nunca a coloque em arquivos do projeto.
2. **Link de resposta:** edite o link de pagamento, abra **After the payment** ("Após o pagamento"), escolha redirecionar para o seu site e cole, trocando só o domínio:

```
https://DOMINIO-DO-MATERIAL/api/confirmar?session_id={CHECKOUT_SESSION_ID}
```

Mantenha `{CHECKOUT_SESSION_ID}` exatamente assim: o Stripe troca pelo número da compra.

Se faltar permissão na chave, quem pagou verá "A confirmação está fora do ar" e o motivo aparece nos logs da Vercel.

## Tarefas comuns

- **Trocar o link de pagamento:** mude em `apps/convite/src/index.html` (`id="pagar"`) e em `apps/material/lib/stripe.js` (`LINK_PADRAO`). Os dois precisam ser iguais.
- **Trocar o link do grupo:** `GRUPO` em `apps/material/api/materiais.js`.
- **Dar acesso a um convidado:** gere um código com `npm run codigo` e acrescente em `CODIGOS_ACESSO`. Vale também para cupom de 100%, que não conta como pagamento.
- **Cancelar um acesso (reembolso, por exemplo):** coloque o código da pessoa ou o número da compra (`cs_...`) em `CODIGOS_BLOQUEADOS`.
- **Não troque o `SEGREDO_SESSAO`:** isso desconecta todo mundo e invalida os códigos pessoais já entregues.
