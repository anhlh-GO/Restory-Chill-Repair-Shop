// Shop tools are free loans. Use the same bit on the loose screw, in the
// housing, and on the driver that goes back to the bench.
export const drivers = [
  { label: 'Tua vít PH1', code: 'PH1', color: 0xffbc24, length: 1, bit: 'cross' },
  { label: 'Tua vít PH0', code: 'PH0', color: 0x2c92ef, length: 0.81, bit: 'small' },
  { label: 'Tua vít dẹt', code: 'SL', color: 0xeb5438, length: 1.08, bit: 'slot' },
  { label: 'Tua vít lục giác', code: 'H2', color: 0x16b38e, length: 0.93, bit: 'hex' },
] as const;
export function driverFor(device = '') {
  if (['camera', 'headphones', 'petegg', 'shaver', 'microscope'].includes(device)) return drivers[1];
  if (['lamp', 'clock', 'creamtypewriter', 'toytrain'].includes(device)) return drivers[2];
  if (['flashlight', 'robovac', 'gamingpc', 'mixingdesk'].includes(device)) return drivers[3];
  return drivers[0];
}
export const driverByName = (name: string) => drivers.find((d) => d.label === name);
