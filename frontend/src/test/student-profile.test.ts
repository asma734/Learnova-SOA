import {afterEach,describe,expect,it,vi} from 'vitest';
import {api,currentStudentId,rememberStudent,platformService,progressService} from '@/services/api';

afterEach(()=>{window.localStorage.clear();vi.restoreAllMocks();});

describe('student profile selection',()=>{
  it('remembers the selected student for subsequent requests',async()=>{
    rememberStudent('student-42');
    expect(currentStudentId()).toBe('student-42');
    expect(progressService.studentId).toBe('student-42');
    const post=vi.spyOn(api,'post').mockResolvedValue({data:{id:'enrollment-1'}});
    await platformService.enroll('course-7');
    expect(post).toHaveBeenCalledWith('/enrollments',{studentId:'student-42',courseId:'course-7'});
  });
  it('submits quiz answers for the selected student',async()=>{
    rememberStudent('student-19');
    const post=vi.spyOn(api,'post').mockResolvedValue({data:{score:100}});
    await platformService.attempt('course-2',{'q1':0});
    expect(post).toHaveBeenCalledWith('/quizzes/course-2/attempts',{studentId:'student-19',answers:{q1:0}});
  });
  it('loads an existing profile by its reference',async()=>{
    const get=vi.spyOn(api,'get').mockResolvedValue({data:{id:'student-3'}});
    await platformService.profile('student-3');
    expect(get).toHaveBeenCalledWith('/users/student-3');
  });
});
