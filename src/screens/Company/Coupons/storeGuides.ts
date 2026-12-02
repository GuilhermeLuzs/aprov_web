export type StoreGuideId = 'nuvemshop' | 'shopify' | 'woocommerce';

export type StoreGuideField = { label: string; value: string };

export type StoreGuideLink = { label: string; url: string };

export type StoreGuide = {
  id: StoreGuideId;
  name: string;
  inStore: string;
  kind: string;
  credential: string[];
  extraStep?: { title: string; fields: StoreGuideField[]; body: string };
  fields: StoreGuideField[];
  body: string;
  checkErrors?: { title: string; code: string };
  notes: string[];
  links: StoreGuideLink[];
};

const COUPON = '$json.request.coupon';
const IS_PERCENT = `${COUPON}.discountType === 'percent'`;
const VALUE = `Number(${COUPON}.discountValue).toFixed(2)`;

const GENERATED = "$('Gerar código').first().json";
const SHOPIFY_COUPON = `${GENERATED}.request.coupon`;

const SHOPIFY_MUTATION =
  'mutation($d: DiscountCodeBasicInput!) { discountCodeBasicCreate(basicCodeDiscount: $d) { codeDiscountNode { id } userErrors { field message } } }';

export const STORE_GUIDES: StoreGuide[] = [
  {
    id: 'nuvemshop',
    name: 'Nuvemshop',
    inStore: 'na Nuvemshop',
    kind: 'Loja pronta, a mais usada por pequenos negócios no Brasil',
    credential: [
      'Cadastre-se como Parceiro Tecnológico da Nuvemshop e crie um app no Portal de Parceiros.',
      'Em Dados básicos do app, marque a permissão de escrita de cupons (write_coupons) e informe a URL de redirecionamento.',
      'Instale o app na sua loja abrindo https://www.nuvemshop.com.br/apps/ID_DO_APP/authorize e aceite.',
      'Troque o code que volta na URL (vale 5 minutos) pelo token em POST https://www.nuvemshop.com.br/apps/authorize/token com client_id, client_secret, grant_type authorization_code e code.',
      'Guarde o access_token (não vence) e o user_id, que é o ID da loja.',
    ],
    fields: [
      { label: 'Método', value: 'POST' },
      { label: 'URL', value: 'https://api.nuvemshop.com.br/2025-03/ID_DA_LOJA/coupons' },
      { label: 'Cabeçalho Authorization', value: 'Bearer SEU_ACCESS_TOKEN' },
      { label: 'Cabeçalho User-Agent', value: 'já vem no modelo; a Nuvemshop recusa o pedido sem ele' },
    ],
    body: `{{ JSON.stringify({ code: $json.code, type: ${IS_PERCENT} ? 'percentage' : 'absolute', value: ${VALUE}, end_date: ${COUPON}.validUntil, max_uses: 1 }) }}`,
    notes: [
      'É o formato que o modelo já traz: só falta trocar ID_DA_LOJA e SEU_ACCESS_TOKEN.',
      'O código só pode ter letras e números, e o modelo já gera assim.',
    ],
    links: [
      { label: 'Cupons na API', url: 'https://tiendanube.github.io/api-documentation/resources/coupon' },
      { label: 'Autenticação do app', url: 'https://nuvemshop.dev/en-US/api/authentication' },
      { label: 'Programa de parceiros', url: 'https://www.nuvemshop.com.br/parceiros' },
    ],
  },
  {
    id: 'shopify',
    name: 'Shopify',
    inStore: 'na Shopify',
    kind: 'Loja pronta, a maior do mundo',
    credential: [
      'No admin da loja, abra Configurações, Apps, Desenvolver apps e escolha criar o app no Dev Dashboard.',
      'No Dev Dashboard, crie o app, gere uma versão com a permissão write_discounts em Access e publique (Release).',
      'Volte em Configurações, Apps, Desenvolver apps, abra o app e instale na loja (Installs, Install app).',
      'Na aba Settings do app, no Dev Dashboard, copie o Client ID e o Client secret.',
    ],
    extraStep: {
      title: 'Antes de criar o cupom: um nó HTTP Request "Pegar token da Shopify"',
      fields: [
        { label: 'Método', value: 'POST' },
        { label: 'URL', value: 'https://SUA-LOJA.myshopify.com/admin/oauth/access_token' },
        { label: 'Corpo', value: 'Form URL Encoded: grant_type = client_credentials, client_id, client_secret' },
      ],
      body: 'O token que volta vale 24 horas, então ele é pedido de novo a cada resgate. Ligue este nó entre "Gerar código" e "Criar cupom na loja".',
    },
    fields: [
      { label: 'Método', value: 'POST' },
      { label: 'URL', value: 'https://SUA-LOJA.myshopify.com/admin/api/2026-10/graphql.json' },
      { label: 'Cabeçalho X-Shopify-Access-Token', value: "{{ $('Pegar token da Shopify').first().json.access_token }}" },
    ],
    body: `{{ JSON.stringify({ query: '${SHOPIFY_MUTATION}', variables: { d: { title: ${SHOPIFY_COUPON}.title, code: ${GENERATED}.code, startsAt: $now.toISO(), endsAt: ${SHOPIFY_COUPON}.validUntil + 'T23:59:59Z', context: { all: 'ALL' }, customerGets: { value: ${SHOPIFY_COUPON}.discountType === 'percent' ? { percentage: ${SHOPIFY_COUPON}.discountValue / 100 } : { discountAmount: { amount: Number(${SHOPIFY_COUPON}.discountValue).toFixed(2), appliesOnEachItem: false } }, items: { all: true } }, usageLimit: 1, appliesOncePerCustomer: true } } }) }}`,
    checkErrors: {
      title: 'Depois de criar o cupom: um nó Code "Conferir resposta da Shopify"',
      code: "const erros = $json.data?.discountCodeBasicCreate?.userErrors ?? [];\nif ($json.errors || erros.length > 0) throw new Error(erros[0]?.message ?? 'A Shopify recusou o cupom');\nreturn $input.all();",
    },
    notes: [
      'A Shopify responde 200 mesmo quando recusa o cupom e põe o motivo em userErrors. O nó de conferência faz o fluxo falhar nesse caso, e a APROV devolve as moedas ao cliente.',
      'A porcentagem vai de 0 a 1 (10% vira 0.1), e o modelo já converte.',
      'Apps criados direto no admin antes de 2026 ainda têm um token fixo; se for o seu caso, use esse token e dispense o nó "Pegar token da Shopify".',
    ],
    links: [
      { label: 'discountCodeBasicCreate', url: 'https://shopify.dev/docs/api/admin-graphql/latest/mutations/discountCodeBasicCreate' },
      { label: 'Token por client credentials', url: 'https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant' },
      { label: 'Instalar o app na loja', url: 'https://help.shopify.com/en/manual/apps/install-setup-apps' },
    ],
  },
  {
    id: 'woocommerce',
    name: 'WooCommerce',
    inStore: 'no WooCommerce',
    kind: 'Loja no seu próprio site WordPress',
    credential: [
      'No WordPress, em Configurações, Links permanentes, escolha qualquer opção que não seja Simples. Sem isso a API não responde.',
      'Em WooCommerce, Configurações, Avançado, REST API, clique em Adicionar chave.',
      'Dê uma descrição, escolha o usuário e a permissão Leitura/Escrita, e clique em Gerar chave de API.',
      'Copie a Consumer key e a Consumer secret na hora: a secret aparece uma vez só.',
    ],
    fields: [
      { label: 'Método', value: 'POST' },
      { label: 'URL', value: 'https://SEU-SITE.com.br/wp-json/wc/v3/coupons' },
      { label: 'Autenticação', value: 'Basic Auth: Consumer key no usuário e Consumer secret na senha (tire o cabeçalho Authorization do modelo)' },
    ],
    body: `{{ JSON.stringify({ code: $json.code, discount_type: ${IS_PERCENT} ? 'percent' : 'fixed_cart', amount: ${VALUE}, date_expires: ${COUPON}.validUntil + 'T23:59:59', usage_limit: 1, usage_limit_per_user: 1, individual_use: true, description: ${COUPON}.title }) }}`,
    notes: [
      'O site precisa de HTTPS. Sem HTTPS, a API exige outro tipo de autenticação.',
      'A chave segue as permissões do usuário escolhido; se esse usuário for apagado, a chave para de funcionar.',
    ],
    links: [
      { label: 'Cupons na REST API', url: 'https://woocommerce.github.io/woocommerce-rest-api-docs/#coupons' },
      { label: 'Gerar as chaves', url: 'https://woocommerce.com/document/woocommerce-rest-api/' },
    ],
  },
];
