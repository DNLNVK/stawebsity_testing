import test from "node:test";
import assert from "node:assert/strict";
import { createAcademyBridge } from "./academy-bridge.mjs";

test("resolves conflicting lesson positions without losing either test result", async () => {
const base={revision:1,progress:{passed:[],history:[],resumeLesson:{code:"A1",block:0}}};
const pending={...base.progress,history:[{score:90}],resumeLesson:{code:"A1",block:1}};
const remote={revision:2,progress:{...base.progress,history:[{score:80}],resumeLesson:{code:"A1",block:2}}};
for(const [prefer,block] of [["local",1],["remote",2]]){
 let record=JSON.stringify({base,pending}),called=0,applied;
 const bridge=createAcademyBridge({
  status:()=>{},onConflict:()=>called++,
  storage:{getItem:()=>record,setItem:(_,value)=>{record=value}},
  sync:{load:async()=>remote,save:async(snapshot,progress)=>({revision:snapshot.revision+1,progress})}
 });
 await bridge.restore(pending,x=>x);
 assert.equal(called,1);
 assert.equal(await bridge.resolveConflict(prefer,progress=>{applied=progress;return true}),true);
 assert.equal(applied.resumeLesson.block,block);
 assert.deepEqual(applied.history,[{score:90},{score:80}]);
 assert.equal(JSON.parse(record).pending,null);
}
});
