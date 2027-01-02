import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/fitness.js';

const TODAY='2027-01-02';
test('fitness dateFromValue: ISO / slash / Chinese / timestamp / invalid',()=>{
 assert.equal(F.dateFromValue('2026-01-02 07:00:00 +0800'),'2026-01-02');
 assert.equal(F.dateFromValue('2027/1/2'),'2027-01-02');
 assert.equal(F.dateFromValue('2027年1月2日'),'2027-01-02');
 assert.equal(F.dateFromValue('2027-02-30'),null);
 assert.equal(F.dateFromValue(''),null);
});

test('parseAppleHealthXML: dedupe multi-source steps/energy, sleep union, weights, workouts, filter future',()=>{
 const xml=`<?xml version="1.0" encoding="UTF-8"?>
<HealthData locale="zh_CN">
<Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" startDate="2027-01-01 08:00:00 +0800" endDate="2027-01-01 09:00:00 +0800" value="3000"/>
<Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" startDate="2027-01-01 10:00:00 +0800" endDate="2027-01-01 11:00:00 +0800" value="2000"/>
<Record type="HKQuantityTypeIdentifierStepCount" sourceName="Apple Watch" unit="count" startDate="2027-01-01 08:00:00 +0800" endDate="2027-01-01 09:00:00 +0800" value="4500"/>
<Record type="HKQuantityTypeIdentifierActiveEnergyBurned" sourceName="Apple Watch" unit="kcal" startDate="2027-01-01 08:00:00 +0800" endDate="2027-01-01 09:00:00 +0800" value="320"/>
<Record type="HKQuantityTypeIdentifierActiveEnergyBurned" sourceName="iPhone" unit="kJ" startDate="2027-01-01 08:00:00 +0800" endDate="2027-01-01 09:00:00 +0800" value="418.4"/>
<Record type="HKQuantityTypeIdentifierDistanceWalkingRunning" sourceName="Apple Watch" unit="km" startDate="2027-01-01 08:00:00 +0800" endDate="2027-01-01 09:00:00 +0800" value="3.2"/>
<Record type="HKQuantityTypeIdentifierBodyMass" sourceName="体脂秤" unit="kg" startDate="2027-01-01 07:00:00 +0800" endDate="2027-01-01 07:00:00 +0800" value="70.4"/>
<Record type="HKQuantityTypeIdentifierBodyMass" sourceName="体脂秤" unit="斤" startDate="2027-01-01 07:05:00 +0800" endDate="2027-01-01 07:05:00 +0800" value="141.6"/>
<Record type="HKQuantityTypeIdentifierBodyMass" sourceName="体脂秤" unit="lb" startDate="2027-01-02 07:00:00 +0800" endDate="2027-01-02 07:00:00 +0800" value="155"/>
<Record type="HKQuantityTypeIdentifierRestingHeartRate" sourceName="Apple Watch" unit="count/min" startDate="2027-01-01 07:00:00 +0800" endDate="2027-01-01 07:00:00 +0800" value="58"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Apple Watch" value="HKCategoryValueSleepAnalysisInBed" startDate="2027-01-01 23:00:00 +0800" endDate="2027-01-02 07:00:00 +0800"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Apple Watch" value="HKCategoryValueSleepAnalysisAsleepCore" startDate="2027-01-01 23:30:00 +0800" endDate="2027-01-02 02:00:00 +0800"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Apple Watch" value="HKCategoryValueSleepAnalysisAsleepDeep" startDate="2027-01-01 23:30:00 +0800" endDate="2027-01-02 01:30:00 +0800"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Apple Watch" value="HKCategoryValueSleepAnalysisAsleepREM" startDate="2027-01-02 02:00:00 +0800" endDate="2027-01-02 04:00:00 +0800"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Apple Watch" value="HKCategoryValueSleepAnalysisAwake" startDate="2027-01-02 04:00:00 +0800" endDate="2027-01-02 04:20:00 +0800"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="iPhone" value="HKCategoryValueSleepAnalysisAsleep" startDate="2027-01-01 23:30:00 +0800" endDate="2027-01-02 03:00:00 +0800"/>
<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30" durationUnit="min" totalEnergyBurned="300" totalEnergyBurnedUnit="kcal" totalDistance="5.1" totalDistanceUnit="km" startDate="2027-01-02 18:00:00 +0800" endDate="2027-01-02 18:30:00 +0800"/>
<Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" startDate="2027-01-03 08:00:00 +0800" endDate="2027-01-03 09:00:00 +0800" value="9999"/>
</HealthData>`;
 const r=F.parseAppleHealthXML(xml,TODAY);
 assert.equal(r.format,'apple-xml');assert.equal(r.source,'Apple 健康');
 assert.deepEqual(r.weights,[{date:'2027-01-01',kg:70.8},{date:'2027-01-02',kg:70.3}]);
 const d1=r.days.find(d=>d.date==='2027-01-01'),d2=r.days.find(d=>d.date==='2027-01-02');
 assert.ok(d1&&d2);assert.ok(!r.days.some(d=>d.date==='2027-01-03'));
 assert.equal(d1.steps,5000);assert.equal(d1.activeKcal,320);assert.equal(d1.distanceKm,3.2);assert.equal(d1.restingHr,58);
 assert.equal(d2.sleepH,4.5); // 23:30-02:00 + 02:00-04:00，重叠已合并；Awake/InBed 不计
 assert.equal(d2.workoutCount,1);assert.equal(d2.workoutMin,30);assert.equal(d2.workoutKcal,300);assert.equal(d2.distanceKm,5.1);
});

