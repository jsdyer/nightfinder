import { locations } from './location-search.mjs?v=programs';

const names = {
  AB: 'Edmonton', BC: 'Victoria', MB: 'Winnipeg', NB: 'Fredericton', NL: "St. John's",
  NS: 'Halifax', NT: 'Yellowknife', NU: 'Iqaluit', ON: 'Toronto', PE: 'Charlottetown',
  QC: 'Québec', SK: 'Regina', YT: 'Whitehorse',
};
export const capitals = Object.fromEntries(Object.entries(names).map(([code, name]) => {
  const location = locations.find(site => site.name === name + ', ' + code);
  if (!location) throw new Error('Missing observing coordinates for ' + name);
  return [code, location];
}));
