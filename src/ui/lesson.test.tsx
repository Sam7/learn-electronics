import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { Lesson } from '../domain/learning';
import { LessonStep } from './index';
it('does not expose observations or diagnosis before prediction is committed', () => {
  const lesson: Lesson = { id:'l',version:1,title:'Test',objective:'Think',prerequisites:[],hint:'Trace',roles:[],scenarios:[],activities:[{kind:'prediction',id:'p',prompt:'Predict',correct:'a',choices:[{id:'a',label:'A'}]},{kind:'observe',id:'o',prompt:'Observe',assertions:[]},{kind:'diagnosis',id:'d',prompt:'Diagnose',correct:'b',choices:[{id:'b',label:'secret diagnosis'}]},{kind:'repair',id:'r',prompt:'Repair',assertions:[]}] };
  const markup = renderToStaticMarkup(<LessonStep lesson={lesson} prediction={null} diagnosis={null} observation={null} status="" busy={false} complete={false} hint={false} onPrediction={() => {}} onObserve={() => {}} onDiagnosis={() => {}} onAssess={() => {}} onHint={() => {}} onRetry={() => {}} />);
  expect(markup).not.toContain('secret diagnosis'); expect(markup).not.toContain('mA'); expect(markup).not.toContain('Observe');
});
it('renders introductory instructions in the authored order before the prediction', () => {
  const lesson = { id:'l',version:1,title:'Test',objective:'Think',prerequisites:[],hint:'Trace',roles:[],scenarios:[],activities:[{kind:'instruction',id:'intro',prompt:'First read this'},{kind:'prediction',id:'p',prompt:'Predict now',correct:'a',choices:[{id:'a',label:'A'}]},{kind:'observe',id:'o',prompt:'Observe',assertions:[]},{kind:'diagnosis',id:'d',prompt:'Diagnose',correct:'b',choices:[{id:'b',label:'B'}]},{kind:'repair',id:'r',prompt:'Repair',assertions:[]}] } as unknown as Lesson;
  const markup = renderToStaticMarkup(<LessonStep lesson={lesson} prediction={null} diagnosis={null} observation={null} status="" busy={false} complete={false} hint={false} onPrediction={() => {}} onObserve={() => {}} onDiagnosis={() => {}} onAssess={() => {}} onHint={() => {}} onRetry={() => {}} />);
  expect(markup.indexOf('First read this')).toBeGreaterThan(-1);
  expect(markup.indexOf('First read this')).toBeLessThan(markup.indexOf('Predict now'));
});
it('renders an observation-only activity and trailing instruction after observing', () => {
  const lesson = {id:'o',version:1,title:'Observe',objective:'Look',prerequisites:[],hint:'Look',roles:[],scenarios:[],activities:[{kind:'instruction',id:'intro',prompt:'Look first'},{kind:'observe',id:'measure',prompt:'Observe now',assertions:[]},{kind:'instruction',id:'end',prompt:'Looked'}]} as unknown as Lesson;
  const props = {lesson,prediction:null,diagnosis:null,status:'',busy:false,complete:false,hint:false,onPrediction:()=>{},onObserve:()=>{},onDiagnosis:()=>{},onAssess:()=>{},onHint:()=>{},onRetry:()=>{}};
  const initial = renderToStaticMarkup(<LessonStep {...props} observation={null}/>);
  expect(initial).toContain('Observe now'); expect(initial).not.toContain('Looked');
  const observed = renderToStaticMarkup(<LessonStep {...props} observation={{status:'met',evidence:{}}}/>);
  expect(observed).toContain('Looked');
  for (const status of ['not-met','unavailable'] as const) {
    const rejected = renderToStaticMarkup(<LessonStep {...props} observation={{status}}/>);
    expect(rejected).not.toContain('Looked');
  }
});
