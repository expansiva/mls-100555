/// <mls fileReference="_100555_/l2/tour/tourMessages.ts" enhancement="_blank" />
// The words of the tours of this project's panels (tours.ts), per language. The engine (102027 l2/tour) picks the
// language and falls back to English; the words of the engine itself (Next, Back…) live with the engine.
//
// English first: it is the language the engine falls back to.

import type { TourMessages } from '/_102027_/l2/tour/tourCore.js';

/// **collab_i18n_start**
export const TOUR_MESSAGES: TourMessages = {
  en: {
    'tour.findFiles.kicker': 'Find in Files · first time here',
    'tour.findFiles.welcomeTitle': 'Search any text in the project files',
    'tour.findFiles.welcome1': 'Type what you are looking for: a name, a word, a piece of code.',
    'tour.findFiles.welcome2': 'Choose the project and the kinds of file to search.',
    'tour.findFiles.welcome3': 'Click a result to open the file right at that line.',
    'tour.findFiles.queryTitle': 'What to search',
    'tour.findFiles.queryText': 'Type the text and press Enter. Aa matches upper and lower case exactly; .* searches with a regular expression.',
    'tour.findFiles.projectTitle': 'Where to search',
    'tour.findFiles.projectText': 'The project to search, or all of them when there is more than one.',
    'tour.findFiles.searchTitle': 'Search',
    'tour.findFiles.searchText': 'Starts the search. While it runs, the same button cancels it.',
    'tour.findFiles.typesTitle': 'File types',
    'tour.findFiles.typesText': 'Only files of the marked types are read. Mark at least one.',
    'tour.findFiles.viewTitle': 'List or map',
    'tour.findFiles.viewText': 'Shows the results as a list of files and lines, or as a map of where they are in the project.',
    'tour.findFiles.statusTitle': 'How it went',
    'tour.findFiles.statusText': 'The progress while searching, then how many matches were found in how many files.',
    'tour.findFiles.resultsTitle': 'The results',
    'tour.findFiles.resultsText': 'Click a file to show or hide its lines. Click a line to open the file right there.',
  },
  pt: {
    'tour.findFiles.kicker': 'Buscar nos arquivos · primeira vez aqui',
    'tour.findFiles.welcomeTitle': 'Busque qualquer texto nos arquivos do projeto',
    'tour.findFiles.welcome1': 'Digite o que procura: um nome, uma palavra, um trecho de código.',
    'tour.findFiles.welcome2': 'Escolha o projeto e os tipos de arquivo onde buscar.',
    'tour.findFiles.welcome3': 'Clique num resultado para abrir o arquivo bem naquela linha.',
    'tour.findFiles.queryTitle': 'O que buscar',
    'tour.findFiles.queryText': 'Digite o texto e aperte Enter. Aa diferencia maiúsculas de minúsculas; .* busca com expressão regular.',
    'tour.findFiles.projectTitle': 'Onde buscar',
    'tour.findFiles.projectText': 'O projeto onde buscar, ou todos, quando há mais de um.',
    'tour.findFiles.searchTitle': 'Buscar',
    'tour.findFiles.searchText': 'Começa a busca. Enquanto ela roda, o mesmo botão cancela.',
    'tour.findFiles.typesTitle': 'Tipos de arquivo',
    'tour.findFiles.typesText': 'Só os arquivos dos tipos marcados são lidos. Marque pelo menos um.',
    'tour.findFiles.viewTitle': 'Lista ou mapa',
    'tour.findFiles.viewText': 'Mostra os resultados como uma lista de arquivos e linhas, ou como um mapa de onde eles estão no projeto.',
    'tour.findFiles.statusTitle': 'Como foi',
    'tour.findFiles.statusText': 'O andamento durante a busca e, no fim, quantas ocorrências em quantos arquivos.',
    'tour.findFiles.resultsTitle': 'Os resultados',
    'tour.findFiles.resultsText': 'Clique num arquivo para mostrar ou esconder as linhas. Clique numa linha para abrir o arquivo ali.',
  },
};
/// **collab_i18n_end**
