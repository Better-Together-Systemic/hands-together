# Hands Together

Página de vendas e produto digital, em um único projeto da Vercel.

| Endereço | O que é | Acesso |
| --- | --- | --- |
| `/` | Convite (página de vendas) | Público |
| `/entrar` | Entrada com código | Público |
| `/materiais` | Botão do produto, botão do WhatsApp e código pessoal | Só para quem pagou |
| `/produto` | O produto (mapa 2027) | Só para quem pagou |
| `/aulas-entrar` | Login das aulas | Público |
| `/aulas` | Aula 1 (livro que folheia e caderno) e Aula 2 (livro que folheia) | Só e-mails de `AULAS_EMAILS` |

```
src/                  o que vai ao ar
  index.html          convite
  entrar.html         entrada com código
  produto.html        produto
  estilos/            um arquivo por página, mais fontes.css
  scripts/comum/      moeda e fogos, usados no convite e no produto
  scripts/convite/
  scripts/materiais/  botão de copiar o código
  scripts/aulas/      livro (livro.js, page-flip.js, som.js), textos das páginas e caderno
  scripts/produto/    só entregue a quem pagou (documento.js desenha a imagem e o PDF)
  assets/fontes, assets/imagens   públicas
  assets/aulas/       páginas das aulas, só com login
api/                  serviços, cada um publicado como função independente
  confirmar.js        recebe a pessoa do Stripe e confere o pagamento
  entrar.js           confere o código
  aulas-entrar.js     confere e-mail e senha das aulas
  aulas-sair.js       encerra a sessão das aulas
  materiais.js        página Materiais
lib/                  regras de acesso, consulta ao Stripe e modelo de página
middleware.js         barra quem não pagou, antes de entregar qualquer arquivo
testes/
docs/seguranca.md     o que está protegido e os limites
scripts/              servidor local e gerador de códigos
```

`src/assets/fontes` e `src/assets/imagens` são públicas. Não coloque ali nada que faça parte do produto ou das aulas. Todo arquivo das aulas precisa ter `aulas` no endereço: é assim que o `middleware.js` o protege.

## Rodar no computador

Precisa do Node 22 ou mais novo.

```bash
npm install
npm run codigo        # copie as duas linhas para um arquivo .env.local
npm run dev           # http://localhost:3000 (use o Chrome)
npm test
```

## Publicar na Vercel

1. O repositório do GitHub deve ser **privado**: ele contém o produto e o link do grupo.
2. No projeto da Vercel, deixe **Root Directory vazio**. O resto já está em `vercel.json`.
3. Em **Environment Variables**, cadastre `SEGREDO_SESSAO` e `STRIPE_CHAVE`. Sem elas, só o convite funciona.
4. Para as aulas, cadastre `AULAS_EMAILS` (separados por vírgula) e `AULAS_SENHA` (a mesma para todos). Nunca escreva esses valores em arquivos do projeto.
5. Depois de mudar uma variável, faça um novo deploy.

## Receber uma versão nova de uma página

Não substitua o HTML por um arquivo com `<style>` e `<script>` embutidos: a política de segurança bloqueia os dois e a página abre sem layout. Leve as mudanças para `src/estilos/` e `src/scripts/`.

## Ligar o Stripe

1. **Chave:** no Stripe, crie uma chave restrita com permissão só de **leitura** em Checkout Sessions, Payment Links, Payment Intents e Charges. Cadastre na Vercel como `STRIPE_CHAVE`. Nunca a coloque em arquivos do projeto.
2. **Link de resposta:** edite o link de pagamento, abra **After the payment** ("Após o pagamento"), escolha redirecionar para o seu site e cole, trocando só o domínio:

```
https://SEU-DOMINIO/api/confirmar?session_id={CHECKOUT_SESSION_ID}
```

Mantenha `{CHECKOUT_SESSION_ID}` exatamente assim: o Stripe troca pelo número da compra.

Se faltar permissão na chave, quem pagou verá "A confirmação está fora do ar" e o motivo aparece nos logs da Vercel.

## Tarefas comuns

- **Trocar o link de pagamento:** mude em `src/index.html` (`id="pagar"`) e em `lib/stripe.js` (`LINK_PADRAO`). Os dois precisam ser iguais.
- **Dar ou tirar acesso às aulas, ou trocar a senha:** mude `AULAS_EMAILS` ou `AULAS_SENHA` na Vercel e faça um novo deploy. Trocar a senha desconecta todos.
- **Trocar o link do grupo:** `GRUPO` em `api/materiais.js`.
- **Dar acesso a um convidado:** gere um código com `npm run codigo` e acrescente em `CODIGOS_ACESSO`. Vale também para cupom de 100%, que não conta como pagamento.
- **Cancelar um acesso (reembolso, por exemplo):** coloque o código da pessoa ou o número da compra (`cs_...`) em `CODIGOS_BLOQUEADOS`.
- **Não troque o `SEGREDO_SESSAO`:** isso desconecta todo mundo e invalida os códigos pessoais já entregues.
