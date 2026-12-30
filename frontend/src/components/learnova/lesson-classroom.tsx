import { useState } from 'react';
import { z } from 'zod';

const questionSchema=z.object({
  prompt:z.string(), options:z.array(z.string()).min(2), correct:z.number().int().nonnegative(),
  explanation:z.string(),
}).refine(q=>q.correct<q.options.length);
const lessonSchema=z.object({
  format:z.literal('learnova.lesson.v1'), prerequisites:z.string(), objective:z.string(),
  introduction:z.string(), theory:z.string(), example:z.string(), code:z.string(),
  diagram:z.string(), practice:z.string(), solution:z.string(), challenge:z.string(),
  challengeSolution:z.string(), questions:z.array(questionSchema), pitfall:z.string(),
  summary:z.string(), video:z.object({id:z.string().regex(/^[A-Za-z0-9_-]{11}$/),
    title:z.string(), author:z.string(), url:z.string()}),
});
type ClassroomLesson=z.infer<typeof lessonSchema>;

export function parseClassroom(content:string):ClassroomLesson|null {
  try {
    const parsed=lessonSchema.safeParse(JSON.parse(content));
    return parsed.success?parsed.data:null;
  } catch {return null;}
}

const sections=[
  ['objectifs','Objectifs'],['video','Vidéo'],['cours','Cours'],['exemples','Exemples'],
  ['activites','Activités'],['resume','Résumé'],
];

function KnowledgeQuestion({question,index}:{question:ClassroomLesson['questions'][number];index:number}) {
  const [choice,setChoice]=useState<number|null>(null);
  return <fieldset className="classroom-question">
    <legend>{index+1}. {question.prompt}</legend>
    {question.options.map((option,i)=><button type="button" key={option}
      className={`classroom-option ${choice===i?(i===question.correct?'correct':'incorrect'):''}`}
      onClick={()=>setChoice(i)} aria-pressed={choice===i}>{option}</button>)}
    {choice!==null&&<p role="status" className={choice===question.correct?'answer-correct':'answer-incorrect'}>
      {choice===question.correct?'Bonne réponse.':'Réponse incorrecte.'} {question.explanation}
    </p>}
  </fieldset>;
}

export function LessonClassroom({lesson}:{lesson:ClassroomLesson}) {
  return <div className="classroom" lang="fr">
    <nav className="classroom-nav" aria-label="Sections de la leçon">
      {sections.map(([id,label])=><a key={id} href={`#${id}`}>{label}</a>)}
    </nav>
    <section id="objectifs" className="classroom-section">
      <h2>Objectifs et prérequis</h2>
      <p><strong>Objectif</strong> · {lesson.objective}</p>
      <p><strong>Prérequis</strong> · {lesson.prerequisites}</p>
    </section>
    <section id="video" className="classroom-section">
      <h2>Vidéo pédagogique</h2>
      <div className="classroom-video"><iframe
        src={`https://www.youtube-nocookie.com/embed/${lesson.video.id}`}
        title={lesson.video.title} loading="lazy" allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      /></div>
      <p>{lesson.video.title} · {lesson.video.author}</p>
      <a className="text-link" href={`https://www.youtube.com/watch?v=${lesson.video.id}`}
        target="_blank" rel="noreferrer">Voir sur YouTube</a>
    </section>
    <section id="cours" className="classroom-section">
      <h2>Cours théorique</h2>
      <h3>Introduction</h3><p>{lesson.introduction}</p>
      <h3>Approfondissement</h3><p>{lesson.theory}</p>
      <figure className="classroom-diagram"><figcaption>Schéma de synthèse</figcaption>{lesson.diagram}</figure>
    </section>
    <section id="exemples" className="classroom-section">
      <h2>Exemple pratique</h2><p>{lesson.example}</p>
      {lesson.code&&<pre><code>{lesson.code}</code></pre>}
    </section>
    <section id="activites" className="classroom-section">
      <h2>Activités et compréhension</h2>
      <h3>Exercice pratique</h3><p>{lesson.practice}</p>
      <details><summary>Voir la correction</summary><p>{lesson.solution}</p></details>
      {lesson.questions.map((q,i)=><KnowledgeQuestion key={q.prompt} question={q} index={i}/>)}
      <h3>Défi final</h3><p>{lesson.challenge}</p>
      <details><summary>Voir une piste de correction</summary><p>{lesson.challengeSolution}</p></details>
    </section>
    <section id="resume" className="classroom-section">
      <h2>Résumé</h2><p>{lesson.summary}</p>
      <h3>Erreur fréquente à éviter</h3><p>{lesson.pitfall}</p>
    </section>
  </div>;
}
