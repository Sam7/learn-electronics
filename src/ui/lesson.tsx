import { useState } from 'react';
import type { Choice, Lesson, Observation } from '../domain/learning';
interface Props {
  lesson: Lesson; prediction: string | null; diagnosis: string | null; observation: Observation | null;
  status: string; busy: boolean; complete: boolean; hint: boolean; transfer?: boolean;
  onPrediction(value: string): void; onObserve(): void; onDiagnosis(value: string): void; onAssess(): void; onHint(): void; onRetry(): void;
}
function Choices({ label, choices, onCommit }: { label: string; choices: readonly Choice[]; onCommit(value: string): void }) {
  const [value, setValue] = useState('');
  return <fieldset><legend>{label}</legend>{choices.map(choice => <label key={choice.id} style={{ display:'block' }}><input type="radio" name={label} value={choice.id} checked={value === choice.id} onChange={() => setValue(choice.id)} /> {choice.label}</label>)}<button disabled={!value} onClick={() => onCommit(value)}>Commit answer</button></fieldset>;
}
export function LessonStep(props: Props) {
  const { lesson } = props;
  return <section className="shell" aria-label="Learning activity"><h1>{lesson.title}</h1><p>{lesson.objective}</p>
    {lesson.activities.map(activity => {
      const index = lesson.activities.indexOf(activity);
      const ready = lesson.activities.slice(0, index).every(previous => previous.kind === 'instruction' || (previous.kind === 'prediction' ? !!props.prediction : previous.kind === 'observe' ? props.observation?.status === 'met' : previous.kind === 'diagnosis' ? !!props.diagnosis : props.complete));
      if (!ready) return null;
      if (activity.kind === 'instruction') return <p key={activity.id}>{activity.prompt}</p>;
      if (activity.kind === 'prediction') return <div key={activity.id}>{props.prediction ? <p>Prediction committed: {activity.choices.find(c => c.id === props.prediction)?.label}</p> : <Choices label={activity.prompt} choices={activity.choices} onCommit={props.onPrediction} />}</div>;
      if (activity.kind === 'observe') return <div key={activity.id}><button disabled={props.busy || props.observation?.status === 'met'} onClick={props.onObserve}>{activity.prompt}</button>{props.observation?.status === 'met' && <p>Current into the first named terminal: {activity.assertions.map(a => { const value = props.observation?.status === 'met' ? props.observation.evidence[a.scenario]?.[a.role] : undefined; return `${a.scenario} ${value === undefined ? 'unavailable' : `${Number((value * 1000).toPrecision(5))} mA`}`; }).join('; ')}.</p>}</div>;
      if (activity.kind === 'diagnosis') return <div key={activity.id}>{props.diagnosis ? <p>Diagnosis committed: {activity.choices.find(c => c.id === props.diagnosis)?.label}</p> : <Choices label={activity.prompt} choices={activity.choices} onCommit={props.onDiagnosis} />}</div>;
      return <div key={activity.id}><p>{props.transfer ? 'Complete this different circuit, then check both switch states.' : activity.prompt}</p><button disabled={props.busy} onClick={props.onAssess}>{props.transfer ? 'Check transfer' : 'Check repair'}</button></div>;
    })}
    <button onClick={props.onHint}>Show hint</button>{props.hint && <p>{lesson.hint}</p>}<button onClick={props.onRetry}>Restart activity</button>
    <p role="status">{props.status}</p>{props.complete && <p>{lesson.title} complete.</p>}
  </section>;
}
