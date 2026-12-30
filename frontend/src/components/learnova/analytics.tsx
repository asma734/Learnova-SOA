import {motion} from 'framer-motion';
import {useEffect,useState} from 'react';
import {BookOpen,CheckCircle2,Clock,Target} from 'lucide-react';
import {useDemo} from '@/context/demo';
export function Counter({value}:{value:number}){const[n,setN]=useState(0);useEffect(()=>{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setN(value);return;}const start=performance.now();let frame=0;function tick(now:number){const ratio=Math.min((now-start)/650,1);setN(Math.round(value*ratio));if(ratio<1)frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame)},[value]);return <>{n}</>}
export function Stats({admin=false}:{admin?:boolean}){const d=useDemo();const mine=d.courses.filter(c=>d.enrolled.includes(c.id));const finished=mine.filter(c=>d.progress(c)===100).length;const minutes=mine.reduce((sum,c)=>sum+c.lessons.filter(l=>d.completed[c.id]?.includes(l.id)).reduce((m,l)=>m+l.minutes,0),0);const scores=Object.values(d.scores);const vals=admin?[['Sample students',5,BookOpen,'Illustrative learner profiles'],['Courses in library',d.courses.length,CheckCircle2,'Across five categories'],['Demo enrollments',12,Clock,'Illustrative enrollment records'],['Completed courses',7,Target,'Illustrative completion records']]:[['Enrolled courses',mine.length,BookOpen,'New possibilities ahead'],['Completed courses',finished,CheckCircle2,'Look how far you’ve come'],['Learning minutes',minutes,Clock,'A little progress every day'],['Average quiz score',scores.length?Math.round(scores.reduce((s,n)=>s+n,0)/scores.length):0,Target,'Your knowledge in action']];return <div className="stats-grid">{vals.map(([label,val,Icon,note])=>{const I=Icon as typeof BookOpen;return <motion.div className="stat-card" key={String(label)} initial={{opacity:0,y:15}} animate={{opacity:1,y:0}}><div className="stat-card-top"><span>{String(label)}</span><I size={18}/></div><strong><Counter value={Number(val)}/>{label==='Average quiz score'?'%':''}</strong><p>{String(note)}</p></motion.div>})}</div>}
export function ActivityChart(){
 const d=useDemo();
 const courses=d.courses.filter(c=>d.enrolled.includes(c.id));
 return <div className="learning-distribution">{courses.length?courses.map(c=>
   <div className="distribution-row" key={c.id}><div><span>{c.title}</span><b>{d.progress(c)}%</b></div>
     <div className="distribution-track" role="progressbar" aria-label={c.title} aria-valuenow={d.progress(c)} aria-valuemin={0} aria-valuemax={100}>
       <motion.div initial={{width:0}} animate={{width:d.progress(c)+'%'}} transition={{duration:.5}}/>
     </div>
   </div>):<p>Enroll in a course to see your progress here.</p>}</div>;
}
export function Ring({value}:{value:number}){return <div className="ring-visual"><svg viewBox="0 0 160 160" fill="none" aria-hidden="true"><circle className="ring-base" cx="80" cy="80" r="69" strokeWidth="12"/><motion.circle className="ring-value" cx="80" cy="80" r="69" strokeWidth="12" strokeDasharray="433.54" initial={{strokeDashoffset:433.54}} animate={{strokeDashoffset:433.54*(1-value/100)}} transition={{duration:1}}/></svg><strong><Counter value={value}/>%</strong></div>}
