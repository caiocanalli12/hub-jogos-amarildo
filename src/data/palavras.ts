/* Banco de palavras compartilhado pela Forca e pelo Caça-Palavras.
   As palavras ficam com a grafia correta (acentos, hífens e espaços).
   Para comparar ou colocar na grade, use `normalizar`. */

export type TemaId = 'animais' | 'frutas' | 'cidades' | 'paises' | 'times' | 'objetos' | 'profissoes' | 'comidas';

export interface Tema {
  id: TemaId;
  nome: string;
  icone: string;
  palavras: string[];
}

/** Tira acentos e Ç→C, deixa em maiúsculas. "CORAÇÃO" → "CORACAO". */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase();
}

/** Só as letras A–Z da palavra (sem espaços, hífens nem acentos). "BEIJA-FLOR" → "BEIJAFLOR". */
export function soLetras(texto: string): string {
  return normalizar(texto).replace(/[^A-Z]/g, '');
}

const animais = [
  'CACHORRO', 'GATO', 'CAVALO', 'VACA', 'PORCO', 'GALINHA', 'PATO', 'OVELHA', 'CABRA', 'COELHO',
  'LEÃO', 'TIGRE', 'ELEFANTE', 'GIRAFA', 'MACACO', 'ZEBRA', 'HIPOPÓTAMO', 'RINOCERONTE', 'URSO', 'LOBO',
  'RAPOSA', 'VEADO', 'JACARÉ', 'COBRA', 'TARTARUGA', 'SAPO', 'PERERECA', 'BORBOLETA', 'ABELHA', 'FORMIGA',
  'ARANHA', 'BESOURO', 'GAFANHOTO', 'GOLFINHO', 'BALEIA', 'TUBARÃO', 'POLVO', 'LULA', 'CARANGUEJO', 'CAMARÃO',
  'TUCANO', 'ARARA', 'PAPAGAIO', 'CORUJA', 'ÁGUIA', 'PINGUIM', 'PEIXE', 'ONÇA', 'CAPIVARA', 'TATU',
  'PREGUIÇA', 'TAMANDUÁ', 'BEIJA-FLOR', 'JABUTI', 'CANGURU', 'CAMELO', 'PAVÃO', 'CISNE', 'PERU', 'GANSO',
  'MORCEGO', 'ESQUILO', 'HIENA', 'GORILA', 'LAGARTIXA', 'MINHOCA', 'JOANINHA', 'PARDAL', 'POMBO',
];

const frutas = [
  'BANANA', 'MAÇÃ', 'LARANJA', 'LIMÃO', 'UVA', 'MELANCIA', 'MELÃO', 'ABACAXI', 'MANGA', 'MAMÃO',
  'GOIABA', 'MORANGO', 'PERA', 'PÊSSEGO', 'AMEIXA', 'CEREJA', 'KIWI', 'ABACATE', 'COCO', 'CAJU',
  'ACEROLA', 'JABUTICABA', 'PITANGA', 'GRAVIOLA', 'MARACUJÁ', 'TANGERINA', 'FIGO', 'ROMÃ', 'CARAMBOLA', 'JACA',
  'AMORA', 'FRAMBOESA', 'MIRTILO', 'NECTARINA', 'DAMASCO', 'TÂMARA', 'LICHIA', 'CUPUAÇU', 'AÇAÍ', 'UMBU',
  'CAJÁ', 'SERIGUELA', 'BERGAMOTA', 'MEXERICA', 'PITAYA', 'GROSELHA', 'TAMARINDO', 'CAQUI', 'NÊSPERA', 'PINHA',
  'FRUTA-DO-CONDE', 'BANANA-PRATA', 'LARANJA-LIMA', 'LIMÃO-SICILIANO', 'MAÇÃ-VERDE', 'MAMÃO-PAPAIA', 'MANGA-ROSA', 'GUARANÁ', 'PEQUI', 'MANGABA',
];

const cidades = [
  'SÃO PAULO', 'RIO DE JANEIRO', 'BRASÍLIA', 'SALVADOR', 'FORTALEZA', 'BELO HORIZONTE', 'MANAUS', 'CURITIBA', 'RECIFE', 'PORTO ALEGRE',
  'BELÉM', 'GOIÂNIA', 'CAMPINAS', 'SÃO LUÍS', 'MACEIÓ', 'NATAL', 'TERESINA', 'CAMPO GRANDE', 'JOÃO PESSOA', 'ARACAJU',
  'FLORIANÓPOLIS', 'VITÓRIA', 'CUIABÁ', 'PALMAS', 'MACAPÁ', 'BOA VISTA', 'RIO BRANCO', 'PORTO VELHO', 'SANTOS', 'NITERÓI',
  'OURO PRETO', 'PETRÓPOLIS', 'BLUMENAU', 'JOINVILLE', 'LONDRINA', 'MARINGÁ', 'UBERLÂNDIA', 'SOROCABA', 'RIBEIRÃO PRETO', 'FOZ DO IGUAÇU',
  'GRAMADO', 'PARATY', 'BÚZIOS', 'BONITO', 'PARIS', 'LONDRES', 'ROMA', 'MADRI', 'LISBOA', 'BERLIM',
  'NOVA YORK', 'TÓQUIO', 'PEQUIM', 'MOSCOU', 'CAIRO', 'BUENOS AIRES', 'SANTIAGO', 'LIMA', 'BOGOTÁ', 'MONTEVIDÉU',
  'VENEZA', 'BARCELONA', 'AMSTERDÃ', 'ATENAS', 'DUBLIN', 'VIENA', 'PRAGA', 'MIAMI', 'LOS ANGELES', 'ORLANDO',
];

