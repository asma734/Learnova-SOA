const {spawn,spawnSync}=require('node:child_process');
const fs=require('node:fs'); const path=require('node:path'); const net=require('node:net');
const os=require('node:os'); const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const domains=['users','courses','enrollments','quizzes','progress'];
const testing=process.argv.includes('--test'); const qa=process.argv.includes('--qa');
const availablePorts=process.argv.includes('--available-ports');
const demo=process.argv.includes('--demo')||qa; const seed=process.argv.includes('--seed')||demo;
const children=[]; const logs=[];
let internalAuthSecret='';
const java=process.env.JAVA_HOME?path.join(process.env.JAVA_HOME,'bin',process.platform==='win32'?'java.exe':'java'):'java';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function port(wanted=0) { return new Promise((resolve,reject)=>{
  const s=net.createServer();s.once('error',reject);s.listen(wanted,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});
}); }
async function isListening(portNumber) { return new Promise(resolve=>{
  const socket=net.connect({host:'127.0.0.1',port:portNumber});
  const finish=value=>{socket.destroy();resolve(value);};
  socket.once('connect',()=>finish(true));socket.once('error',()=>finish(false));
  socket.setTimeout(500,()=>finish(false));
}); }
function launch(command,args,env,cwd=root) {
  const p=spawn(command,args,{cwd,env:{...process.env,...env},windowsHide:true});children.push(p);
  p.stdout.on('data',d=>logs.push(d.toString()));p.stderr.on('data',d=>logs.push(d.toString()));
  p.on('error',e=>logs.push(String(e)));return p;
}
async function stop() {
  await Promise.all(children.map(p=>new Promise(resolve=>{
    if(p.exitCode!==null||p.signalCode!==null||!p.pid)return resolve();
    p.once('exit',resolve);p.kill();
  })));
}
async function request(url,method='GET',body) {
  const headers={'Content-Type':'application/json'};
  if(internalAuthSecret)headers['X-Learnova-Internal']=internalAuthSecret;
  const res=await fetch(url,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  const data=await res.json(); return {status:res.status,data};
}
async function ready(url) {
  const headers=internalAuthSecret?{'X-Learnova-Internal':internalAuthSecret}:{};
  for(let i=0;i<240;i++) {try {const r=await fetch(url,{headers});if(r.ok)return;}catch{} await delay(500);}
  throw Error('Service indisponible '+url+'\n'+logs.join('').slice(-6000));
}
function classpath(module) {
  const dir=path.join(root,'backend',module,'target');
  return path.join(dir,'classes')+path.delimiter+fs.readFileSync(path.join(dir,'classpath.txt'),'utf8').trim();
}
async function seedData(base) {
  const catalog=JSON.parse(fs.readFileSync(path.join(root,'database/demo-catalog.json'),'utf8'));
  const lessonContentPath=path.join(root,'database/lesson-content.json');
  const lessonContent=fs.existsSync(lessonContentPath)?JSON.parse(fs.readFileSync(lessonContentPath,'utf8')):{};
  async function ensure(domain,id,value) {
    const old=await request(base[domain]+'/'+encodeURIComponent(id));
    if(old.status===200)return;
    if(old.status!==404)throw Error('Lecture '+domain+' '+old.status);
    const result=await request(base[domain],'POST',{...value,id});
    if(result.status!==201)throw Error('Initialisation '+domain+' '+JSON.stringify(result));
  }
  await ensure('users','1',{name:'Emma Thompson',email:'emma@example.com',role:'student'});
  for(const item of catalog) {
    const {questions,...course}=item;
    course.lessons=course.lessons.map(lesson=>{
      const entry=lessonContent[`${course.id}-${lesson.id}`];
      return entry?{...lesson,title:entry.title,minutes:entry.minutes,content:JSON.stringify(entry.content)}:lesson;
    });
    await ensure('courses',item.id,course);await ensure('quizzes',item.id,{questions});
  }
  for(const id of ['1','2','3'])await ensure('enrollments','demo-1-'+id,{studentId:'1',courseId:id});
}
async function testFlow(base,soap,restart,data,internalCertificates) {
  async function call(domain,suffix,method,body,status) {
    const r=await request(base[domain]+suffix,method,body);
    assert.equal(r.status,status,JSON.stringify(r));return r.data;
  }
  const authBase=base.users.replace(/\/api\/users$/,'/api/auth');
  const authRequest=(url,method,body,token)=>fetch(url,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  const authEmail=`auth-${Date.now()}@example.invalid`;
  const registration=await authRequest(authBase+'/register','POST',{name:'Auth Test',email:authEmail,password:'Passw0rd123'});
  assert.equal(registration.status,201,await registration.text());
  const login=await authRequest(authBase+'/login','POST',{email:authEmail,password:'Passw0rd123'});
  assert.equal(login.status,200);const authData=await login.json();assert.ok(authData.token&&authData.user.id);
  assert.equal((await authRequest(base.courses,'GET')).status,401);
  assert.equal((await authRequest(base.courses,'GET',undefined,authData.token)).status,200);
  assert.equal((await authRequest(base.users+'/another-student','GET',undefined,authData.token)).status,403);
  assert.equal((await authRequest(authBase+'/logout','POST',undefined,authData.token)).status,200);
  assert.equal((await authRequest(base.courses,'GET',undefined,authData.token)).status,401);
  const user={id:'test-user',name:'Test Student',email:'test@example.invalid',role:'student'};
  const course={id:'test-course',title:'Test course',instructor:'Teacher',category:'Test',level:'Beginner',hours:1,rating:0,image:'',color:'mint',description:'Test',lessons:[{id:'1',title:'One',minutes:1,content:'One'},{id:'2',title:'Two',minutes:1,content:'Two'}]};
  const questions=[{id:'1',prompt:'Choose',options:['A','B'],correct:0}];
  await call('users','','POST',user,201);await call('courses','','POST',course,201);
  await call('users','','POST',{...user,id:'other-user'},400);
  await call('quizzes','','POST',{id:course.id,questions},201);
  await call('enrollments','','POST',{id:'test-enrollment',studentId:user.id,courseId:course.id},201);
  await call('progress','','POST',{studentId:user.id,courseId:course.id,totalLessons:2},201);
  await call('progress','','POST',{studentId:user.id,courseId:course.id,totalLessons:2},400);
  await call('progress','','POST',{studentId:user.id,courseId:course.id,totalLessons:1},400);
  await call('progress','/test-user/test-course/lessons/3','PUT',undefined,400);
  await call('progress','/test-user/test-course/quiz','PUT',{score:100},400);
  const certBase=base.progress.replace(/\/progress$/,'/certificates');
  const incomplete=await request(certBase,'POST',{courseId:course.id,studentId:user.id});assert.equal(incomplete.status,422,JSON.stringify(incomplete));
  await call('quizzes','/test-course/attempts','POST',{studentId:user.id,answers:{}},400);
  await call('progress','/test-user/test-course/lessons/1','PUT',undefined,200);
  await call('progress','/test-user/test-course/lessons/2','PUT',undefined,200);
  const attempt=await call('quizzes','/test-course/attempts','POST',{studentId:user.id,answers:{'1':0}},201);
  assert.equal(attempt.score,100);assert.equal(attempt.progress.completed,true);
  const progress=await call('progress','/test-user/test-course','GET',undefined,200);assert.equal(progress.quizPassed,true);
  async function soapCall(operation,fields) {
    const values=Object.entries(fields).map(([name,value])=>`<${name}>${String(value)}</${name}>`).join('');
    const response=await fetch(soap,{method:'POST',headers:{'Content-Type':'text/xml; charset=utf-8','SOAPAction':'""'},
      body:`<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><c:${operation} xmlns:c="http://cert.formation.tn/">${values}</c:${operation}></s:Body></s:Envelope>`});
    const body=await response.text();assert.equal(response.status,200,body);
    const result={};for(const field of ['id','studentId','courseId','code','issuedAt']) {
      const match=body.match(new RegExp(`<${field}>([^<]*)</${field}>`));if(match)result[field]=match[1];
    }
    const bool=body.match(/<return>(true|false)<\/return>/);if(bool)result.value=bool[1];
    return {body,result};
  }
  const soapGenerated=await soapCall('generateCertificate',{studentId:user.id,courseId:course.id});
  const soapIssued=soapGenerated.result;assert.ok(soapIssued.id&&soapIssued.code,soapGenerated.body);
  const soapFetched=await soapCall('getCertificate',{certificateId:soapIssued.id});assert.equal(soapFetched.result.code,soapIssued.code);
  assert.equal((await soapCall('verifyCertificate',{certificateCode:soapIssued.code})).result.value,'true');
  const soapListed=await soapCall('listCertificates',{studentId:user.id});assert.match(soapListed.body,new RegExp(soapIssued.code));
  assert.ok(!soapFetched.body.includes('<status>'),'status doit rester hors des réponses SOAP');
  const issued={status:201,data:soapIssued};
  assert.equal((await request(certBase,'POST',{courseId:course.id,studentId:user.id})).status,409);
  assert.equal(issued.data.studentId,user.id);
  const publicVerified=await request(certBase+'/verify/'+issued.data.code);
  assert.equal(publicVerified.data.valid,true);
  assert.deepEqual(Object.keys(publicVerified.data).sort(),['certificate','status','valid']);
  for(const field of ['id','code','issuedAt','status'])assert.ok(Object.hasOwn(publicVerified.data.certificate,field),`JSON public incomplet: ${field}`);
  assert.equal(publicVerified.data.certificate.code,issued.data.code);
  assert.ok(!('studentId' in publicVerified.data.certificate)&&!('email' in publicVerified.data.certificate),'La vérification publique ne doit pas révéler d’identifiants personnels');
  const unknown=await request(certBase+'/verify/unknown-code-1234');
  assert.deepEqual(unknown.data,{valid:false,status:'NOT_FOUND'});
  assert.equal((await request(certBase+'/'+issued.data.id)).data.code,issued.data.code);
  assert.equal((await request(certBase+'?studentId='+encodeURIComponent(user.id))).data.length,1);
  const wsdl=await fetch(soap+'?wsdl');assert.equal(wsdl.status,200);const xml=await wsdl.text();
  for(const operation of ['generateCertificate','getCertificate','listCertificates','verifyCertificate'])assert.ok(xml.includes(operation));
  assert.ok(xml.includes('http://cert.formation.tn/'));
  assert.ok(xml.includes('fault'));
  const schemaUrls=[...xml.matchAll(/(?:schemaLocation|location)="([^"]+)"/g)].map(m=>m[1]).filter(u=>u.includes('?xsd='));
  for(const url of schemaUrls) {
    const schema=await fetch(url.replaceAll('&amp;','&'));assert.equal(schema.status,200);
    const body=await schema.text();
    for(const field of ['id','studentId','courseId','code','issuedAt'])assert.ok(body.includes(`name="${field}"`),`Champ XSD manquant: ${field}`);
    for(const parameter of ['certificateId','certificateCode'])assert.ok(body.includes(`name="${parameter}"`),`Paramètre XSD manquant: ${parameter}`);
    assert.ok(!body.includes('name="status"'),'status doit rester hors du XSD historique');
    if(body.includes('Certificate')) console.log('Schéma SOAP disponible :', [...body.matchAll(/(?:complexType|element) name="([^"]+)"/g)].map(m=>m[1]).slice(0,35).join(', '));
  }
  const fault=await fetch(soap,{method:'POST',headers:{'Content-Type':'text/xml; charset=utf-8','SOAPAction':'""'},
    body:'<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><c:getCertificate xmlns:c="http://cert.formation.tn/"><certificateId>999999</certificateId></c:getCertificate></s:Body></s:Envelope>'});
  assert.equal(fault.status,500);assert.match(await fault.text(),/Fault/);
  const portType=xml.match(/<portType\b[\s\S]*?<\/portType>/)?.[0]||'';
  const exposed=[...portType.matchAll(/<operation\s+name="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(exposed.slice().sort(),['generateCertificate','getCertificate','verifyCertificate','listCertificates'].sort());
  assert.ok(!xml.includes('getCertificateByCode')&&!xml.includes('revokeCertificate'));
  for(const operation of ['generateCertificate','getCertificate','listCertificates']) {
    const definition=portType.match(new RegExp(`<operation name="${operation}">[\\s\\S]*?<\\/operation>`))?.[0]||'';
    assert.ok(definition.includes('CertificateFault'),`CertificateFault manquante pour ${operation}`);
  }
  const verifyDefinition=portType.match(/<operation name="verifyCertificate">[\s\S]*?<\/operation>/)?.[0]||'';
  assert.ok(!verifyDefinition.includes('CertificateFault'),'verifyCertificate ne doit pas exposer CertificateFault');
  const unauthInternal=await fetch(`${internalCertificates}/${issued.data.code}`);
  assert.equal(unauthInternal.status,401);
  const revokedRoute=await fetch(certBase+'/'+encodeURIComponent(issued.data.id)+'/revoke',{method:'POST'});
  assert.ok([401,404,405].includes(revokedRoute.status),'Aucune route de révocation accessible ne doit exister');
  await restart();
  assert.equal((await call('progress','/test-user/test-course','GET',undefined,200)).quizPassed,true);
  assert.equal((await request(certBase+'/verify/'+issued.data.code)).data.valid,true);
  const revokeTestDir=fs.mkdtempSync(path.join(os.tmpdir(),'learnova-revoke-test-'));
  const revokeSource=path.join(revokeTestDir,'RevokeCertificateTest.java');
  fs.writeFileSync(revokeSource,'import tn.formation.cert.service.CertificateService; public class RevokeCertificateTest { public static void main(String[] args) throws Exception { CertificateService service = new CertificateService(); try { service.revoke(Long.parseLong(args[0])); } finally { service.close(); } } }','utf8');
  const certClassPath=classpath('certificate-soap-service');
  const javac=path.join(process.env.JAVA_HOME||'', 'bin', process.platform==='win32'?'javac.exe':'javac');
  const compileRevoke=spawnSync(javac,['--release','17','-cp',certClassPath,'-d',revokeTestDir,revokeSource],{encoding:'utf8',windowsHide:true});
  assert.equal(compileRevoke.status,0,compileRevoke.stderr||compileRevoke.stdout);
  const revoke=spawnSync(java,['-cp',certClassPath+path.delimiter+revokeTestDir,'RevokeCertificateTest',String(issued.data.id)],
    {encoding:'utf8',windowsHide:true,env:{...process.env,CERT_JDBC_URL:'jdbc:h2:file:'+path.join(data,'certificates').replaceAll('\\','/')+';AUTO_SERVER=TRUE'}});
  assert.equal(revoke.status,0,revoke.stderr||revoke.stdout);
  const revoked=await request(certBase+'/verify/'+issued.data.code);
  assert.equal(revoked.data.valid,false,JSON.stringify(revoked));assert.equal(revoked.data.status,'REVOKED');
  assert.equal(revoked.data.certificate.status,'REVOKED');
  await call('progress','/test-user/test-course','DELETE',undefined,200);
  for(const [d,id] of [['enrollments','test-enrollment'],['quizzes',course.id],['courses',course.id],['users',user.id]]) {
    await call(d,'/'+id,'GET',undefined,200);await call(d,'/'+id,'PUT',d==='quizzes'?{questions}:d==='enrollments'?{studentId:user.id,courseId:course.id}:d==='users'?user:course,200);
    await call(d,'/'+id,'DELETE',undefined,200);await call(d,'/'+id,'GET',undefined,404);
  }
  await call('users','','POST',{},400);
  console.log('PASS CRUD REST, erreurs, quiz, progression, SOAP WSDL et certificat.');
}
async function main() {
  const ports={};const fixed={users:8091,courses:8092,enrollments:8093,quizzes:8094,progress:8085,soap:8086,internal:8087,ui:8081};
  for(const [key,value] of Object.entries(fixed)) {
    if(availablePorts&&await isListening(value)) {
      ports[key]=await port();console.log(`Port ${value} occupé pour ${key}, utilisation de ${ports[key]}.`);continue;
    }
    try { ports[key]=await port(testing||demo?0:value); }
    catch(error) {
      if(!availablePorts||error.code!=='EADDRINUSE')throw error;
      ports[key]=await port();
      console.log(`Port ${value} occupé pour ${key}, utilisation de ${ports[key]}.`);
    }
  }
  const base=Object.fromEntries(domains.map(d=>[d,`http://127.0.0.1:${ports[d]}/api/${d}`]));
  const soap=`http://127.0.0.1:${ports.soap}/certificates`;
  const internalCertificates=`http://127.0.0.1:${ports.internal}/internal/certificates`;
  const data=testing||demo?fs.mkdtempSync(path.join(os.tmpdir(),'learnova-jpa-test-')):path.join(root,'.local-data','jpa');
  fs.mkdirSync(data,{recursive:true});
  const secretFile=path.join(data,'.auth-secret');
  if(process.env.LEARNOVA_AUTH_SECRET){internalAuthSecret=process.env.LEARNOVA_AUTH_SECRET;}
  else if(fs.existsSync(secretFile)){internalAuthSecret=fs.readFileSync(secretFile,'utf8').trim();}
  if(!internalAuthSecret){internalAuthSecret=crypto.randomBytes(32).toString('base64url');fs.writeFileSync(secretFile,internalAuthSecret,'utf8');}
  const dbUrl=name=>'jdbc:h2:file:'+path.join(data,name).replaceAll('\\','/')+';WRITE_DELAY=0;AUTO_SERVER=TRUE';
  const common={CERT_SOAP_URL:soap,CERT_INTERNAL_URL:internalCertificates,CERT_INTERNAL_PORT:String(ports.internal),PROGRESS_URL:base.progress,LEARNOVA_PROGRESS_URL:base.progress,
    LEARNOVA_USERS_URL:base.users,LEARNOVA_COURSES_URL:base.courses,LEARNOVA_ENROLLMENTS_URL:base.enrollments,
    LEARNOVA_QUIZZES_URL:base.quizzes,LEARNOVA_AUTH_SECRET:internalAuthSecret,
    DEMO_STUDENT_ID:'1'};
  const startDomain=domain=>launch(java,['-Xmx160m','-cp',classpath('platform-rest'),'tn.formation.platform.resource.Main'],
    {...common,LEARNOVA_DOMAIN:domain,LEARNOVA_PORT:String(ports[domain]),LEARNOVA_JDBC_URL:dbUrl(domain),LEARNOVA_JDBC_DRIVER:'org.h2.Driver'});
  const startSoap=()=>launch(java,['-Xmx160m','-cp',classpath('certificate-soap-service'),'tn.formation.cert.resource.Publisher'],
    {...common,CERT_ENDPOINT_URL:soap,CERT_JDBC_URL:dbUrl('certificates'),CERT_JDBC_DRIVER:'org.h2.Driver'});
  const stopOwned=p=>new Promise(resolve=>{
    if(p.exitCode!==null||p.signalCode!==null||!p.pid)return resolve();
    p.once('exit',resolve);p.kill();
  });
  const proxies=Object.fromEntries(domains.map(d=>['LEARNOVA_PROXY_'+d.toUpperCase(),new URL(base[d]).origin]));
  const startUi=()=>launch(process.execPath,[path.join(root,'frontend/node_modules/vite/bin/vite.js'),'--host','127.0.0.1','--port',String(ports.ui),'--strictPort'],proxies,path.join(root,'frontend'));
  try {
    let progressProcess,soapProcess;
    for(const domain of domains) {
      const process=startDomain(domain);if(domain==='progress')progressProcess=process;
      await ready(base[domain]);
    }
    soapProcess=startSoap();
    await ready(soap+'?wsdl');
    if(testing) {
      await seedData(base);
      await testFlow(base,soap,async()=>{
        await stopOwned(soapProcess);await stopOwned(progressProcess);
        progressProcess=startDomain('progress');await ready(base.progress);
        soapProcess=startSoap();await ready(soap+'?wsdl');
      },data,internalCertificates);
      startUi();await ready(`http://127.0.0.1:${ports.ui}/courses`);
      const courses=await request(`http://127.0.0.1:${ports.ui}/api/courses`);
      assert.equal(courses.status,200);assert.ok(Array.isArray(courses.data)&&courses.data.length>0);
      console.log('PASS page frontend et proxy REST.');
      console.log('Bases de test conservées dans '+data);return;
    }
    if(seed)await seedData(base);
    startUi();
    await ready(`http://127.0.0.1:${ports.ui}`);
    console.log(`READY http://127.0.0.1:${ports.ui} — Ctrl+C pour arrêter les services lancés.`);
    console.log('Services REST : '+JSON.stringify(base)+' ; SOAP : '+soap+'?wsdl');
    if(qa) {
      await new Promise(resolve=>{
        process.stdin.once('data',resolve);process.stdin.once('end',resolve);process.stdin.resume();
      });
      return;
    }
    await new Promise(resolve=>{process.once('SIGINT',resolve);process.once('SIGTERM',resolve);});
  } finally {await stop();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
