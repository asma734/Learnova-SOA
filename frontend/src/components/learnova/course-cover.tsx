import {useState} from 'react';
import type {Course} from '@/data/courses';
import development from '@/assets/illustrations/development.svg';
import design from '@/assets/illustrations/design.svg';
import data from '@/assets/illustrations/data.svg';
import business from '@/assets/illustrations/business.svg';
import photo from '@/assets/illustrations/photo.svg';

const illustrations:Record<string,string>={'Development':development,'Design':design,'Data & AI':data,'Business':business,'Photography':photo};
export function CourseCover({course}:{course:Course}) {
  const [failed,setFailed]=useState('');
  const fallback=illustrations[course.category]??development;
  const source=course.image && !course.image.startsWith('/__l5e/') && failed!==course.image?course.image:fallback;
  return <img src={source} alt={`Illustration for ${course.title}`} loading="lazy" onError={()=>setFailed(course.image)}/>;
}
