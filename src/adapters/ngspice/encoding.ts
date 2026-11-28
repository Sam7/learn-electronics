import type { PreparedOperatingPoint } from '../../domain/circuit';

export interface EncodedCircuit {
  readonly netlist: string;
  readonly voltages: ReadonlyMap<string, string>;
  readonly currents: ReadonlyMap<string, string>;
}

/** Only internally generated SPICE identifiers and validated numeric values enter the netlist. */
export function encodeOperatingPoint(circuit: PreparedOperatingPoint, title: string): EncodedCircuit {
  if (!/^es[a-z0-9]+$/.test(title) || circuit.referenceNet === null || circuit.elements.length === 0) throw new Error('Circuit has no solvable operating point.');
  const nodes = new Map<string, string>([[circuit.referenceNet, '0']]);
  for (const net of circuit.activeNets) if (!nodes.has(net)) nodes.set(net, `n${nodes.size}`);
  const node = (net: string) => { const name = nodes.get(net); if (!name) throw new Error('Unknown projected net.'); return name; };
  const lines = [title]; const vectors: string[] = []; const voltages = new Map<string, string>(); const currents = new Map<string, string>();
  for (const [net, name] of nodes) if (name !== '0') { const vector = `v(${name})`; vectors.push(vector); voltages.set(net, vector); }
  circuit.elements.forEach((element, index) => {
    const number = index + 1; const first = node(element.terminals[0].net); const second = node(element.terminals[1].net);
    if (element.kind === 'resistor') {
      if (!Number.isFinite(element.resistanceOhms) || element.resistanceOhms <= 0) throw new Error('Invalid resistance.');
      lines.push(`R${number} ${first} ${second} ${element.resistanceOhms}`);
      vectors.push(`@r${number}[i]`); currents.set(element.partId, `i(@r${number}[i])`);
    } else if (element.kind === 'dc-voltage-source') {
      if (!Number.isFinite(element.voltageVolts)) throw new Error('Invalid source voltage.');
      lines.push(`V${number} ${first} ${second} DC ${element.voltageVolts}`);
      vectors.push(`i(v${number})`); currents.set(element.partId, `i(v${number})`);
    } else {
      const j = element.junction; const internal = `dnode${number}`;
      if (![j.saturationCurrentAmps, j.emissionCoefficient, j.seriesResistanceOhms, j.breakdownVoltageVolts, j.breakdownCurrentAmps].every(Number.isFinite) || j.saturationCurrentAmps <= 0 || j.emissionCoefficient <= 0 || j.seriesResistanceOhms < 0 || j.breakdownVoltageVolts <= 0 || j.breakdownCurrentAmps <= 0) throw new Error('Invalid diode model.');
      lines.push(`Vsense${number} ${first} ${internal} 0`, `D${number} ${internal} ${second} dm${number}`,
        `.model dm${number} D(IS=${j.saturationCurrentAmps} N=${j.emissionCoefficient} RS=${j.seriesResistanceOhms} BV=${j.breakdownVoltageVolts} IBV=${j.breakdownCurrentAmps})`);
      vectors.push(`i(vsense${number})`); currents.set(element.partId, `i(vsense${number})`);
    }
  });
  lines.push(`.save ${vectors.join(' ')}`, '.op', '.end', '');
  return { netlist: lines.join('\n'), voltages, currents };
}
