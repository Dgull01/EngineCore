export const MAX_DEVICES = 16;
export const HOOD_LENGTH = 120;
const seed = [
  {id:'cafe-nozzle-1', kind:'nozzle', preset:'straight-down', x:null, notes:''},
  {id:'cafe-link-1', kind:'link', preset:'', x:44, notes:''}
];

export function visitDevices(state) {
  return (state?.systemBuilder?.devices ?? seed).map(row => ({...row}));
}

export function builderSummary(state) {
  const devices = visitDevices(state);
  const placed = devices.filter(device => device.x !== null).length;
  return {placed, unplaced:devices.length - placed, total:devices.length};
}