test('parseFitnessJSON: Health Auto Export metrics + workouts dedupe',()=>{
 const obj={data:{
  metrics:[
   {name:'step_count',units:'count',data:[{date:'2027-01-01 00:00:00 +0800',qty:8000,source:'Apple Watch'},{date:'2027-01-01 00:00:00 +0800',qty:2000,source:'iPhone'}]},
   {name:'active_energy',units:'kcal',data:[{date:'2027-01-01 00:00:00 +0800',qty:350,source:'Apple Watch'},{date:'2027-01-01 00:00:00 +0800',qty:120,source:'iPhone'}]},
   {name:'walking_running_distance',units:'km',data:[{date:'2027-01-01 00:00:00 +0800',qty:5.2}]},
   {name:'weight_body_mass',units:'kg',data:[{date:'2027-01-01 07:00:00 +0800',qty:70.2}]},
   {name:'sleep_analysis',units:'hr',data:[{date:'2027-01-02 00:00:00 +0800',qty:7.4,source:'Apple Watch'}]},
   {name:'resting_heart_rate',units:'count/min',data:[{date:'2027-01-01 00:00:00 +0800',qty:60}]}
  ],
  workouts:[{name:'Running',start:'2027-01-02 07:00:00 +0800',end:'2027-01-02 07:40:00 +0800',duration:2400,activeEnergyBurned:{qty:320,units:'kcal'},distance:{qty:5.5,units:'km'}}]
 }};
 const r=F.parseFitnessJSON(obj,'health.json',TODAY);
 assert.equal(r.format,'health-json');assert.equal(r.weights.length,1);assert.deepEqual(r.weights[0],{date:'2027-01-01',kg:70.2});
 const d1=r.days.find(d=>d.date==='2027-01-01'),d2=r.days.find(d=>d.date==='2027-01-02');
 assert.equal(d1.steps,8000);assert.equal(d1.activeKcal,350);assert.equal(d1.distanceKm,5.2);assert.equal(d1.restingHr,60);
 assert.equal(d2.sleepH,7.4);assert.equal(d2.workoutCount,1);assert.equal(d2.workoutMin,40);assert.equal(d2.workoutKcal,320);assert.equal(d2.distanceKm,5.5);
});

test('parseFitnessJSON: generic daily totals + samples and rejection',()=>{
 const r=F.parseFitnessJSON({daily:[{date:'2027-01-01',steps:6543,activeCalories:280,sleepHours:6.5,restingHeartRate:61,weightKg:69.5,distance:3200}]},'daily.json',TODAY);
 const d=r.days[0];assert.equal(d.steps,6543);assert.equal(d.activeKcal,280);assert.equal(d.sleepH,6.5);assert.equal(d.restingHr,61);assert.equal(d.distanceKm,3.2);assert.equal(r.weights[0].kg,69.5);
 const s=F.parseFitnessJSON({samples:[{name:'steps',date:'2027-01-01',value:1000},{name:'steps',date:'2027-01-01',value:500}]},'s.json',TODAY);
 assert.equal(s.days[0].steps,1500); // 同源样本按时段累加
 assert.throws(()=>F.parseFitnessJSON({foo:'bar'},'x.json',TODAY),/没有找到可导入/);
});

