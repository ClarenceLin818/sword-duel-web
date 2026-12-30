// What Kingsbell Road sounds like where the player stands. What is in a plan: level-sound.js.
// Kingsbell Road. The great bell of the square is heard from the fields on.
import { PLANS } from './registry.js';
PLANS.kingdom={
  parts:[['arena',x => x>265],['tower',(x,z) => Math.hypot(x-126,z-31)<14.5],['garden',(x,z) => x>207&&z>12.2],['terrace',x => x>177],['lists',x => x>124],['village',x => x>64],['fields',() => true]],
  loops:{
    stream:{ seconds:20, loud:.28, at:[[59,-9,5,20],[59,0,5,20],[59,9,5,20]] },
    torches:{ seconds:20, loud:.30, at:[[76,-4,1.5,13],[205,0,1.5,14]] },
    bees:{ seconds:16, loud:.18, at:[[217.4,20,3,9],[12,9,3,11]] } },
  singles:[
    { files:['kingsbell'], every:[42,75], loud:.60, from:[337,0], reach:400 },
    { files:['lark1','lark2'], every:[8,20], loud:.24, parts:['fields'] }, { files:['sheep1','sheep2'], every:[14,32], loud:.26, parts:['fields'] }, { files:['mill1'], every:[7,14], loud:.42, from:[13,-18.6], reach:32 },
    { files:['rooster1'], every:[40,80], loud:.26, parts:['village'] }, { files:['dove1','dove2'], every:[9,22], loud:.28, parts:['village','garden','terrace'] },
    { files:['smith1','smith2'], every:[7,17], loud:.36, from:[204,-14], reach:62 }, { files:['horse1'], every:[10,22], loud:.36, from:[158,11], reach:32 },
    { files:['banner1','banner2'], every:[7,16], loud:.30, parts:['lists','terrace'] }, { files:['spark1','spark2'], every:[8,17], loud:.32, parts:['tower'] } ],
  phrases:{ fields:'fields', village:'market', tower:'tower', lists:'lists', garden:'garden', terrace:'vow' } };
