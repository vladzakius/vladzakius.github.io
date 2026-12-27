(function(){
    'use strict';
    var $ = function(id){return document.getElementById(id);};
    var options=['Встановити Lampa','Встановити TorrServe','Налаштувати TorrServe','Налаштувати Lampa'];
    var tvTarget=false, apps=[false,false,false,false], chosen=[false,false,false,false], targets=[], handlers=[];
    var focus=0, page='boot', current=-1, queue=[], report=[], busy=false, launched=false;
    function send(what){Device.action(what);}
    function found(i){return i===0 ? !!(apps[0]||apps[3]) : (apps[1]||apps[2]);}
    function has(i){return found(i) || chosen[i];}
    function locked(i){return i<2 ? found(i) : !has(i===2?1:0);}
    function el(tag,parent,cls,txt){
        var n=document.createElement(tag); n.className=cls;
        if(txt) n.textContent=txt;
        parent.appendChild(n); return n;
    }
    function select(pos){
        var count=targets.length;
        if(!count) return;
        focus=(pos+count)%count;
        for(var i=0;i<count;i++) targets[i].classList.toggle('focus',i===focus);
        if(page==='plan') {
            var step=targets[focus].step;
            $('art').src=step===1||step===2?'server.webp':step===0?'play.webp':'tune.webp';
        }
    }
    function bind(n,fn){
        var k=targets.length; targets.push(n); handlers.push(fn);
        n.onclick=function(){ if(!busy) fn(); };
    }
    function button(text,fn,arrow){
        var b=el('button',$('actions'),'pill',text);
        if(arrow) el('span',b,'','→');
        bind(b,fn);
    }
    function draw(name,title,copy,pic,note,label){
        page=name; targets=[];handlers=[]; busy=false; focus=0;
        var s=$('scene'); s.className=name==='plan'?'':'detail';
        var old=$('label'); if(old) s.removeChild(old);
        if(label){
            var k=document.createElement('div'); k.className='label'; k.id='label';
            k.textContent=label; s.insertBefore(k,$('title'));
        }
        $('art').src=pic+'.webp'; $('note').textContent=note;
        $('title').textContent=title; $('text').textContent=copy;
        $('items').textContent=''; $('actions').textContent='';
    }
    function limit(){
        for(var i=0;i<4;i++) if(locked(i)) chosen[i]=false;
    }
    function row(i){
        var disabled=locked(i), on=chosen[i], status;
        if(i===0&&apps[3]) status=apps[0]?'Є TV і Lite':'Вже є';
        else if(disabled) status=i===1&&apps[2]&&!apps[1]?'Є Silo':i<2?'Вже є':i===2?'Потрібен TorrServe':'Потрібна Lampa';
        else status=['Lite 1.14.1','MatriX 145',apps[2]&&!apps[1]?'Відкрити Silo':'Перевірка на ТВ','Майстер q.js'][i];
        var r=el('button',$('items'),'row'+(on?' on':'')+(disabled&&i<2?' lock':''));
        el('i',r,'','');el('span',r,'name',i===0&&apps[3]?(apps[0]?'Lampa':'Lampa TV'):options[i]);el('span',r,'state',status);
        r.setAttribute('role','checkbox');r.setAttribute('aria-checked',String(!!on||!!(disabled&&i<2)));
        if(disabled){r.disabled=true;return;}
        bind(r,function(){chosen[i]=!chosen[i];plan(i);});
        r.step=i;
    }
    function plan(onRow){
        limit(); current=-1; queue=[]; report=[]; launched=false;
        draw('plan','Що налаштувати?','Зніми позначку, щоб пропустити крок.','tune','Встановлені програми й плагіни\nзалишаться на місці.');
        for(var i=0;i<4;i++) row(i);
        var count=chosen.filter(Boolean).length;
        button(count?'Продовжити · '+count:'Закрити',count?start:function(){send('exit');},true);
        var where=targets.length-1;
        for(i=0;i<targets.length;i++) if(typeof onRow==='number'&&targets[i].step===onRow) where=i;
        select(where);
    }
    function start(){
        queue=[];report=[];
        chosen.forEach(function(x,i){if(x&&!locked(i))queue.push(i);});
        advance();
    }
    function advance(note){
        if(note) report.push(note);
        if(!queue.length){
            draw('end','Підсумок',report.join('\n')||'Усі вибрані програми вже є на ТВ.','tune',
                'Пропущені кроки можна пройти\nбудь-коли.','ШВИДКИЙ СТАРТ');
            button('Готово',function(){send('exit');},true);button('До вибору',plan);select(0);return;
        }
        current=queue.shift(); launched=false;
        if(current<2){
            if(found(current)) return advance(appName()+' вже є на ТВ.');
            installScreen('');
        }else if(current===2){
            if(!found(1)) return advance('TorrServe відсутній. Перевірку пропущено.');
            if(apps[2]&&!apps[1]) server('silo'); else scan();
        }else{
            if(!found(0))return advance('Lampa відсутня. Майстер пропущено.');
            if(apps[0]&&apps[3])return chooseLampa();
            tvTarget=!!apps[3];
            lampa('');
        }
    }
    function appName(){return current===0?'Lampa':'TorrServe';}
    function skip(){
        advance(current===2?'Перевірку сервера пропущено.':current===3?'Майстер Lampa пропущено.':appName()+' пропущено.');
    }
    function installScreen(error){
        var info=['Lampa Lite 1.14.1','TorrServe MatriX 145'][current];
        draw('install',error?'Встановлення зупинено':info,
             error||'Завантажимо APK із GitHub розробника. Якщо Android попросить дозвіл для QuickStart TV, надай його й повернись. Підтвердь встановлення.',
             current?'server':'play',current?'YouROK / TorrServe\n12 МБ · перевірка SHA-256':'lampa-app / LAMPA\n12 МБ · перевірка SHA-256',error?info.toUpperCase():'ВСТАНОВЛЕННЯ');
        button(error?'Спробувати ще раз':'Встановити',function(){
            busy=true;send('install'+current);
        },true);
        button('Пропустити',skip);select(error?1:0);
    }
    function scan(){
        draw('probe','Шукаю сервер…','Перевіряю MatriX на цьому телевізорі.','server','127.0.0.1 · порт 8090','TORRSERVE');
        busy=true;send('probe');
    }
    function launch(cmd){
        busy=true;send(cmd);
    }
    function server(status){
        var msg={
            silo:'На ТВ є Silo. Майстер q.js перевіряє MatriX. Налаштуй Silo в самому застосунку або пропусти цей крок.',
            offline:'Відкрий TorrServe. Установи або запусти сервер MatriX у застосунку. Потім натисни «Назад», щоб повторити перевірку.',
            unknown:'Порт 8090 відповідає, але версію MatriX не підтверджено. Перевір сервер у TorrServe.',
            auth:'Сервер запитує авторизацію. Перевір доступ у TorrServe. Збережений пароль не змінюємо.',
            unavailable:'Не вдалося відкрити TorrServe. Відкрий його з головного екрана телевізора.'
        };
        draw('server',status==='silo'?'Є TorrServe Silo':status==='offline'?'Сервер не відповідає':'Перевір TorrServe',msg[status],'server',
            status==='silo'?'Другу версію не встановлюємо.':'Якщо сервер на ПК,\nпропусти цей крок.','TORRSERVE');
        button('Відкрити TorrServe',function(){launch('torr');},true);
        if(!apps[2]||apps[1])button('Перевірити',scan);
        button('Пропустити',skip);select(0);
    }
    function chooseLampa(){
        draw('choose','Яку Lampa відкрити?','На телевізорі є дві версії. Вибери ту, якою користуєшся.','play','Кожна версія має власні\nналаштування й плагіни.','LAMPA');
        button('Lampa TV',function(){tvTarget=true;lampa('');});
        button('Lampa Lite',function(){tvTarget=false;lampa('');});
        button('Пропустити',skip);
        select(0);
    }
    function lampa(error){
        draw('lampa',launched?'Повернулися з Lampa':'Майстер у Lampa',
            error||(launched?'У Lampa відкрий «Налаштування → Швидкий старт → Перевірити телевізор». Обирай лише потрібні доповнення.':
            'Якщо майстер вже є, відкрий «Швидкий старт» у налаштуваннях. Інакше зайди в «Розширення → Додати» та встав або введи адресу один раз.'),
            'play','Зміни підтверджуєш у Lampa.\nЧинні плагіни залишаються.',tvTarget?'LAMPA TV':'LAMPA LITE');
        var code=el('div',$('text'),'','https://vladzakius.github.io/q.js');code.id='code';
        if(launched) button('Завершити',function(){advance('Lampa відкрита. Зміни перевір у Lampa.');},true);
        button('Скопіювати й відкрити Lampa',function(){launch(tvTarget?'wizardTV':'wizard');},!launched);
        button('Майстер уже є',function(){launch(tvTarget?'lampaTV':'lampa');});
        if(!launched)button('Пропустити',skip);
        select(0);
    }
    var errors={
        permission:'Немає дозволу на встановлення. У налаштуваннях Android дозволь встановлення з цього джерела для QuickStart TV.',
        network:'Не вдалося завантажити APK. Перевір інтернет і доступ до GitHub.',
        mismatch:'Файл або назва пакета не збігаються з перевіреною версією. Встановлення заблоковано.',
        space:'Не вдалося зберегти APK. Перевір вільне місце на телевізорі.',
        installer:'Android не відкрив системний інсталятор. Перевір дозволи на встановлення.',
        cancelled:'Android не підтвердив встановлення. Можна повторити або пропустити цей крок.',
        interrupted:'Завантаження перервано. Під час завантаження залишайся в майстрі.'
    };
    window.receive=function(event,state){
        apps=state;
        if(event==='boot'){
            chosen=[!found(0),!found(1),true,true];plan();return;
        }
        if(event==='refresh'){if(page==='plan')plan();return;}
        if(event==='downloading'){
            draw('download','Завантажую '+appName(),'Підключення до GitHub…',current?'server':'play','Android попросить підтвердити\nвстановлення.','ВСТАНОВЛЕННЯ');
            busy=true;return;
        }
        if(errors[event]){installScreen(errors[event]);return;}
        if(event==='installed'||event==='present'){
            advance(appName()+(event==='installed'?' встановлено.':' вже є на ТВ.'));return;
        }
        if(event==='serverBack'){
            if(apps[2]&&!apps[1]) advance('TorrServe Silo відкрито. Налаштування ручне.');
            else scan();
            return;
        }
        if(event==='lampaBack'){launched=true;lampa('');return;}
        if(event==='unavailable'&&current===3){lampa('Відкрий Lampa з головного екрана й додай майстер за цією адресою.');return;}
        if(event==='ready'){
            draw('ready','Сервер працює','MatriX відповідає на телевізорі. Якщо Lampa ще не підключена, у «Швидкому старті» вибери «Підключити сервер».','server','127.0.0.1 · порт 8090','TORRSERVE');
            button('Далі',function(){advance('MatriX відповідає на цьому ТВ.');},true);select(0);return;
        }
        server(event);
    };
    window.progress=function(n){if(page==='download')$('text').textContent=n>=100?'Перевіряю APK…':n+' %';};
    window.remote=function(code){
        if(code==='back'){
            if(page==='plan'||page==='boot'||busy) send('exit');else plan();
            return;
        }
        if(busy||!targets.length) return;
        if(code==='prev'||code==='next')select(focus+(code==='next'?1:-1));
        if(code==='ok')handlers[focus]();
    };
})();
