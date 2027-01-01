// A viagem: do Oiapoque ao Chuí, 27 paradas de 37 fases (27 × 37 = 999).
// bioma define o cenário do mapa e da fase; marco é o monumento desenhado na parada.
export const PER_STATE = 37;
export const STATES = [
  { uf: 'AP', nome: 'Amapá', cidade: 'Oiapoque', bioma: 'amazonia', marco: 'forte', doce: 'trufa de jambu', fala: 'Égua, que doce!' },
  { uf: 'PA', nome: 'Pará', cidade: 'Belém', bioma: 'amazonia', marco: 'mercado', doce: 'biscoito Monteiro Lopes', fala: 'Pai d’égua!' },
  { uf: 'RR', nome: 'Roraima', cidade: 'Monte Roraima', bioma: 'amazonia', marco: 'monte', doce: 'pé de moleque', fala: 'Que altura!' },
  { uf: 'AM', nome: 'Amazonas', cidade: 'Manaus', bioma: 'amazonia', marco: 'teatro', doce: 'doce de cupuaçu', fala: 'Maceta!' },
  { uf: 'AC', nome: 'Acre', cidade: 'Rio Branco', bioma: 'amazonia', marco: 'ponte', doce: 'beléu', fala: 'O Acre existe!' },
  { uf: 'RO', nome: 'Rondônia', cidade: 'Porto Velho', bioma: 'amazonia', marco: 'trem', doce: 'doce de buriti', fala: 'Piuí!' },
  { uf: 'MT', nome: 'Mato Grosso', cidade: 'Chapada dos Guimarães', bioma: 'pantanal', marco: 'chapada', doce: 'furrundu', fala: 'Vôte!' },
  { uf: 'MS', nome: 'Mato Grosso do Sul', cidade: 'Bonito', bioma: 'pantanal', marco: 'ipe', doce: 'sorvete de bocaiuva', fala: 'Bonito demais!' },
  { uf: 'GO', nome: 'Goiás', cidade: 'Cidade de Goiás', bioma: 'cerrado', marco: 'igreja', doce: 'alfenim', fala: 'Trem bão!' },
  { uf: 'DF', nome: 'Distrito Federal', cidade: 'Brasília', bioma: 'cerrado', marco: 'catedral', doce: 'baru caramelizado', fala: 'Véi, que doce!' },
  { uf: 'TO', nome: 'Tocantins', cidade: 'Jalapão', bioma: 'cerrado', marco: 'dunas', doce: 'amor-perfeito', fala: 'Amor perfeito!' },
  { uf: 'MA', nome: 'Maranhão', cidade: 'Alcântara', bioma: 'litoral', marco: 'casario', doce: 'doce de espécie', fala: 'Éguas, que delícia!' },
  { uf: 'PI', nome: 'Piauí', cidade: 'Serra da Capivara', bioma: 'caatinga', marco: 'pedrafurada', doce: 'doce de caju', fala: 'Arrocha!' },
  { uf: 'CE', nome: 'Ceará', cidade: 'Canoa Quebrada', bioma: 'caatinga', marco: 'jangada', doce: 'rapadura', fala: 'Arre égua!' },
  { uf: 'RN', nome: 'Rio Grande do Norte', cidade: 'Natal', bioma: 'litoral', marco: 'dunas', doce: 'cajuzinho', fala: 'Oxente!' },
  { uf: 'PB', nome: 'Paraíba', cidade: 'João Pessoa', bioma: 'litoral', marco: 'farol', doce: 'cocada de rapadura', fala: 'Oxe, que doçura!' },
  { uf: 'PE', nome: 'Pernambuco', cidade: 'Olinda', bioma: 'litoral', marco: 'sombrinha', doce: 'bolo de rolo', fala: 'Arretado!' },
  { uf: 'AL', nome: 'Alagoas', cidade: 'Maceió', bioma: 'litoral', marco: 'jangada', doce: 'cocada', fala: 'Massa!' },
  { uf: 'SE', nome: 'Sergipe', cidade: 'São Cristóvão', bioma: 'caatinga', marco: 'igreja', doce: 'queijadinha', fala: 'Eita!' },
  { uf: 'BA', nome: 'Bahia', cidade: 'Salvador', bioma: 'litoral', marco: 'elevador', doce: 'bala baiana', fala: 'Oxe, meu rei!' },
  { uf: 'MG', nome: 'Minas Gerais', cidade: 'Ouro Preto', bioma: 'serra', marco: 'igreja', doce: 'doce de leite', fala: 'Uai, sô!' },
  { uf: 'ES', nome: 'Espírito Santo', cidade: 'Vila Velha', bioma: 'serra', marco: 'convento', doce: 'bombom', fala: 'Pocou!' },
  { uf: 'RJ', nome: 'Rio de Janeiro', cidade: 'Rio de Janeiro', bioma: 'litoral', marco: 'cristo', doce: 'chuvisco', fala: 'Maneiro!' },
  { uf: 'SP', nome: 'São Paulo', cidade: 'São Paulo', bioma: 'serra', marco: 'predios', doce: 'paçoca', fala: 'Da hora, meu!' },
  { uf: 'PR', nome: 'Paraná', cidade: 'Antonina', bioma: 'sul', marco: 'estufa', doce: 'bala de banana', fala: 'Capaz!' },
  { uf: 'SC', nome: 'Santa Catarina', cidade: 'Florianópolis', bioma: 'sul', marco: 'ponte', doce: 'cuca', fala: 'Quirido!' },
  { uf: 'RS', nome: 'Rio Grande do Sul', cidade: 'Chuí', bioma: 'sul', marco: 'farol', doce: 'quindim de Pelotas', fala: 'Bah, tchê!' },
];

export const stateOf = (n) => Math.min(26, Math.floor((n - 1) / PER_STATE));
export const posOf = (n) => ((n - 1) % PER_STATE) + 1;

// cores: céu alto, céu baixo, chão, chão 2, folhagem, água
export const BIOMES = {
  amazonia: { nome: 'Amazônia', sky: ['#1f8a8c', '#c9efc0'], ground: '#4fae4b', ground2: '#3b9443', leaf: '#1f7a3d', hill: '#2f8f55', water: '#3f8fa8' },
  pantanal: { nome: 'Pantanal', sky: ['#f08a5d', '#ffe3a8'], ground: '#9dbb4c', ground2: '#84a83f', leaf: '#5d8f35', hill: '#d9825b', water: '#4fa3b8' },
  cerrado: { nome: 'Cerrado', sky: ['#3c93d8', '#ffe9c2'], ground: '#d9b45a', ground2: '#c69b45', leaf: '#7f9a3a', hill: '#c97b4a', water: '#4c9fc4' },
  caatinga: { nome: 'Caatinga', sky: ['#e8743b', '#ffdf9e'], ground: '#e6bd7c', ground2: '#d8a763', leaf: '#4f8f4a', hill: '#c4663f', water: '#3ea9b5' },
  litoral: { nome: 'Litoral', sky: ['#1d9fd6', '#d3f5ee'], ground: '#f2d9a0', ground2: '#9ccf6a', leaf: '#2f9e57', hill: '#57b87b', water: '#1fb6c9' },
  serra: { nome: 'Serra', sky: ['#4f78c4', '#ffd9cf'], ground: '#7cba57', ground2: '#68a84a', leaf: '#2f7d4a', hill: '#5a8f78', water: '#4a9cc9' },
  sul: { nome: 'Sul', sky: ['#5a8ed0', '#f6e7f0'], ground: '#8cc665', ground2: '#78b454', leaf: '#1f6547', hill: '#6c9fa5', water: '#4f9ed0' },
};
