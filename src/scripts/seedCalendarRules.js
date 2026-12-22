import sequelize from '../config/database.js';
import {CalendarRule} from '../models/index.js';
const rules=[
 ...[12,20,26,30,34,36,38,40].map(w=>({visit_type:'ANTENATAL',label:`Antenatal contact - week ${w}`,anchor:'EDD',offset_days:-((40-w)*7)})),
 ...[3,10,42].map(d=>({visit_type:'POSTNATAL',label:`Postnatal visit - day ${d}`,anchor:'BIRTH',offset_days:d})),
 ...[{label:'Immunization - birth',days:0},{label:'Immunization - week 6',days:42},{label:'Immunization - week 10',days:70},{label:'Immunization - week 14',days:98},{label:'Immunization - month 9',days:270}].map(x=>({visit_type:'IMMUNIZATION',label:x.label,anchor:'BIRTH',offset_days:x.days}))
];
try{await sequelize.authenticate();for(const r of rules)await CalendarRule.findOrCreate({where:{visit_type:r.visit_type,label:r.label,anchor:r.anchor},defaults:{...r,is_active:true}});console.log(`Calendar rules ready (${rules.length}).`);}
catch(e){console.error(e.message);process.exitCode=1;}finally{await sequelize.close();}
