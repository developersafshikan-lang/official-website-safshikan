// Presentation options for civilian applications. These are enquiry selections,
// not certified compatibility or performance claims. Catalogue specs stay intact.
export const CONFIGURATOR_CATEGORIES = [
  { id: 'all', name: 'All platforms', icon: 'grid' },
  { id: 'inspection', name: 'Inspection', icon: 'scan' },
  { id: 'agriculture', name: 'Agriculture', icon: 'leaf' },
  { id: 'industry', name: 'Industry', icon: 'building' },
  { id: 'response', name: 'Rescue & response', icon: 'life' },
];

export const CONFIGURATOR_PROFILES = [
  { id: 'sentinel-vigilance', category: 'inspection', shortName: 'Sentinel Vigilance Pro', image: '/assets/banner-three/2-image.png', code: 'SV / 01', role: 'Inspection & situational awareness', kit: 'inspection', specs: [['Payload', 'payload'], ['Reach', 'range'], ['Flight time', 'endurance']] },
  { id: 'building-cleaning', category: 'industry', shortName: 'Building Cleaning', image: '/assets/banner-industry/building-cleaning.png', code: 'BC / 02', role: 'Facades & elevated surfaces', kit: 'cleaning', specs: [['Water supply', 'waterSupply'], ['Working height', 'workingHeight'], ['Power options', 'powerOptions']] },
  { id: 'heavy-lifting', category: 'industry', shortName: 'Heavy Lifting', image: '/assets/banner-industry/heavy-lifting-v2.png', code: 'HL / 03', role: 'Cargo & worksite logistics', kit: 'cargo', specs: [['Cargo capacity', 'cargoCapacity'], ['Cargo interface', 'cargoInterface'], ['Flight time', 'flightDuration']] },
  { id: 'water-rescue', category: 'response', shortName: 'Water Rescue', image: '/assets/banner-industry/water-rescue-v2.png', code: 'WR / 04', role: 'Flotation aid & search support', kit: 'rescue', specs: [['Rescue payload', 'rescuePayload'], ['Flight time', 'flightDuration'], ['Navigation', 'navigation']] },
  { id: 'fire-extinguisher', category: 'response', shortName: 'Fire Extinguisher', image: '/assets/banner-industry/fire-extinguisher.png', code: 'FR / 05', role: 'Elevated fire-response support', kit: 'fire', specs: [['Role', 'operationalRole'], ['Delivery equipment', 'deliveryEquipment'], ['Observation', 'observation']] },
  { id: 'agron-10l', category: 'agriculture', shortName: 'AGRON 10L', image: '/assets/flight-cutout-10l.png', code: 'AG / 06', role: 'Precision crop spraying', kit: 'agriculture', specs: [['Tank', 'payload'], ['Spray flow', 'flowRate'], ['Transmission', 'range']] },
  { id: 'agron-30l', category: 'agriculture', shortName: 'AGRON 30L', image: '/assets/flight-cutout-30l.png', code: 'AG / 07', role: 'Farm & orchard operations', kit: 'agriculture', specs: [['Tank', 'payload'], ['Spray flow', 'flowRate'], ['Transmission', 'range']] },
  { id: 'agron-50l', category: 'agriculture', shortName: 'AGRON 50L', image: '/assets/flight-cutout-50l.png', code: 'AG / 08', role: 'Large-acreage agriculture', kit: 'agriculture', specs: [['Tank', 'payload'], ['Spray flow', 'flowRate'], ['Transmission', 'range']] },
];

