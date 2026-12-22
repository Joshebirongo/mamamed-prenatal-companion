import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Mother, Child, CalendarRule, Visit, Reminder, Consent, AuditLog } from '../models/index.js';

const today=()=>new Date().toISOString().slice(0,10);
export const calculateVisitDate=(d,n)=>{const x=new Date(`${d}T00:00:00.000Z`);x.setUTCDate(x.getUTCDate()+Number(n));return x.toISOString().slice(0,10);};
const plain=x=>typeof x?.get==='function'?x.get({plain:true}):x;
const fail=(message,statusCode)=>Object.assign(new Error(message),{statusCode});
const consentActive=async(mother_id,transaction)=>Boolean(await Consent.findOne({where:{mother_id,withdrawn_at:null},...(transaction?{transaction}:{})}));

export const cancelScheduledReminders=async(ids,transaction)=>{
 if(!ids?.length)return 0;
 const [count]=await Reminder.update({status:'cancelled'},{where:{visit_id:{[Op.in]:ids},status:'scheduled'},...(transaction?{transaction}:{})});
 return count;
};
export const scheduleVisitReminders=async(visit,transaction)=>{
 const v=plain(visit);if(!await consentActive(v.mother_id,transaction))return [];
 const rows=[];
 for(const offset of [2,1]){
  const at=new Date(`${calculateVisitDate(v.scheduled_date,-offset)}T09:00:00.000Z`);if(at<=new Date())continue;
  const existing=await Reminder.findOne({where:{visit_id:v.id,offset_days:offset,status:'scheduled'},...(transaction?{transaction}:{})});
  if(existing){await existing.update({scheduled_at:at},{...(transaction?{transaction}:{})});rows.push(existing);continue;}
  rows.push(await Reminder.create({visit_id:v.id,offset_days:offset,scheduled_at:at,status:'scheduled',attempts:0},{...(transaction?{transaction}:{})}));
 }
 return rows;
};
const createFromRules=async({motherId,childId=null,anchor,anchorDate,transaction})=>{
 const rules=await CalendarRule.findAll({where:{anchor,is_active:true},order:[['offset_days','ASC'],['id','ASC']],...(transaction?{transaction}:{})}),created=[];
 for(const item of rules){
  const r=plain(item),date=calculateVisitDate(anchorDate,r.offset_days);if(date<today())continue;
  const where={mother_id:motherId,rule_id:r.id,child_id:childId};
  if(await Visit.findOne({where,...(transaction?{transaction}:{})}))continue;
  const v=await Visit.create({...where,visit_type:r.visit_type,scheduled_date:date,original_date:null,status:'planned'},{...(transaction?{transaction}:{})});
  await scheduleVisitReminders(v,transaction);created.push(v);
 }
 return created;
};
export const generateCalendarForMother=async(motherId,transaction)=>{
 const mother=plain(await Mother.findByPk(motherId,{...(transaction?{transaction}:{})}));if(!mother)throw fail('Mother record not found.',404);
 const created=[];
 if(mother.expected_due_date)created.push(...await createFromRules({motherId,anchor:'EDD',anchorDate:mother.expected_due_date,transaction}));
 const children=await Child.findAll({where:{mother_id:motherId},order:[['birth_date','ASC']],...(transaction?{transaction}:{})});
 if(children.length){
  const antenatal=await Visit.findAll({where:{mother_id:motherId,visit_type:'ANTENATAL',status:['planned','postponed']},attributes:['id'],...(transaction?{transaction}:{})});
  await Visit.update({status:'closed'},{where:{id:{[Op.in]:antenatal.map(v=>v.id)}},...(transaction?{transaction}:{})});
  await cancelScheduledReminders(antenatal.map(v=>v.id),transaction);
  for(const c of children){const child=plain(c);created.push(...await createFromRules({motherId,childId:child.id,anchor:'DOB',anchorDate:child.birth_date,transaction}));}
 }
 return created;
};
export const recalculateAntenatalVisits=async(motherId,newEDD,userId,transaction)=>{
 const visits=await Visit.findAll({where:{mother_id:motherId,visit_type:'ANTENATAL',status:['planned','postponed']},include:[{model:CalendarRule,as:'calendarRule'}],...(transaction?{transaction,lock:transaction.LOCK.UPDATE}:{})}),changed=[];
 for(const v of visits){const rule=plain(v.calendarRule);if(!rule||rule.anchor!=='EDD')continue;const next=calculateVisitDate(newEDD,rule.offset_days);if(next===v.scheduled_date)continue;
  await v.update({original_date:v.scheduled_date,scheduled_date:next,updated_by:userId},{...(transaction?{transaction}:{})});changed.push(v.id);}
 await cancelScheduledReminders(changed,transaction);
 for(const id of changed){const v=await Visit.findByPk(id,{...(transaction?{transaction}:{})});if(v&&v.scheduled_date>=today())await scheduleVisitReminders(v,transaction);}
 return changed.length;
};
export const recordChildBirth=async(motherId,clinicId,birthDate,user)=>{
 if(typeof birthDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)||Number.isNaN(new Date(`${birthDate}T00:00:00Z`).getTime())||birthDate>today())throw fail('A valid birth date in the past or today is required.',400);
 return sequelize.transaction(async transaction=>{
  const mother=await Mother.findOne({where:{id:motherId,clinic_id:clinicId,status:'ACTIVE'},transaction,lock:transaction.LOCK.UPDATE});if(!mother)throw fail('Mother record not found.',404);
  const child=await Child.create({mother_id:mother.id,birth_date:birthDate},{transaction});
  const visits=await Visit.findAll({where:{mother_id:mother.id,visit_type:'ANTENATAL',status:['planned','postponed']},attributes:['id'],transaction});
  await Visit.update({status:'closed',updated_by:user.id},{where:{id:{[Op.in]:visits.map(v=>v.id)}},transaction});
  await cancelScheduledReminders(visits.map(v=>v.id),transaction);
  const generated=await createFromRules({motherId,childId:child.id,anchor:'DOB',anchorDate:birthDate,transaction});
  await AuditLog.create({user_id:user.id,action:'RECORD_BIRTH',entity:'MOTHER',entity_id:mother.id,old_value:null,new_value:{child_id:child.id,birth_date:birthDate}},{transaction});
  return {child,generated_visits:generated.length};
 });
};
const healthWorker=user=>{if(!user||user.role!=='HEALTH_WORKER'||!user.id||!user.clinicId)throw fail('Only an authenticated health worker can manage visits.',403);};
const findVisit=async(id,clinicId,transaction)=>{
 const v=await Visit.findOne({where:{id},include:[{model:Mother,as:'mother',attributes:['id','clinic_id','status']}],...(transaction?{transaction,lock:transaction.LOCK.UPDATE}:{})});
 if(!v||Number(v.mother?.clinic_id)!==Number(clinicId))throw fail('Visit not found.',404);return v;
};
export const listMotherVisits=async(motherId,clinicId)=>{
 const m=await Mother.findOne({where:{id:motherId,clinic_id:clinicId}});if(!m)throw fail('Mother record not found.',404);
 return Visit.findAll({where:{mother_id:motherId},include:[{model:CalendarRule,as:'calendarRule',attributes:['label','visit_type','anchor','offset_days']},{model:Reminder,as:'reminders',attributes:['id','offset_days','scheduled_at','status','attempts','sent_at']}],order:[['scheduled_date','ASC']]});
};
export const getClinicVisit=(id,clinicId)=>findVisit(id,clinicId);
export const changeVisitStatus=async(id,clinicId,status,user)=>{
 healthWorker(user);if(!['attended','absent','closed'].includes(status))throw fail('Status must be attended, absent, or closed.',400);
 return sequelize.transaction(async transaction=>{
  const v=await findVisit(id,clinicId,transaction);if(!['planned','postponed'].includes(v.status))throw fail('Only planned or postponed visits can be updated.',409);
  if(['attended','absent'].includes(status)&&v.scheduled_date>today())throw fail('An upcoming visit cannot be marked attended or absent.',400);
  const old={status:v.status,scheduled_date:v.scheduled_date};await v.update({status,updated_by:user.id},{transaction});
  if(['attended','closed'].includes(status))await cancelScheduledReminders([v.id],transaction);
  await AuditLog.create({user_id:user.id,action:'UPDATE_STATUS',entity:'VISIT',entity_id:v.id,old_value:old,new_value:{status,scheduled_date:v.scheduled_date}},{transaction});return v;
 });
};
export const postponeClinicVisit=async(id,clinicId,newDate,user)=>{
 healthWorker(user);if(typeof newDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(newDate)||Number.isNaN(new Date(`${newDate}T00:00:00Z`).getTime())||newDate<=today())throw fail('The new visit date must be a valid future date.',400);
 return sequelize.transaction(async transaction=>{
  const v=await findVisit(id,clinicId,transaction);if(!['planned','postponed'].includes(v.status))throw fail('Only planned or postponed visits can be postponed.',409);
  const old={scheduled_date:v.scheduled_date,status:v.status};await cancelScheduledReminders([v.id],transaction);
  await v.update({original_date:v.scheduled_date,scheduled_date:newDate,status:'postponed',updated_by:user.id},{transaction});
  await scheduleVisitReminders(v,transaction);
  await AuditLog.create({user_id:user.id,action:'POSTPONE',entity:'VISIT',entity_id:v.id,old_value:old,new_value:{scheduled_date:newDate,status:'postponed'}},{transaction});return v;
 });
};
