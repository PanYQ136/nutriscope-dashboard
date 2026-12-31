import test from 'node:test';import assert from 'node:assert/strict';
import * as C from '../js/calc.js';
test('BMI and China class',()=>{assert.equal(C.bmi(70,175).toFixed(1),'22.9');assert.equal(C.bmiClassChina(24),'超重')});
test('Mifflin BMR male/female',()=>{assert.equal(C.bmrMifflin({sex:'male',weightKg:70,heightCm:175,age:23}),1683.75);
 assert.equal(C.bmrMifflin({sex:'female',weightKg:70,heightCm:175,age:23}),1517.75)});
test('TDEE and target floor',()=>{assert.equal(C.tdee(1600,'light'),2240);assert.equal(C.targetCalories(1300,'lose'),1200)});
test('food scaling and GL',()=>{const e=C.scaleFood({name:'x',category:'grain',kcal:100,protein:10,carbs:20,fat:1,fiber:2,sodium:10,sugar:1,calcium:10,iron:1,vitC:1,potassium:10,gi:50},200);
 assert.equal(e.kcal,200);assert.equal(e.gl,18)});
test('photo uncertainty interval',()=>assert.deepEqual(C.photoUncertainty(600),{low:450,high:750}));