const equipment = {
  camera: { label: 'Live camera', icon: 'camera', feature: 'Live-view camera', detail: 'Request an operator-view camera package for inspection and positioning.' },
  thermal: { label: 'Thermal camera', icon: 'thermal', feature: 'Thermal observation', detail: 'Request thermal observation for low-light inspection and search support.' },
  light: { label: 'Searchlight', icon: 'light', feature: 'Scene illumination', detail: 'Request a searchlight for illuminating the inspection or response area.' },
  speaker: { label: 'Loudspeaker', icon: 'speaker', feature: 'Public-address audio', detail: 'Request a loudspeaker for communicating with people on the ground.' },
  telemetry: { label: 'Telemetry', icon: 'signal', feature: 'Remote monitoring', detail: 'Request a telemetry package for operator visibility into the selected configuration.' },
  beacon: { label: 'Position beacon', icon: 'beacon', feature: 'Position visibility', detail: 'Request a visibility beacon; mounting and electrical integration need review.' },
  nozzle: { label: 'Spray lance', icon: 'spray', feature: 'Directed washing', detail: 'Request a directional cleaning lance matched to the surface and ground-water supply.' },
  hose: { label: 'Hose guide', icon: 'hose', feature: 'Managed hose routing', detail: 'Request a hose-routing arrangement for the specific building and work area.' },
  cargo: { label: 'Cargo carrier', icon: 'box', feature: 'Dedicated cargo handling', detail: 'Request an enclosed carrier sized for the cargo. Load rating is confirmed after engineering review.' },
  load: { label: 'Load monitor', icon: 'gauge', feature: 'Load feedback', detail: 'Request cargo load feedback for a supervised lifting configuration.' },
  flotation: { label: 'Flotation aid', icon: 'life', feature: 'Flotation-aid delivery', detail: 'Request an approved flotation aid and supervised release arrangement for rescue-team use.' },
  water: { label: 'Response line', icon: 'spray', feature: 'Hose-fed response support', detail: 'Request an aerial response line designed with the trained fire-response team for the site.' },
  crop: { label: 'Crop camera', icon: 'leaf', feature: 'Crop observation', detail: 'Request a crop-observation camera package; sensor and airframe integration require confirmation.' },
  survey: { label: 'Survey camera', icon: 'scan', feature: 'Field survey imagery', detail: 'Request a field-survey camera package appropriate to the agricultural workflow.' },
};

const kits = {
  inspection: ['camera', 'thermal', 'light', 'speaker', 'telemetry', 'beacon'],
  cleaning: ['camera', 'nozzle', 'light', 'hose', 'telemetry', 'beacon'],
  cargo: ['camera', 'cargo', 'light', 'load', 'telemetry', 'beacon'],
  rescue: ['camera', 'flotation', 'light', 'speaker', 'thermal', 'beacon'],
  fire: ['camera', 'thermal', 'light', 'water', 'telemetry', 'beacon'],
  agriculture: ['camera', 'crop', 'light', 'survey', 'telemetry', 'beacon'],
};

export function getEquipment(profile) {
  return (kits[profile.kit] || []).map(id => ({ id, ...equipment[id] }));
}

export const initialConfiguration = {
  category: 'all', droneId: CONFIGURATOR_PROFILES[0].id, selections: {},
};

export function configurationReducer(state, action) {
  if (action.type === 'category') {
    if (!CONFIGURATOR_CATEGORIES.some(category => category.id === action.id)) return state;
    const visible = CONFIGURATOR_PROFILES.filter(p => action.id === 'all' || p.category === action.id);
    return { ...state, category: action.id, droneId: visible.some(p => p.id === state.droneId) ? state.droneId : visible[0].id };
  }
  if (action.type === 'drone') {
    const profile = CONFIGURATOR_PROFILES.find(p => p.id === action.id);
    if (!profile) return state;
    return { ...state, droneId: action.id, category: state.category === 'all' ? 'all' : profile.category };
  }
  if (action.type === 'toggle') {
    const profile = CONFIGURATOR_PROFILES.find(p => p.id === state.droneId);
    if (!getEquipment(profile).some(item => item.id === action.id)) return state;
    const selected = state.selections[state.droneId] || [];
    const next = selected.includes(action.id) ? selected.filter(id => id !== action.id) : [...selected, action.id];
    return { ...state, selections: { ...state.selections, [state.droneId]: next } };
  }
  if (action.type === 'reset') return { ...state, selections: { ...state.selections, [state.droneId]: [] } };
  return state;
}

export function makeConfigurationSummary(profile, product, selected) {
  const choices = getEquipment(profile).filter(item => selected.includes(item.id));
  return [
    'SAFSHIKAN — CONFIGURATION ENQUIRY', '', `Platform: ${product.name}`, `Application: ${profile.role}`, '',
    'REQUESTED EQUIPMENT', ...(choices.length ? choices.map(item => `- ${item.label}: ${item.feature}`) : ['- Base platform; no additional equipment selected.']), '',
    'BASE CATALOGUE SPECIFICATIONS', ...profile.specs.map(([label, key]) => `${label}: ${product.specs[key] || 'To be confirmed'}`), '',
    'Equipment selections and visual positions are illustrative. Please confirm compatibility, final mounting, availability and tested performance for this configuration.',
    'Please provide a configuration review and quotation.', '', 'Contact: info@safshikan.com',
  ].join('\n');
}