test('parseFitnessCSV: Chinese daily columns, units and multi-workout CSV',()=>{
 const csv='日期,体重(斤),步数,活动热量,运动时长,睡眠,静息心率\r\n2027/1/1,141.6,"8,500",420,45,7.5小时,58\r\n2027/01/02,140.2,9200,380,30,7小时10分,57\r\n';
 const r=F.parseFitnessCSV(csv,'小米运动健康.csv',TODAY);
 assert.equal(r.source,'小米运动健康');assert.deepEqual(r.weights,[{date:'2027-01-01',kg:70.8},{date:'2027-01-02',kg:70.1}]);
 const d1=r.days.find(d=>d.date==='2027-01-01');assert.equal(d1.steps,8500);assert.equal(d1.activeKcal,420);assert.equal(d1.workoutMin,45);assert.equal(d1.workoutCount,1);assert.equal(d1.sleepH,7.5);assert.equal(d1.restingHr,58);
 const d2=r.days.find(d=>d.date==='2027-01-02');assert.equal(d2.sleepH,7.2);
 const keep='运动时间,运动类型,运动时长（分钟）,消耗热量(kcal),距离(km)\n2027-01-01 07:00,户外跑步,32,310,5.2\n2027-01-01 18:00,力量训练,40,180,\n';
 const k=F.parseFitnessCSV(keep,'keep-workout.csv',TODAY);
 assert.equal(k.source,'Keep');assert.equal(k.days[0].workoutCount,2);assert.equal(k.days[0].workoutMin,72);assert.equal(k.days[0].workoutKcal,490);assert.equal(k.days[0].distanceKm,5.2);
 assert.throws(()=>F.parseFitnessCSV('日期,热量,蛋白质,碳水,脂肪\n2027-01-01,1800,90,220,60\n','diet.csv',TODAY),/饮食/);
 assert.throws(()=>F.parseFitnessCSV('日期,步数\n2026-01-01,100\n','old.csv','2025-12-31'),/没有识别到可导入/);
});

test('parseFIT: synthetic session file, parseFitnessFile auto-detect and ZIP export.xml',async()=>{
 const enc=new TextEncoder();
 function b(...arr){return new Uint8Array(arr);}
 const startSec=Math.floor(new Date('2027-01-01T08:00:00').getTime()/1000)-631065600;
 const fields=[{fn:2,sz:4,bt:0x86},{fn:8,sz:4,bt:0x86},{fn:9,sz:4,bt:0x86},{fn:11,sz:2,bt:0x84}];
 const dataSize=15+4*12+8;const buf=new Uint8Array(14+dataSize);const dv=new DataView(buf.buffer);
 buf.set([14,0x20,0x5a,0x00],0);dv.setUint32(4,dataSize,true);buf.set(enc.encode('.FIT'),8);let p=14;
 buf[p++]=0x40;buf[p++]=0;buf[p++]=0;dv.setUint16(p,18,true);p+=2;buf[p++]=4;for(const f of fields){buf[p++]=f.fn;buf[p++]=f.sz;buf[p++]=f.bt;}p+=0;
 buf[p++]=0x00;dv.setUint32(p,startSec,true);p+=4;dv.setUint32(p,1800000,true);p+=4;dv.setUint32(p,500000,true);p+=4;dv.setUint16(p,320,true);p+=2;
 const fit=F.parseFIT(buf,TODAY);assert.equal(fit.days.length,1);assert.deepEqual({date:fit.days[0].date,count:fit.days[0].workoutCount,min:fit.days[0].workoutMin,kcal:fit.days[0].workoutKcal,km:fit.days[0].distanceKm},{date:'2027-01-01',count:1,min:30,kcal:320,km:5});
 // stored ZIP with export.xml
 const xml='<HealthData><Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" startDate="2027-01-01 08:00:00 +0800" endDate="2027-01-01 09:00:00 +0800" value="3210"/></HealthData>';
 const name=enc.encode('export.xml'),xmlb=enc.encode(xml);
 const local=new Uint8Array(30+name.length+xmlb.length);const ld=new DataView(local.buffer);ld.setUint32(0,0x04034b50,true);ld.setUint16(8,0,true);ld.setUint16(10,0,true);ld.setUint32(18,xmlb.length,true);ld.setUint32(22,xmlb.length,true);ld.setUint16(26,name.length,true);local.set(name,30);local.set(xmlb,30+name.length);
 const cd=new Uint8Array(46+name.length);const cdv=new DataView(cd.buffer);cdv.setUint32(0,0x02014b50,true);cdv.setUint16(10,0,true);cdv.setUint32(20,xmlb.length,true);cdv.setUint32(24,xmlb.length,true);cdv.setUint16(28,name.length,true);cdv.setUint32(42,0,true);cd.set(name,46);
 const eocd=new Uint8Array(22);const ed=new DataView(eocd.buffer);ed.setUint32(0,0x06054b50,true);ed.setUint16(10,1,true);ed.setUint32(16,local.length,true);
 const zip=new Uint8Array(local.length+cd.length+eocd.length);zip.set(local,0);zip.set(cd,local.length);zip.set(eocd,local.length+cd.length);
 const z=await F.parseFitnessFile('导出.zip',zip,TODAY);
 assert.equal(z.source,'Apple 健康');assert.equal(z.days[0].steps,3210);
 const csv=enc.encode('date,steps\n2027-01-02,4321\n');
 const c=await F.parseFitnessFile('daily.csv',csv,TODAY);assert.equal(c.days[0].steps,4321);
 const j=await F.parseFitnessFile('x.json',enc.encode(JSON.stringify({daily:[{date:'2027-01-02',steps:777}]})),TODAY);assert.equal(j.days[0].steps,777);
 await assert.rejects(()=>F.parseFitnessFile('x.zip',zip.subarray(0,30),TODAY));
});

