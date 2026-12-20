# Direção visual proposta

## Conceito

SaaS B2B confiável, operacional e calmo: superfícies claras, navegação densa porém legível, azul-petróleo como estrutura institucional e verde como confirmação/progresso. A regra é “uma decisão principal por viewport”.

## Paleta e contraste

| Papel | Token | Hex | Uso |
|---|---|---:|---|
| Primária petróleo | color-brand-700 | #164E63 | sidebar, CTA principal, links importantes |
| Primária escura | color-brand-900 | #0F3442 | hover/foco forte, texto sobre fundos claros |
| Verde institucional | accent-600 | #159957 | progresso, sucesso, destaque positivo |
| Fundo | surface-50 | #F7FAFC | canvas |
| Superfície | surface-0 | #FFFFFF | cards, drawers, tabelas |
| Texto | neutral-900 | #172B4D | texto principal |
| Texto secundário | neutral-600 | #52657A | ajuda e metadados |
| Borda | neutral-200 | #D9E3E8 | divisórias |
| Erro | danger-700 | #B42318 | erro e destrutivo |
| Aviso | warning-700 | #9A6700 | atenção |
| Informação | info-700 | #155EEF | instrução e link |

Contrastes calculados pela luminância relativa WCAG 2.x: #164E63/#FFFFFF = 9,11:1; #0F3442/#FFFFFF = 13,21:1; #B42318/#FFFFFF = 6,57:1; #9A6700/#FFFFFF = 4,87:1; #155EEF/#FFFFFF = 5,41:1. Todos atendem 4,5:1 para texto normal. #159957/#172B4D = 3,85:1: usar apenas para texto grande, indicador ou superfície com texto escolhido após nova medição; não usar como texto normal sem ajuste.

## Tipografia

Usar Inter se já disponível; fallback ui-sans-serif, system-ui, sans-serif.

| Token | Tamanho | Peso | Line-height |
|---|---:|---:|---:|
| Display | 36px | 700 | 1.15 |
| H1 | 30px | 700 | 1.2 |
| H2 | 24px | 700 | 1.25 |
| H3 | 20px | 650 | 1.3 |
| Body | 16px | 400 | 1.5 |
| Body small | 14px | 400 | 1.45 |
| Label | 13px | 650 | 1.35 |
| Caption | 12px | 600 | 1.35 |

## Layout

- Grid base de 8px, com exceções de 4px para micro-gap.
- Sidebar desktop/notebook: largura fixa e expandida; drawer mobile: sobreposta e acessível.
- Topbar: 64px; PageHeader: padding vertical 24px.
- Conteúdo: max-width 1440px, padding horizontal 32px em desktop, 24px em tablet, 16px em mobile.
- Formulário: 640px de leitura; formulário complexo em duas colunas somente a partir de 1024px.
- Tabela: container com overflow controlado; colunas prioritárias preservadas, ações fixas.

## Forma e movimento

- Raios: 6px controle, 10px card, 14px modal, 999px badge.
- Sombras: 0 1px 2px rgba(15,52,66,.06) e 0 12px 32px rgba(15,52,66,.10) somente para elevação real.
- Transições de 150–200ms; respeitar prefers-reduced-motion.
- Ícones: Lucide, se já aceitável no bundle; caso contrário usar SVG interno consistente, sem misturar emoji e ícones de texto.

