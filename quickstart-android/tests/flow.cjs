'use strict';
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const code=fs.readFileSync('assets/app.js','utf8');
const NONE=[false,false,false], BOTH=[true,true,false], L=[true,false,false], SILO=[true,false,true];
function trial(start){
    const calls=[], nodes={};
    function element(){
        let children=[], state='';
        return {children, classList:{toggle(){}},setAttribute(){},
            get textContent(){return state;}, set textContent(v){state=v; children.length=0;},
            appendChild(n){children.push(n);},insertBefore(n){nodes[n.id]=n;},removeChild(n){delete nodes[n.id];}};
    }
    const window={};
    for(const id of ['art','scene','text','title','items','actions','note']) nodes[id]=element();
    vm.runInNewContext(code,{window, Device:{action:n=>calls.push(n)},
        document:{getElementById:id=>nodes[id],createElement:element}});
    window.receive('boot',start);
    return {calls, nodes, event:window.receive, key:window.remote,
        click:(i=0)=>nodes.actions.children[i].onclick(), toggle:i=>nodes.items.children[i].onclick()};
}
let t=trial(BOTH);
assert(t.nodes.items.children[0].disabled && t.nodes.items.children[1].disabled);
t.key('ok'); assert.deepEqual(t.calls,['probe']);
t.event('ready',BOTH);t.click();t.click(1);assert.deepEqual(t.calls,['probe','lampa']);
t.event('lampaBack',BOTH);t.click();assert.equal(t.nodes.title.textContent,'Підсумок');
t=trial(NONE);
t.toggle(0);assert(t.nodes.items.children[3].disabled);
t.click();t.click();assert.deepEqual(t.calls,['install1']);
t.event('permission',NONE);t.key('ok');assert.deepEqual(t.calls,['install1']);
t=trial(L);t.toggle(1);t.click();t.click();assert.deepEqual(t.calls,['wizard']);
t=trial(SILO);t.click();t.click();assert.deepEqual(t.calls,['torr']);t.event('serverBack',SILO);t.click(1);assert.deepEqual(t.calls,['torr','lampa']);
t=trial(NONE);t.click();t.click();t.key('ok');t.event('downloading',NONE);t.event('installed',L);
t.click();t.event('installed',BOTH);t.event('offline',BOTH);t.click();t.event('serverBack',BOTH);t.event('ready',BOTH);t.click();t.click();
assert.deepEqual(t.calls,['install0','install1','probe','torr','probe','wizard']);
t=trial(NONE);t.click();t.click();t.event('mismatch',NONE);t.key('ok');t.click(1);
assert.deepEqual(t.calls,['install0']);
t=trial(BOTH);t.key('prev');t.key('ok');t.key('prev');t.key('ok');t.key('next');t.key('next');t.key('ok');
assert.deepEqual(t.calls,['exit']);
t=trial(NONE);t.click();t.key('back');assert.deepEqual(t.calls,[]);
t.event('refresh',BOTH);assert(t.nodes.items.children[0].disabled && t.nodes.items.children[1].disabled);
const TV=[false,true,false,true], DUAL=[true,true,false,true];
t=trial(TV);
assert.equal(t.nodes.items.children[0].children[1].textContent,'Lampa TV');
assert.equal(t.nodes.items.children[0].children[2].textContent,'Вже є');
assert(t.nodes.items.children[0].disabled && !t.nodes.items.children[3].disabled);
assert.equal(t.nodes.actions.children[0].textContent,'Продовжити · 2');
t.click();t.event('offline',TV);t.click(2);t.click();
assert.deepEqual(t.calls,['probe','wizardTV']);
t.event('lampaBack',TV); t.click(2);
assert.deepEqual(t.calls,['probe','wizardTV','lampaTV']);
t=trial([false,false,false,true]);t.toggle(1);t.click();t.click(1);
assert.deepEqual(t.calls,['lampaTV']);
for (const idx of [0,1]){
    t=trial(DUAL); t.toggle(2);t.click();
    assert.equal(t.nodes.title.textContent,'Яку Lampa відкрити?');
    t.click(idx);t.click();
    assert.deepEqual(t.calls,[idx?'wizard':'wizardTV']);
}
t=trial(NONE);t.event('refresh',TV);assert(t.nodes.items.children[0].disabled);t.click();
assert.deepEqual(t.calls,['probe']);
console.log('13 UI scenarios passed, including TV, Lite, both, and a package refresh');
