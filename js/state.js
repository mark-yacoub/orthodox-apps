/**
 * OrthodoxApps — Encapsulated Application State
 */

export const DEVHUB_SECTION_ID = 'developer-hub';

export const sectionIdFor = category =>
  (category.kind === 'devhub' ? DEVHUB_SECTION_ID : `category-${category.id}`);

const state = {
  allResources: [],
  activeTradition: 'all',
  clientOS: 'desktop',
  categories: [],
  devhub: null,
  sectionIds: [],
  traditionModel: null
};

export function getAllResources() {
  return state.allResources;
}

export function setAllResources(resources) {
  state.allResources = resources;
}

export function getActiveTradition() {
  return state.activeTradition;
}

export function setActiveTradition(traditionId) {
  state.activeTradition = traditionId;
}

export function getClientOS() {
  return state.clientOS;
}

export function setClientOS(os) {
  state.clientOS = os;
}

export function getCategories() {
  return state.categories;
}

export function getDevhub() {
  return state.devhub;
}

export function getSectionIds() {
  return state.sectionIds;
}

export function setCategoryModel({ categories, devhub, sectionIds }) {
  state.categories = categories;
  state.devhub = devhub;
  state.sectionIds = sectionIds;
}

export function getTraditionModel() {
  return state.traditionModel;
}

export function setTraditionModel(model) {
  state.traditionModel = model;
}
