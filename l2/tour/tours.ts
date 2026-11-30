/// <mls fileReference="_100555_/l2/tour/tours.ts" enhancement="_blank" />
// The guided tours of this project's Studio panels, as data for the common engine (102027 l2/tour). Each step points
// at an element by a `data-tour` mark the panels carry, so the tour follows the layout instead of positions; the
// words live in tourMessages.ts, next to this file. Ids carry the project prefix: one browser record is shared by the
// tours of every project.

import type { TourDef } from '/_102027_/l2/tour/tourCore.js';
import { TOUR_MESSAGES } from '/_100555_/l2/tour/tourMessages.js';

/** The Find in Files plugin (l6): what to search, where, the file types, the view, the results. */
export const FIND_FILES_TOUR: TourDef = {
  id: '100555-findFiles',
  version: 1,
  messages: TOUR_MESSAGES,
  welcome: {
    kickerKey: 'tour.findFiles.kicker',
    titleKey: 'tour.findFiles.welcomeTitle',
    lineKeys: ['tour.findFiles.welcome1', 'tour.findFiles.welcome2', 'tour.findFiles.welcome3'],
  },
  steps: [
    { anchor: '[data-tour="findfiles-query"]', titleKey: 'tour.findFiles.queryTitle', textKey: 'tour.findFiles.queryText' },
    { anchor: '[data-tour="findfiles-project"]', titleKey: 'tour.findFiles.projectTitle', textKey: 'tour.findFiles.projectText' },
    { anchor: '[data-tour="findfiles-search"]', titleKey: 'tour.findFiles.searchTitle', textKey: 'tour.findFiles.searchText' },
    { anchor: '[data-tour="findfiles-types"]', titleKey: 'tour.findFiles.typesTitle', textKey: 'tour.findFiles.typesText' },
    { anchor: '[data-tour="findfiles-view"]', titleKey: 'tour.findFiles.viewTitle', textKey: 'tour.findFiles.viewText' },
    { anchor: '[data-tour="findfiles-status"]', titleKey: 'tour.findFiles.statusTitle', textKey: 'tour.findFiles.statusText' },
    { anchor: '[data-tour="findfiles-results"]', titleKey: 'tour.findFiles.resultsTitle', textKey: 'tour.findFiles.resultsText' },
  ],
};