const paises = [
  'BRASIL', 'ARGENTINA', 'CHILE', 'URUGUAI', 'PARAGUAI', 'BOLÍVIA', 'PERU', 'COLÔMBIA', 'VENEZUELA', 'EQUADOR',
  'MÉXICO', 'CUBA', 'CANADÁ', 'ESTADOS UNIDOS', 'PORTUGAL', 'ESPANHA', 'FRANÇA', 'ITÁLIA', 'ALEMANHA', 'INGLATERRA',
  'IRLANDA', 'HOLANDA', 'BÉLGICA', 'SUÍÇA', 'ÁUSTRIA', 'SUÉCIA', 'NORUEGA', 'DINAMARCA', 'FINLÂNDIA', 'POLÔNIA',
  'RÚSSIA', 'UCRÂNIA', 'GRÉCIA', 'TURQUIA', 'EGITO', 'MARROCOS', 'ÁFRICA DO SUL', 'ANGOLA', 'MOÇAMBIQUE', 'NIGÉRIA',
  'QUÊNIA', 'CHINA', 'JAPÃO', 'ÍNDIA', 'COREIA DO SUL', 'TAILÂNDIA', 'VIETNÃ', 'INDONÉSIA', 'AUSTRÁLIA', 'NOVA ZELÂNDIA',
  'ISRAEL', 'ARÁBIA SAUDITA', 'PANAMÁ', 'COSTA RICA', 'JAMAICA', 'ESCÓCIA', 'CROÁCIA', 'HUNGRIA', 'SENEGAL', 'ISLÂNDIA',
  'TUNÍSIA', 'ARGÉLIA', 'FILIPINAS', 'PAQUISTÃO',
];

const times = [
  'FLAMENGO', 'CORINTHIANS', 'PALMEIRAS', 'SÃO PAULO', 'SANTOS', 'VASCO', 'FLUMINENSE', 'BOTAFOGO', 'GRÊMIO', 'INTERNACIONAL',
  'CRUZEIRO', 'ATLÉTICO MINEIRO', 'BAHIA', 'VITÓRIA', 'SPORT', 'SANTA CRUZ', 'NÁUTICO', 'CEARÁ', 'FORTALEZA', 'CORITIBA',
  'ATHLETICO PARANAENSE', 'GOIÁS', 'PONTE PRETA', 'GUARANI', 'BRAGANTINO', 'JUVENTUDE', 'CHAPECOENSE', 'AMÉRICA MINEIRO', 'AVAÍ', 'FIGUEIRENSE',
  'PAYSANDU', 'REMO', 'CUIABÁ', 'VILA NOVA', 'PORTUGUESA', 'BARCELONA', 'REAL MADRID', 'ATLÉTICO DE MADRID', 'MANCHESTER UNITED', 'MANCHESTER CITY',
  'LIVERPOOL', 'CHELSEA', 'ARSENAL', 'TOTTENHAM', 'BAYERN DE MUNIQUE', 'BORUSSIA DORTMUND', 'JUVENTUS', 'MILAN', 'INTER DE MILÃO', 'NÁPOLI',
  'ROMA', 'LAZIO', 'PARIS SAINT-GERMAIN', 'AJAX', 'BENFICA', 'PORTO', 'SPORTING', 'BOCA JUNIORS', 'RIVER PLATE', 'PEÑAROL',
  'COLO-COLO', 'NEWCASTLE', 'EVERTON', 'VALENCIA', 'SEVILHA',
];

const objetos = [
  'CADEIRA', 'MESA', 'SOFÁ', 'CAMA', 'ARMÁRIO', 'GELADEIRA', 'FOGÃO', 'MICRO-ONDAS', 'TELEVISÃO', 'TELEFONE',
  'CELULAR', 'COMPUTADOR', 'RELÓGIO', 'ÓCULOS', 'GUARDA-CHUVA', 'CHAVE', 'PORTA', 'JANELA', 'ESPELHO', 'TAPETE',
  'CORTINA', 'TRAVESSEIRO', 'COBERTOR', 'LENÇOL', 'TOALHA', 'SABONETE', 'ESCOVA', 'PENTE', 'TESOURA', 'FACA',
  'GARFO', 'COLHER', 'PRATO', 'COPO', 'XÍCARA', 'PANELA', 'FRIGIDEIRA', 'LIQUIDIFICADOR', 'VENTILADOR', 'LÂMPADA',
  'ABAJUR', 'VASSOURA', 'BALDE', 'MALA', 'MOCHILA', 'CARTEIRA', 'BOLSA', 'CANETA', 'LÁPIS', 'BORRACHA',
  'CADERNO', 'LIVRO', 'REVISTA', 'JORNAL', 'ENVELOPE', 'CALCULADORA', 'VIOLÃO', 'BICICLETA', 'MARTELO', 'SERROTE',
  'CHAVE DE FENDA', 'ALICATE', 'LANTERNA', 'VELA', 'ISQUEIRO', 'CONTROLE REMOTO', 'FERRO DE PASSAR', 'MÁQUINA DE LAVAR', 'CABIDE', 'VASO',
];

