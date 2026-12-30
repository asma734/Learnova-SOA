import {createFileRoute,Link} from '@tanstack/react-router';
import {useEffect,useState} from 'react';
import {CheckCircle2,Circle,Clock,ArrowRight,ArrowLeft,BookOpen,Lightbulb,LoaderCircle,RefreshCw,WifiOff} from 'lucide-react';
import {motion} from 'framer-motion';
import {useDemo} from '@/context/demo';
import {Page,Logo,Progress,RequireAuth,metadata} from '@/components/learnova/common';
import {LessonClassroom,parseClassroom} from '@/components/learnova/lesson-classroom';
import {apiError,progressService,type ProgressView} from '@/services/api';
import {toast} from 'sonner';

export const Route=createFileRoute('/learn/$courseId/$lessonId')({head:()=>metadata('One lesson closer'),component:()=><RequireAuth><Lesson/></RequireAuth>});

function Lesson(){
  const{courseId,lessonId}=Route.useParams();
  const d=useDemo();
  const[note,setNote]=useState('');
  const[outlineOpen,setOutlineOpen]=useState(false);
  const[remote,setRemote]=useState<ProgressView|null>(null);
  const[loading,setLoading]=useState(true);
  const[saving,setSaving]=useState(false);
  const[error,setError]=useState('');
  const c=d.courses.find(course=>course.id===courseId);
  const l=c?.lessons.find(lesson=>lesson.id===lessonId);
  const index=c?.lessons.findIndex(value=>value.id===lessonId)??-1;
  const sync=(value:ProgressView)=>{setRemote(value);d.replaceCompleted(courseId,value.completedLessons.flatMap(number=>c?.lessons[number-1]?[c.lessons[number-1]!.id]:[]));if(value.quizScore!==null)d.setScore(courseId,value.quizScore);};
  const loadProgress=async()=>{if(!c)return;setLoading(true);setError('');try{sync(await progressService.ensure(courseId,c.lessons.length));}catch(e){setError(apiError(e));}finally{setLoading(false);}};
  useEffect(()=>{
    setRemote(null);setError('');
    if(d.loading)return;
    if(!c||!d.enrolled.includes(courseId)){setLoading(false);return;}
    void loadProgress();
  },[courseId,c?.lessons.length,d.loading,d.enrolled,d.studentId]);
  if(d.loading)return <Page><p>Loading course…</p></Page>;
  if(!c||!l)return <Page className="missing"><h1>Lesson not found</h1><p>The course or lesson may have been removed from the library.</p><Link to="/my-learning" className="btn primary">Back to my learning</Link></Page>;
  const previous=c.lessons[index-1];
  const next=c.lessons[index+1];
  const completed=remote?.completedLessons.includes(index+1)??d.completed[c.id]?.includes(l.id)??false;
  const percentage=remote?.percentage??d.progress(c);
  const enrolled=d.enrolled.includes(c.id);
  const classroom=parseClassroom(l.content);
  const markComplete=async()=>{setSaving(true);setError('');try{sync((await progressService.completeLesson(courseId,index+1)).data);toast.success('Lesson completed — your progress is saved.');}catch(e){setError(apiError(e));toast.error('Progress could not be saved.');}finally{setSaving(false);}};
  return <div className="lesson-shell">
    <header className="lesson-topbar"><div><Logo/><Link to="/my-learning" className="text-link">← My learning</Link></div><div className="lesson-progress-summary"><span>{percentage}% complete</span><Progress value={percentage}/></div></header>
    <div className="lesson-grid">
      <aside className={`lesson-sidebar ${outlineOpen?"outline-open":""}`}><span className="eyebrow">YOUR LEARNING JOURNEY</span><h3>{c.title}</h3><button className="outline-toggle btn outline small" aria-expanded={outlineOpen} onClick={()=>setOutlineOpen(!outlineOpen)}>{outlineOpen?"Hide lessons":"Show lessons"}</button>
        {c.lessons.map((lesson,i)=>{const isDone=remote?.completedLessons.includes(i+1)??d.completed[c.id]?.includes(lesson.id)??false;return <Link className={lesson.id===lessonId?'current':''} key={lesson.id} to="/learn/$courseId/$lessonId" params={{courseId:c.id,lessonId:lesson.id}}><span className="lesson-status">{isDone?<CheckCircle2 size={16}/>:<Circle size={16}/>}</span><span>{i+1}. {lesson.title}<small>{lesson.minutes} min</small></span></Link>;})}
        <Link to="/quiz/$courseId" params={{courseId:c.id}}><BookOpen size={16}/><span>Final knowledge check<small>{c.questions.length} questions · 70% to pass</small></span></Link>
      </aside>
      <Page className="lesson-main" key={`${c.id}-${l.id}`}><span className="eyebrow">LESSON {index+1} OF {c.lessons.length}</span><h1>{l.title}</h1><div className="lesson-meta"><span><Clock size={14}/>{l.minutes} minute lesson</span><span><BookOpen size={14}/>Guided reading & practice</span></div>
        {loading?<div className="panel service-state"><LoaderCircle className="spin"/><p>Loading your progress…</p></div>:error?<div className="panel service-state error-state"><WifiOff/><div><h3>Progress service unavailable</h3><p>{error}</p><button className="btn outline small" onClick={()=>void loadProgress()}><RefreshCw size={15}/>Retry</button></div></div>:!enrolled?<div className="panel"><h3>Start this chapter</h3><p>Enroll in this course to unlock the lesson experience.</p><button className="btn primary" onClick={()=>{void d.enroll(c.id).then(()=>toast.success('Enrollment saved.')).catch(()=>toast.error('Enrollment could not be saved.'));}}>Enroll in course</button></div>:<>
          {classroom?<LessonClassroom key={l.id} lesson={classroom}/>:<>
            <div className="reading-card">{l.content.split('\n\n').map((text,i)=><p key={i}>{text}</p>)}</div>
            <div className="practice-note"><h3><Lightbulb size={17} className="inline mr-2"/>Make it your own</h3><p>Take a moment to reflect. What is one idea you want to try?</p><textarea aria-label="Lesson reflection" rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="A little note to your future self…"/><span className="small-note">Private scratchpad · Not saved to the progress service</span></div>
          </>}
          {completed&&<motion.div className="completed-callout" initial={{opacity:0,scale:.96}} animate={{opacity:1,scale:1}}><CheckCircle2 size={22}/>One lesson closer. Your progress is recorded.</motion.div>}
          <div className="lesson-actions">{previous?<Link className="btn outline" to="/learn/$courseId/$lessonId" params={{courseId:c.id,lessonId:previous.id}}><ArrowLeft size={15}/>Previous lesson</Link>:<Link to="/courses/$courseId" params={{courseId:c.id}} className="btn outline">Course overview</Link>}<button className="btn primary" disabled={completed||saving} onClick={()=>void markComplete()}>{saving?<LoaderCircle className="spin" size={16}/>:<CheckCircle2 size={16}/>} {completed?'Lesson completed':'Mark as completed'}</button>{next?<Link className="btn subtle" to="/learn/$courseId/$lessonId" params={{courseId:c.id,lessonId:next.id}}>Next lesson <ArrowRight size={15}/></Link>:<Link className="btn subtle" to="/quiz/$courseId" params={{courseId:c.id}}>Take the quiz <ArrowRight size={15}/></Link>}</div>
        </>}
      </Page>
    </div>
  </div>;
}
