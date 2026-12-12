import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Presentation, PresentationFile } from '@oai/artifact-tool';
const { finalizePresentation } = await import(pathToFileURL('C:/Users/felipe.buso_tothetop/.codex/plugins/cache/openai-primary-runtime/presentations/26.1118.11504/skills/presentations/container_tools/artifact_tool_utils.mjs').href);

const root = process.cwd();
const outDir = path.join(root, 'docs/executive');
const previewDir = path.join(outDir, 'preview');
const finalPath = path.join(outDir, 'Integral-One-apresentacao-executiva-v2.pptx');
await fs.mkdir(previewDir, { recursive: true });

const C = { navy: '#123F4F', teal: '#0F6B78', green: '#1B9A72', blue: '#2B6CB0', ink: '#173042', muted: '#5D7180', pale: '#F3F7F8', line: '#D9E4E8', white: '#FFFFFF', amber: '#F2B94B', red: '#C94B4B' };
const W = 1280, H = 720;
const ppt = Presentation.create({ slideSize: { width: W, height: H } });
const shots = path.join(root, 'docs/executive/screenshots');

async function bytes(file) { const b = await fs.readFile(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
const logo = await bytes(path.join(root, 'public/brand/integral-one-logo.png'));
const shot = name => path.join(shots, `${name}.png`);
const shotBytes = new Map();
for (const name of ['dashboard', 'leads', 'clientes', 'catalogo', 'contratos', 'normas', 'implementacoes', 'agenda']) shotBytes.set(name, await bytes(shot(name)));

function box(slide, geometry, position, fill = 'none', line = 'none') {
  return slide.shapes.add({ geometry, position, fill, line: { style: 'solid', fill: line, width: line === 'none' ? 0 : 1 }, borderRadius: geometry === 'roundRect' ? 'rounded-xl' : undefined });
}
function txt(slide, value, position, style = {}) {
  const s = slide.shapes.add({ geometry: 'textbox', position, fill: 'none', line: { style: 'solid', fill: 'none', width: 0 } });
  s.text = value;
  s.text.style = { fontFamily: 'Aptos', fontSize: style.size || '18pt', color: style.color || C.ink, bold: style.bold || false, italic: style.italic || false, align: style.align || 'left', verticalAlign: style.verticalAlign || 'top' };
  return s;
}
function footer(slide, n) { txt(slide, `Integral One  ·  Grupo G Integral`, { left: 58, top: 680, width: 440, height: 20 }, { size: '9pt', color: C.muted }); txt(slide, String(n).padStart(2, '0'), { left: 1165, top: 680, width: 58, height: 20 }, { size: '9pt', color: C.muted, align: 'right' }); }
function base(title, kicker, n) { const slide = ppt.slides.add(); slide.background.fill = C.white; box(slide, 'rect', { left: 0, top: 0, width: W, height: 12 }, C.teal); txt(slide, kicker.toUpperCase(), { left: 58, top: 42, width: 500, height: 22 }, { size: '10pt', color: C.green, bold: true }); txt(slide, title, { left: 58, top: 72, width: 1120, height: 58 }, { size: '30pt', color: C.ink, bold: true }); footer(slide, n); return slide; }
function bullets(slide, items, left = 78, top = 170, width = 510, size = '19pt') { items.forEach((item, i) => { box(slide, 'ellipse', { left, top: top + i * 58 + 6, width: 10, height: 10 }, C.green); txt(slide, item, { left: left + 26, top: top + i * 58, width, height: 46 }, { size, color: C.ink }); }); }
function screenshot(slide, file, position, label) { const key = path.basename(file, '.png'); box(slide, 'roundRect', { left: position.left - 8, top: position.top - 8, width: position.width + 16, height: position.height + 16 }, C.pale, C.line); slide.images.add({ blob: shotBytes.get(key), contentType: 'image/png', alt: label, fit: 'contain', position, geometry: 'roundRect', borderRadius: 'rounded-xl' }); txt(slide, label, { left: position.left, top: position.top + position.height + 14, width: position.width, height: 24 }, { size: '10pt', color: C.muted }); }
function flow(slide, labels, top = 280) { const gap = 18, left = 70, width = (W - left * 2 - gap * (labels.length - 1)) / labels.length; labels.forEach((label, i) => { const x = left + i * (width + gap); box(slide, 'roundRect', { left: x, top, width, height: 84 }, i === 0 || i === labels.length - 1 ? C.teal : C.pale, i === 0 || i === labels.length - 1 ? C.teal : C.line); txt(slide, label, { left: x + 10, top: top + 27, width: width - 20, height: 34 }, { size: '15pt', bold: true, color: i === 0 || i === labels.length - 1 ? C.white : C.ink, align: 'center' }); if (i < labels.length - 1) txt(slide, '›', { left: x + width + 2, top: top + 25, width: 16, height: 32 }, { size: '20pt', bold: true, color: C.green, align: 'center' }); }); }
function note(slide, text) { slide.speakerNotes.text = text; }

// 1
{ const s = ppt.slides.add(); s.background.fill = C.navy; box(s, 'rect', { left: 0, top: 0, width: 500, height: H }, C.teal); s.images.add({ blob: logo, contentType: 'image/png', alt: 'Logo Integral One', fit: 'contain', position: { left: 72, top: 72, width: 230, height: 62 } }); txt(s, 'Integral One', { left: 72, top: 232, width: 650, height: 82 }, { size: '44pt', bold: true, color: C.white }); txt(s, 'A plataforma de gestão integrada da G Integral', { left: 76, top: 330, width: 610, height: 68 }, { size: '25pt', color: '#CBE5E8' }); txt(s, 'Da prospecção à entrega, da norma à evidência, da operação ao fechamento financeiro.', { left: 76, top: 440, width: 560, height: 92 }, { size: '19pt', color: C.white }); txt(s, 'APRESENTAÇÃO EXECUTIVA  ·  CENÁRIO ATUAL E PRÓXIMOS PASSOS', { left: 76, top: 650, width: 700, height: 20 }, { size: '10pt', color: '#A9D3D7', bold: true }); note(s, 'Apresentação executiva preparada com prints capturados do ambiente local. O cenário Monte é demonstrativo.'); }

const slides = [
  ['Mensagem executiva', 'O produto em uma frase', ['O Integral One organiza o método de trabalho da G Integral em uma jornada única.', 'A plataforma conecta comercial, operação, ISO, documentos, agenda e fechamento.', 'A gestão de normas ISO é o núcleo que transforma conhecimento em execução repetível.']],
  ['O desafio atual', 'Por que construir agora', ['Informações espalhadas dificultam decisões rápidas.', 'Planilhas, pastas e mensagens quebram o histórico da operação.', 'Prazos, responsabilidades e evidências ficam dependentes de pessoas.', 'O fechamento mensal exige reconciliação manual.']],
  ['A oportunidade', 'Visão estratégica', ['Transformar conhecimento operacional em ativos reutilizáveis.', 'Reduzir o esforço para iniciar novas implantações.', 'Criar uma visão comum para diretoria, gestores, consultores e clientes.', 'Preparar uma base para escalar serviços sem perder governança.']],
  ['O que é o Integral One', 'Plataforma corporativa', ['Gestão comercial e clientes', 'Contratos, serviços e projetos', 'Normas, implantações, requisitos e evidências', 'Agenda, GED, portal e medições', 'Boletins e preparação para o processo financeiro']],
  ['A jornada completa', 'Visão integrada', ['Uma cadeia de trabalho substitui controles desconectados.', 'Cada etapa cria contexto para a próxima.', 'O histórico acompanha o cliente desde a oportunidade até o fechamento.']],
  ['Perfis e escopos', 'Acesso por função', ['Administrador: organização e governança', 'Comercial: carteira, leads e clientes autorizados', 'Gestor e consultor: projetos, implantação e tarefas', 'Financeiro: medições, boletins e contratos autorizados', 'Cliente: portal e documentos do próprio escopo']],
];
let n = 2;
for (const [title, kicker, items] of slides) { const s = base(title, kicker, n++); bullets(s, items); }

for (const [title, kicker, file, label, body] of [
  ['Dashboard por perfil', 'Visão executiva', 'dashboard', 'Dashboard real do ambiente local', 'Os indicadores e ações mudam conforme o perfil e o escopo autorizado. O estado atual segue em homologação.'],
  ['CRM e conversão', 'Comercial', 'leads', 'Tela real de Leads', 'A carteira reúne empresa, contato, etapa, follow-up, valor e histórico. A conversão preserva a continuidade comercial.'],
  ['Clientes e contratos', 'Comercial', 'clientes', 'Tela real de Clientes', 'O cliente convertido passa a ser o vínculo central para contrato, serviços e execução.'],
  ['Catálogo e LPU', 'Serviços', 'catalogo', 'Tela real de Catálogo e serviços', 'A LPU fornece serviços e preços de referência para propostas e contratos.'],
  ['Contratos', 'Serviços contratados', 'contratos', 'Tela real de Contratos', 'O contrato conecta cliente, serviços e valores contratados. Condições de parcelas e medições ainda dependem de evolução de modelo.'],
  ['Banco de normas', 'Diferencial estratégico', 'normas', 'Tela real de Normas', 'A norma ISO 9001 já possui cadastro e hierarquia persistida no ambiente demonstrativo.'],
  ['Implantações ISO', 'Execução orientada por norma', 'implementacoes', 'Tela real de Implantações ISO', 'A tela existe, mas o cenário Monte ainda depende de identidade Consultor e vínculo de contrato no modelo remoto.'],
  ['Agenda e ritos', 'Operação', 'agenda', 'Tela real de Agenda', 'A agenda organiza compromissos e atividades. A evolução continua para cobrir todo o ciclo de implantação.'],
]) { const s = base(title, kicker, n++); txt(s, body, { left: 70, top: 176, width: 440, height: 130 }, { size: '19pt', color: C.muted }); screenshot(s, shot(file), { left: 565, top: 160, width: 625, height: 420 }, label); }

const structured = [
  ['A norma como ativo corporativo', 'ISO como eixo', ['Cadastro único com código, versão e status', 'Fases, requisitos, tarefas e documentos esperados', 'Responsáveis, prazos, status e histórico', 'Base reutilizável para novos clientes e serviços']],
  ['Estrutura de uma norma', 'Modelo de conhecimento', ['A norma define o que precisa acontecer.', 'A implantação instancia o trabalho para um cliente.', 'O consultor conduz tarefas e evidências.', 'O cliente participa pelo portal.']],
  ['Fases da jornada ISO 9001', 'Implantação', ['Kickoff: conhecer a empresa e definir premissas', 'Planejamento: escopo, cronograma e responsáveis', 'Implantação: requisitos, tarefas e documentos', 'Pré-auditoria e auditoria: preparação e verificação', 'Acompanhamento: ritos e melhoria contínua']],
  ['Kickoff', 'Primeira etapa', ['Descrição das atividades da empresa', 'Escopo inicial e responsáveis', 'Premissas registradas', 'Agenda de próximos passos']],
  ['Planejamento', 'Segunda etapa', ['Análise de escopo', 'Prazos calculados pelo sistema', 'Ritos e documentos esperados', 'Responsáveis com contexto claro']],
  ['Implantação', 'Terceira etapa', ['Requisitos em andamento', 'Tarefas e documentos associados', 'Evidências e comentários', 'Progresso calculado a partir do trabalho']],
  ['Kit de acompanhamento', 'Controle operacional', ['Checklist por fase', 'Status, responsável e prazo', 'Documento relacionado e evidência', 'Filtros para priorizar pendências']],
  ['GED e portal do cliente', 'Colaboração controlada', ['Documentos por cliente e projeto', 'Versões, aprovação e histórico', 'Upload e download com acesso controlado', 'Cliente acompanha apenas seu escopo']],
  ['Projetos e tarefas', 'Operação', ['Equipe e responsáveis', 'Prazos, prioridades e dependências', 'Agenda de atividades', 'Progresso baseado em tarefas persistidas']],
  ['Serviços além da ISO', 'Escala de portfólio', ['Treinamentos', 'Alocação de técnicos', 'ASO e documentação', 'Serviços recorrentes e plataformas de terceiros']],
  ['Medições mensais', 'Controle financeiro', ['Serviço contratado e competência', 'Quantidade, valor unitário, descontos e total', 'Revisão, aprovação e encerramento', 'Histórico por cliente e serviço']],
  ['Boletim de medição', 'Operação para o financeiro', ['Cliente, contrato, serviço e período', 'Itens, quantidades e valores', 'Responsáveis, aprovação e status', 'PDF persistido e preparação de envio']],
  ['Governança e segurança', 'Confiança operacional', ['Perfis e permissões no backend', 'Isolamento por organização e escopo', 'Storage privado e links controlados', 'Histórico para rastreabilidade']],
];
for (const [title, kicker, items] of structured) { const s = base(title, kicker, n++); bullets(s, items); }

// 27: flow
{ const s = base('Fluxo financeiro', 'Do serviço ao fechamento', n++); txt(s, 'A cadeia conecta execução técnica, validação e preparação financeira.', { left: 76, top: 170, width: 930, height: 42 }, { size: '20pt', color: C.muted }); flow(s, ['Execução', 'Medição', 'Validação', 'BM', 'PDF', 'Financeiro'], 290); txt(s, 'Integrações fiscais e Mega/Harpix permanecem condicionadas à viabilidade técnica e homologação.', { left: 78, top: 470, width: 1000, height: 34 }, { size: '13pt', color: C.muted, italic: true }); }
// 28: demo
{ const s = base('Cenário demonstrativo Monte', 'Exemplo executivo', n++); txt(s, 'Demonstração com dados de homologação. Não representa cliente ou contrato real.', { left: 70, top: 160, width: 760, height: 36 }, { size: '17pt', color: C.red, bold: true }); flow(s, ['Lead', 'Cliente', 'Contrato', 'ISO 9001', 'Medição', 'BM'], 270); bullets(s, ['Monte Engenharia e Serviços Ltda.', 'Consultoria ISO 9001 + Treinamento WeHandle', 'Contrato demonstrativo de R$ 30.000,00', 'Pendências de parcelas, Financeiro e implantação permanecem em evolução'], 100, 430, 930, '16pt'); }
// 29: status
{ const s = base('Estado atual do projeto', 'Transparência executiva', n++); const rows=[['Disponível e persistido','LPU, serviços, norma ISO 9001, lead, cliente, contrato e itens de serviço'],['Em homologação','CRUDs comerciais, agenda, GED e controles por tenant'],['Em evolução','Implantação Monte, identidade Consultor, parcelas, medições e BM'],['Próxima etapa','Migration financeira/implantação, perfis independentes e validação remota']]; rows.forEach((r,i)=>{const y=170+i*92;box(s,'roundRect',{left:78,top:y,width:300,height:58},i===0?C.green:i===1?C.blue:C.pale,i===0||i===1?'none':C.line);txt(s,r[0],{left:96,top:y+16,width:264,height:28},{size:'15pt',bold:true,color:i<2?C.white:C.ink});txt(s,r[1],{left:420,top:y+10,width:710,height:42},{size:'16pt',color:C.ink});}); }
// 30: roadmap
{ const s = base('Roadmap de evolução', 'Próximas decisões', n++); const items=['Fundação e segurança','CRM e contratos','Normas e implantação ISO','Agenda e GED','Portal do cliente','Medições e BM','Dashboards executivos','Integrações fiscais','Escala e novos serviços']; items.forEach((x,i)=>{const x0=86+(i%3)*380,y=170+Math.floor(i/3)*130;box(s,'ellipse',{left:x0,top:y,width:46,height:46},i<6?C.teal:C.pale,i<6?'none':C.line);txt(s,String(i+1),{left:x0,top:y+9,width:46,height:24},{size:'16pt',bold:true,color:i<6?C.white:C.ink,align:'center'});txt(s,x,{left:x0+62,top:y+8,width:250,height:35},{size:'16pt',bold:i<6,color:C.ink});}); }
// 31: benefits
{ const s = base('Valor para a G Integral', 'Impacto esperado', n++); const cols=[['Eficiência',['menos retrabalho','processos padronizados']],['Gestão',['visão consolidada','prazos e pendências']],['Qualidade',['evidências estruturadas','rastreabilidade']],['Escala',['conhecimento reutilizável','implantação repetível']]];cols.forEach((c,i)=>{const x=70+i*290;box(s,'roundRect',{left:x,top:190,width:250,height:235},C.pale,C.line);txt(s,c[0],{left:x+20,top:220,width:210,height:32},{size:'20pt',bold:true,color:C.teal});txt(s,c[1].join('\n'),{left:x+20,top:285,width:210,height:75},{size:'16pt',color:C.ink});}); }
// 32: client
{ const s = base('Valor para o cliente', 'Experiência', ['x']); bullets(s,['Clareza sobre a jornada','Transparência do progresso','Documentos e pendências no mesmo lugar','Responsabilidades mais claras','Participação ativa na implantação'],90,190,760,'20pt'); }
// 33: decision
{ const s = base('Decisões para o próximo ciclo', 'Patrocínio executivo', n++); bullets(s,['Priorizar as migrations que fecham a cadeia financeira e de implantação.', 'Provisionar identidades independentes para os perfis críticos.', 'Homologar o fluxo Monte com dados e Storage reais.', 'Definir o perímetro das integrações futuras.'],80,190,930,'20pt'); }
// 34: close
{ const s = ppt.slides.add(); s.background.fill=C.navy; s.images.add({blob:logo,contentType:'image/png',alt:'Logo Integral One',fit:'contain',position:{left:72,top:76,width:220,height:60}});txt(s,'Integral One', {left:72,top:225,width:900,height:70},{size:'44pt',bold:true,color:C.white});txt(s,'A transformação do método de trabalho da G Integral em uma plataforma integrada, rastreável e escalável.',{left:76,top:330,width:850,height:100},{size:'25pt',color:'#CBE5E8'});txt(s,'Próximo passo: concluir a homologação do núcleo e ampliar a jornada ISO.',{left:76,top:510,width:800,height:42},{size:'19pt',color:C.white});txt(s,'Obrigado', {left:76,top:630,width:300,height:30},{size:'15pt',bold:true,color:C.green}); }

for (const [i, slide] of ppt.slides.items.entries()) { const blob = await ppt.export({ slide, format: 'png', scale: 1 }); await fs.writeFile(path.join(previewDir, `slide-${String(i + 1).padStart(2, '0')}.png`), new Uint8Array(await blob.arrayBuffer())); }
const draft = path.join(outDir, 'draft-v2.pptx');
await (await PresentationFile.exportPptx(ppt)).save(draft);
const result = await finalizePresentation({ workspaceDir: root, candidatePath: draft, finalPath, pythonExecutable: process.env.RUNTIME_PYTHON || 'python', integrityValidatorPath: 'C:/Users/felipe.buso_tothetop/.codex/plugins/cache/openai-primary-runtime/presentations/26.1118.11504/skills/presentations/container_tools/inspect_presentation_package_integrity.py', layoutValidatorPath: 'C:/Users/felipe.buso_tothetop/.codex/plugins/cache/openai-primary-runtime/presentations/26.1118.11504/skills/presentations/container_tools/inspect_presentation_layout_geometry.py', layoutArgs: ['--expected-slide-size-emu', '12192000,6858000', '--validate-bullet-geometry', '--validate-heading-fit'], fontPolicy: { basis: 'design', families: ['Arial'] }, verifyArtifactToolImport: true, receiptPath: path.join(root, '.integral-one-presentation-validation-v2.json') });
console.log(JSON.stringify({ finalPath, slides: ppt.slides.items.length, result }, null, 2));