test('parseTCX / parseGPX basic workout parsing',()=>{
 const tcx='<TrainingCenterDatabase><Activities><Activity Sport="Running"><Id>2027-01-01T07:00:00Z</Id><Lap StartTime="2027-01-01T07:00:00Z"><TotalTimeSeconds>1800</TotalTimeSeconds><DistanceMeters>5000</DistanceMeters><Calories>310</Calories></Lap></Activity></Activities></TrainingCenterDatabase>';
 const t=F.parseTCX(tcx,TODAY);assert.equal(t.days[0].workoutCount,1);assert.equal(t.days[0].workoutMin,30);assert.equal(t.days[0].distanceKm,5);assert.equal(t.days[0].workoutKcal,310);
 const gpx='<gpx><trk><trkseg><trkpt lat="30.0000" lon="120.0000"><time>2027-01-01T07:00:00Z</time></trkpt><trkpt lat="30.0100" lon="120.0000"><time>2027-01-01T07:10:00Z</time></trkpt></trkseg></trk></gpx>';
 const g=F.parseGPX(gpx,TODAY);assert.equal(g.days[0].workoutCount,1);assert.equal(g.days[0].workoutMin,10);assert.ok(g.days[0].distanceKm>1&&g.days[0].distanceKm<1.2);
});

test('mergeFitnessWeights / mergeHealthDays / summarizeFitness selective fields',()=>{
 const w=F.mergeFitnessWeights([{date:'2027-01-01',kg:70},{date:'2026-12-31',kg:71}],[{date:'2027-01-01',kg:69.5},{date:'2027-01-02',kg:69}]);
 assert.deepEqual(w,[{date:'2026-12-31',kg:71},{date:'2027-01-01',kg:69.5},{date:'2027-01-02',kg:69}]);
 const imp=[{date:'2027-01-01',steps:8000,activeKcal:400,workoutMin:30,workoutCount:1,sleepH:7.2,restingHr:58,source:'Apple 健康'},{date:'2027-01-02',steps:9000,workoutMin:45,workoutCount:1,sleepH:8,source:'Apple 健康'}];
 const exist=[{date:'2027-01-01',steps:1000,sleepH:5,source:'旧数据'},{date:'2026-12-31',steps:3000,source:'旧数据'}];
 const m=F.mergeHealthDays(exist,imp,{activity:true,workouts:false,sleep:false});
 const a=m.find(d=>d.date==='2027-01-01'),b=m.find(d=>d.date==='2027-01-02');
 assert.equal(a.steps,8000);assert.equal(a.sleepH,5);assert.equal(a.workoutMin,undefined);assert.ok(a.source.includes('Apple 健康')&&a.source.includes('旧数据'));
 assert.equal(b.steps,9000);assert.equal(b.workoutMin,undefined);assert.equal(b.sleepH,undefined);
 assert.equal(m.length,3);
 const s=F.summarizeFitness({weights:imp,days:imp});assert.equal(s.weights,2);assert.equal(s.workoutCount,2);assert.equal(s.totalSteps,17000);assert.equal(s.sleepDays,2);assert.equal(s.sleepAvg,7.6);assert.equal(s.start,'2027-01-01');assert.equal(s.end,'2027-01-02');
 assert.deepEqual(F.fitnessKindsAvailable({weights:[],days:[]}),{weights:false,activity:false,workouts:false,sleep:false});
});
test('sanitizeHealthDays: drops invalid dates/fields, clamps ranges, trims source',()=>{
 const out=F.sanitizeHealthDays([{date:'bad',steps:100},{date:'2027-01-01',steps:5000,sleepH:30,restingHr:58,activeKcal:420,distanceKm:3.2,workoutMin:30,workoutCount:1,workoutKcal:300,source:'Apple 健康',hack:1},{date:'2026-12-31',steps:-5}]);
 assert.equal(out.length,1);
 assert.deepEqual(out[0],{date:'2027-01-01',steps:5000,activeKcal:420,distanceKm:3.2,workoutMin:30,workoutCount:1,workoutKcal:300,restingHr:58,source:'Apple 健康'});
});
