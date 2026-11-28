import type { SavedBoard } from '../domain/circuit';
import type { Assertion, Lesson, Stage } from '../domain/learning';
const current = (scenario: string, min: number, max: number): Assertion => ({ scenario, role: 'load', quantity: 'current', direction: 'magnitude', min, max });
export const rehearsal: Lesson = {
  id: 'switch-repair-rehearsal', version: 1, title: 'Investigate a switch', prerequisites: [{id:'observe-loop',version:1}],
  objective: 'Predict, investigate and repair a switch that does not control its circuit.',
  hint: 'Trace all connections between the two sides of the switch.',
  roles: [{ id:'control', partId:'switch-1', model:{id:'ideal-switch',version:1} }, { id:'load', partId:'resistor-1', model:{id:'ideal-r',version:1} }],
  scenarios: [{ id:'open', edits:[{ role:'control', parameter:'closed', value:0 }] }, { id:'closed', edits:[{ role:'control', parameter:'closed', value:1 }] }],
  activities: [
    {kind:'prediction', id:'predict', prompt:'What happens to the resistor current when the switch opens?', correct:'same', choices:[{id:'zero',label:'It falls to zero'},{id:'same',label:'It stays about the same'},{id:'unknown',label:'I am not sure'}]},
    {kind:'observe', id:'observe', prompt:'Observe both switch states', assertions:[current('open',0.00495,0.00505),current('closed',0.00495,0.00505)]},
    {kind:'diagnosis', id:'diagnose', prompt:'What best explains the observations?', correct:'bypass', choices:[{id:'bypass',label:'A connection bypasses the switch'},{id:'open',label:'The resistor is disconnected'},{id:'unknown',label:'I am not sure'}]},
    {kind:'repair', id:'repair', prompt:'Repair the circuit, then check both switch states.', assertions:[current('open',0,0.000001),current('closed',0.00495,0.00505)]},
  ],
};
export const observation: Lesson = {
  id:'observe-loop', version:1, title:'Observe a closed loop', objective:'Inspect current in a complete circuit.', prerequisites:[], hint:'A closed loop has a path through the resistor.',
  roles:[{id:'load',partId:'load',model:{id:'ideal-r',version:1}}], scenarios:[{id:'closed',edits:[]}],
  activities:[{kind:'instruction',id:'intro',prompt:'Observe the current in this closed circuit.'},{kind:'observe',id:'observe',prompt:'Observe the circuit',assertions:[current('closed',0.00495,0.00505)]},{kind:'instruction',id:'after',prompt:'The simulated current is 5 mA.'}],
};
const loopParts: SavedBoard['parts'] = [
  {id:'battery-1',definition:{id:'battery',version:1},model:{id:'ideal-vdc',version:1},terminals:{positive:'A1',negative:'A3'},parameters:{voltageVolts:5}},
  {id:'resistor-1',definition:{id:'resistor',version:1},model:{id:'ideal-r',version:1},terminals:{a:'B5',b:'B3'},parameters:{resistanceOhms:1000}},
  {id:'switch-1',definition:{id:'switch',version:1},model:{id:'ideal-switch',version:1},terminals:{a:'C1',b:'C5'},parameters:{closed:1}},
];
export const rehearsalFixture: SavedBoard = {schemaVersion:1,layout:{id:'breadboard-10',version:1},parts:loopParts,jumpers:[{from:'D3',to:'N1'},{from:'D1',to:'D5'}],reference:'N2'};
export const observationFixture: SavedBoard = {schemaVersion:1,layout:{id:'breadboard-10',version:1},parts:[
  {id:'supply',definition:{id:'battery',version:1},model:{id:'ideal-vdc',version:1},terminals:{positive:'A7',negative:'A9'},parameters:{voltageVolts:5}},
  {id:'load',definition:{id:'resistor',version:1},model:{id:'ideal-r',version:1},terminals:{a:'B7',b:'B9'},parameters:{resistanceOhms:1000}},
],jumpers:[],reference:'C9'};
export const transferFixture: SavedBoard = {schemaVersion:1,layout:{id:'breadboard-10',version:1},parts:[
  {id:'battery-1',definition:{id:'battery',version:1},model:{id:'ideal-vdc',version:1},terminals:{positive:'A6',negative:'A10'},parameters:{voltageVolts:5}},
  {id:'resistor-1',definition:{id:'resistor',version:1},model:{id:'ideal-r',version:1},terminals:{a:'F8',b:'F10'},parameters:{resistanceOhms:1000}},
  {id:'switch-1',definition:{id:'switch',version:1},model:{id:'ideal-switch',version:1},terminals:{a:'C6',b:'C8'},parameters:{closed:1}},
],jumpers:[{from:'D10',to:'H10'}],reference:'B10'};
export const rehearsalStage: Stage = {id:'switch-repair-stage',version:1,lessons:[{id:observation.id,version:observation.version}],gate:{id:rehearsal.id,version:rehearsal.version},transfer:[current('open',0,0.000001),current('closed',0.00495,0.00505)]};
export const lessons: readonly {readonly lesson: Lesson; readonly fixture: SavedBoard; readonly stage?: {readonly definition: Stage; readonly fixture: SavedBoard}}[] = [
  {lesson:observation,fixture:observationFixture},
  {lesson:rehearsal,fixture:rehearsalFixture,stage:{definition:rehearsalStage,fixture:transferFixture}},
];