const profissoes = [
  'MÉDICO', 'ENFERMEIRO', 'DENTISTA', 'PROFESSOR', 'ENGENHEIRO', 'ADVOGADO', 'JUIZ', 'POLICIAL', 'BOMBEIRO', 'MOTORISTA',
  'PILOTO', 'COZINHEIRO', 'PADEIRO', 'AÇOUGUEIRO', 'GARÇOM', 'BARBEIRO', 'CABELEIREIRO', 'COSTUREIRA', 'ALFAIATE', 'SAPATEIRO',
  'PEDREIRO', 'CARPINTEIRO', 'ELETRICISTA', 'ENCANADOR', 'PINTOR', 'MECÂNICO', 'JARDINEIRO', 'AGRICULTOR', 'PESCADOR', 'FAZENDEIRO',
  'VETERINÁRIO', 'FARMACÊUTICO', 'PSICÓLOGO', 'ARQUITETO', 'CONTADOR', 'BANCÁRIO', 'VENDEDOR', 'COMERCIANTE', 'EMPRESÁRIO', 'JORNALISTA',
  'ESCRITOR', 'POETA', 'ATOR', 'CANTOR', 'MÚSICO', 'PADRE', 'PASTOR', 'FOTÓGRAFO', 'PROGRAMADOR', 'CIENTISTA',
  'SOLDADO', 'MARINHEIRO', 'CARTEIRO', 'FAXINEIRO', 'PORTEIRO', 'SEGURANÇA', 'TAXISTA', 'CAMINHONEIRO', 'ATLETA', 'ÁRBITRO',
  'CIRURGIÃO', 'FISIOTERAPEUTA', 'NUTRICIONISTA', 'DIRETOR', 'PALHAÇO', 'MÁGICO', 'BALCONISTA',
];

const comidas = [
  'ARROZ', 'FEIJÃO', 'FEIJOADA', 'MACARRÃO', 'LASANHA', 'PIZZA', 'HAMBÚRGUER', 'CHURRASCO', 'PICANHA', 'FRANGO',
  'BIFE', 'LINGUIÇA', 'SALSICHA', 'OMELETE', 'OVO', 'PÃO', 'PÃO DE QUEIJO', 'BOLO', 'BRIGADEIRO', 'BEIJINHO',
  'PUDIM', 'SORVETE', 'PAMONHA', 'CANJICA', 'TAPIOCA', 'CUSCUZ', 'ACARAJÉ', 'MOQUECA', 'FAROFA', 'COXINHA',
  'PASTEL', 'ESFIHA', 'EMPADA', 'QUIBE', 'PIPOCA', 'BATATA FRITA', 'SALADA', 'SOPA', 'CALDO VERDE', 'STROGONOFF',
  'ESCONDIDINHO', 'BACALHAU', 'SUSHI', 'PANQUECA', 'TORRADA', 'QUEIJO', 'PRESUNTO', 'MANTEIGA', 'IOGURTE', 'CHOCOLATE',
  'PAÇOCA', 'COCADA', 'VATAPÁ', 'MANDIOCA', 'POLENTA', 'RISOTO', 'NHOQUE', 'CARNE DE SOL', 'MINGAU', 'QUINDIM',
  'BEIJU', 'ROSCA', 'PÃO DE MEL', 'CREPE', 'MORTADELA', 'CACHORRO-QUENTE',
];

export const TEMAS: Record<TemaId, Tema> = {
  animais: { id: 'animais', nome: 'Animais', icone: '🐘', palavras: animais },
  frutas: { id: 'frutas', nome: 'Frutas', icone: '🍉', palavras: frutas },
  cidades: { id: 'cidades', nome: 'Cidades', icone: '🏙️', palavras: cidades },
  paises: { id: 'paises', nome: 'Países', icone: '🌍', palavras: paises },
  times: { id: 'times', nome: 'Times de Futebol', icone: '⚽', palavras: times },
  objetos: { id: 'objetos', nome: 'Objetos', icone: '🪑', palavras: objetos },
  profissoes: { id: 'profissoes', nome: 'Profissões', icone: '👷', palavras: profissoes },
  comidas: { id: 'comidas', nome: 'Comidas', icone: '🍲', palavras: comidas },
};

/** Ordem em que os temas aparecem na tela de escolha. */
export const TEMA_IDS: TemaId[] = ['animais', 'frutas', 'cidades', 'paises', 'times', 'objetos', 'profissoes', 'comidas'];

/** Sorteia um tema (para o "Tema surpresa"). */
export function sortearTema(aleatorio: () => number = Math.random): TemaId {
  return TEMA_IDS[Math.floor(aleatorio() * TEMA_IDS.length)];
}
