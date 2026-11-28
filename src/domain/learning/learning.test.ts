import { describe, expect, it } from 'vitest';
import { completeLesson, evaluateAssertions, evaluateGate, evaluateStage, parseProgress, validLesson } from './index';
import type { Lesson } from './index';
const lesson: Lesson = { id:'repair',version:1,title:'Repair',objective:'Learn',hint:'Trace',prerequisites:[], roles:[{id:'control',partId:'s',model:{id:'switch',version:1}},{id:'load',partId:'r',model:{id:'resistor',version:1}}], scenarios:[{id:'open',edits:[{role:'control',parameter:'closed',value:0}]},{id:'closed',edits:[{role:'control',parameter:'closed',value:1}]}],activities:[
  {kind:'prediction',id:'p',prompt:'Predict',correct:'same',choices:[{id:'same',label:'Same'},{id:'other',label:'Other'}]},
  {kind:'observe',id:'o',prompt:'Observe',assertions:[{scenario:'open',role:'load',quantity:'current',direction:'magnitude',min:0.00495,max:0.00505},{scenario:'closed',role:'load',quantity:'current',direction:'magnitude',min:0.00495,max:0.00505}]},
  {kind:'diagnosis',id:'d',prompt:'Diagnose',correct:'bypass',choices:[{id:'bypass',label:'Bypass'},{id:'other',label:'Other'}]},
  {kind:'repair',id:'r',prompt:'Repair',assertions:[{scenario:'open',role:'load',quantity:'current',direction:'magnitude',min:0,max:0.000001},{scenario:'closed',role:'load',quantity:'current',direction:'magnitude',min:0.00495,max:0.00505}]},
]};
describe('learning gate', () => {
  const evidence = { open:{load:0.005}, closed:{load:0.005} };
  const repair = { open:{load:0}, closed:{load:0.005} };
  it('requires committed answers and both valid evidence sets', () => {
    expect(validLesson(lesson)).toBe(true);
    expect(evaluateGate(lesson, {prediction:null,diagnosis:null}, evidence, repair)).toBe('not-met');
    expect(evaluateGate(lesson, {prediction:'wrong',diagnosis:'bypass'}, evidence, repair)).toBe('not-met');
    expect(evaluateGate(lesson, {prediction:'same',diagnosis:'bypass'}, evidence, evidence)).toBe('not-met');
    expect(evaluateGate(lesson, {prediction:'same',diagnosis:'bypass'}, {open:{},closed:{load:0.005}}, repair)).toBe('unavailable');
    expect(evaluateGate(lesson, {prediction:'same',diagnosis:'bypass'}, evidence, repair)).toBe('met');
    expect(evaluateGate(lesson, {prediction:'same',diagnosis:'bypass'}, {open:{load:-0.005},closed:{load:-0.005}}, {open:{load:0},closed:{load:-0.005}})).toBe('met');
    const signed: Lesson = {...lesson, activities:lesson.activities.map(activity => activity.kind === 'repair' ? {...activity, assertions:activity.assertions.map(assertion => ({...assertion,direction:'signed' as const}))} : activity)};
    expect(evaluateGate(signed, {prediction:'same',diagnosis:'bypass'}, evidence, {open:{load:0},closed:{load:-0.005}})).toBe('not-met');
    expect(validLesson({...lesson,scenarios:[...lesson.scenarios,lesson.scenarios[0]!] })).toBe(false);
    expect(validLesson({...lesson, activities:[{kind:'instruction',id:'intro',prompt:'Read this'}, ...lesson.activities]})).toBe(true);
  });
  it('restores only valid, version-specific completions', () => {
    expect(parseProgress('{bad')).toEqual({schemaVersion:1,completed:[]});
    const progress = completeLesson({schemaVersion:1,completed:[]},lesson);
    expect(parseProgress(JSON.stringify(progress)).completed).toEqual([{id:'repair',version:1}]);
    expect(progress.completed.some(item => item.id === 'repair' && item.version === 2)).toBe(false);
  });
  it('supports observation-only lessons and evaluates stage prerequisites and gate evidence', () => {
    const observation = {...lesson, id:'observe-only', activities:[{kind:'instruction' as const,id:'intro',prompt:'Look'}, lesson.activities[1]!, {kind:'instruction' as const,id:'after',prompt:'Done'}]};
    expect(validLesson(observation)).toBe(true);
    const repairActivity = lesson.activities.find(activity => activity.kind === 'repair')!;
    if (repairActivity.kind !== 'repair') throw Error('fixture');
    const stage = {id:'stage',version:1,lessons:[{id:'earlier',version:2}],gate:{id:lesson.id,version:lesson.version},transfer:repairActivity.assertions};
    const correct = {prediction:'same',diagnosis:'bypass'};
    const fault = {phase:'fault' as const,revision:1, evidence}, fixed = {phase:'repair' as const,revision:2, evidence:repair}, transferred = {phase:'transfer' as const,revision:3, evidence:repair};
    expect(evaluateStage({stage,progress:{schemaVersion:1,completed:[]},gate:lesson,attempt:correct,fault,repair:fixed,transfer:transferred,currentRevision:3})).toBe('not-met');
    const progress = {schemaVersion:1 as const,completed:[{id:'earlier',version:2}]};
    const request = {stage,progress,gate:lesson,attempt:correct,fault,repair:fixed,transfer:transferred,currentRevision:3};
    expect(evaluateStage(request)).toBe('met');
    expect(evaluateStage({...request,transfer:undefined})).toBe('unavailable');
    expect(evaluateStage({...request,transfer:{...transferred,revision:2},currentRevision:2})).toBe('unavailable');
    expect(evaluateStage({...request,currentRevision:4})).toBe('unavailable');
    expect(evaluateStage({...request,transfer:{phase:'transfer',revision:3,evidence:{open:{},closed:{load:0.005}}}})).toBe('unavailable');
    expect(evaluateStage({...request,transfer:{phase:'transfer',revision:3,evidence:{open:{load:0},closed:{load:0}}}})).toBe('not-met');
    expect(evaluateStage({...request,transfer:{phase:'transfer',revision:3,evidence:{open:{load:0},closed:{load:-0.005}}}})).toBe('met');
    expect(evaluateStage({...request,gate:{...lesson,version:2}})).toBe('unavailable');
    const second = {...stage,id:'other-stage',gate:{id:'other-gate',version:1}};
    expect(evaluateStage({...request,stage:second,gate:{...lesson,id:'other-gate'}})).toBe('met');
    const observed = lesson.activities.find(activity => activity.kind === 'observe')!;
    if (observed.kind !== 'observe') throw Error('fixture');
    expect(evaluateAssertions(observed.assertions,{open:{load:0},closed:{load:0.005}})).toBe('not-met');
    expect(evaluateAssertions(observed.assertions,{open:{},closed:{load:0.005}})).toBe('unavailable');
  });
});
