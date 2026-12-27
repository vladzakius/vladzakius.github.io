/* Швидкий старт 0.1 — окремий модуль Lampa. ES5, Android TV.
 * No startup network, settings edits, playback hooks or telemetry.
 * User opens the check. Only a verified, previously empty local slot can be filled.
 * Plugin additions use the host API. Profile and address changes have separate undo.
 */
(function (w, d) {
    'use strict';
    var id = 'bq_quick_01', L = w.Lampa, tv = 'bqtv_check_v1';
    if (!L || w[id] || !L.SettingsApi || !L.Controller || !L.Storage) return;
    var A = L.SettingsApi, C = L.Controller, S = L.Storage;
    var base = 'https://vladzakius.github.io/', local = 'http://127.0.0.1:8090';
    var root, menu, detail, hint, index = 1, rows, question, installed = false;
    var generation = 0, stamp = 0, timer, request, pending = {}, outcome = '', state = '', checked, lastSlot;
    var css = "#bq_quick_01{position:fixed;top:0;left:0;width:100%;height:100%;z-index:2147483600;background:#081524;background:radial-gradient(ellipse at 95% 10%,#14374b 0%,#0a192a 50%,#07121f 94%);color:#f5f9ff;display:flex;flex-direction:column;justify-content:center;align-items:center;font-family:Arial,\"Segoe UI\",sans-serif;text-align:left;line-height:1.3;letter-spacing:normal;overflow:hidden;touch-action:manipulation}#bq_quick_01 *{box-sizing:border-box;line-height:inherit;letter-spacing:normal;font-size:1em;margin:0;padding:0;font-weight:400;text-transform:none}#bq_quick_01 .qa,#bq_quick_01 .ql,#bq_quick_01 .qh,#bq_quick_01 .qr,#bq_quick_01 .qi,#bq_quick_01 .qb,#bq_quick_01 .qt,#bq_quick_01 .qf,#bq_quick_01 .qs,#bq_quick_01 .qc,#bq_quick_01 .qv,#bq_quick_01 .qk{display:flex;align-items:center}#bq_quick_01 .qh,#bq_quick_01 .qa,#bq_quick_01 .qf{width:55.4em;justify-content:space-between}#bq_quick_01 .qh{margin-bottom:1.65em}#bq_quick_01 .qi{color:#7af2d5}#bq_quick_01 svg{width:1.5em;height:1.5em;flex:none;display:block}#bq_quick_01 .qh svg{width:2.05em;height:2.05em}#bq_quick_01 .qn{font-size:1.67em;letter-spacing:-.025em;margin-left:.47em;font-weight:700}#bq_quick_01 .qversion{color:#b3c7da;font-size:.88em;margin-left:.8em}#bq_quick_01 .qb{border:1px solid #506a7e;border-radius:.7em;padding:.63em .98em;font-size:.9em;cursor:pointer}#bq_quick_01 .qb svg{margin-right:.42em;width:1.15em;height:1.15em}#bq_quick_01 .qa{align-items:stretch}#bq_quick_01 .qm{width:28.5em}#bq_quick_01 .qr{border:1px solid #2a4255;border-radius:.78em;padding:0 1.05em;background:#12283a;height:3.95em;cursor:pointer}#bq_quick_01 .qr+.qr{margin-top:.47em}#bq_quick_01 .qr .qi{color:#b9d0e3;width:2.25em;flex:none}#bq_quick_01 .qr .qt{font-size:1.12em;font-weight:700;white-space:nowrap}#bq_quick_01 .qs{margin-left:auto;font-size:.89em;color:#c0d4e7;white-space:nowrap}#bq_quick_01 .qs:before{content:\"\";width:.49em;height:.49em;border-radius:50%;background:currentColor;margin-right:.44em}#bq_quick_01 .ok{color:#77ebc8}#bq_quick_01 .warn{color:#ffd38b}#bq_quick_01 .wait{color:#9acbff}#bq_quick_01 .qr.here{background:#81f0d5;color:#082333;border-color:#c2ffef;box-shadow:0 .2em 1.4em rgba(54,205,183,.12)}#bq_quick_01 .here .qi,#bq_quick_01 .here .qs{color:#103e42}#bq_quick_01 .qr.lock{background:#1b4050;border-color:#7cdecf;box-shadow:none;color:#eafffc}#bq_quick_01 .lock .qi,#bq_quick_01 .lock .qs{color:#97e8da}#bq_quick_01 .qp{width:25.5em;border:1px solid #38576b;border-radius:1.2em;background:#102639;padding:1.65em 1.78em;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}#bq_quick_01 .qp.ask{border-color:#87eed4}#bq_quick_01 .qc{font-size:.86em;color:#88edd5;font-weight:700;letter-spacing:.08em}#bq_quick_01 .qc svg{margin-right:.59em;width:1.48em;height:1.48em}#bq_quick_01 .qx{font-size:1.75em;line-height:1.12;font-weight:700;margin-top:.56em;letter-spacing:-.028em;overflow-wrap:break-word}#bq_quick_01 .qd{font-size:1.06em;line-height:1.42;color:#d1dfed;margin:.83em 0 .95em;white-space:pre-line;overflow-wrap:anywhere}#bq_quick_01 .qv{margin-top:auto;cursor:pointer;justify-content:center;min-height:2.96em;padding:.48em 1em;width:100%;background:#264458;color:#effaff;font-weight:700;border-radius:.72em;font-size:1.03em}#bq_quick_01 .qv svg{width:1.16em;height:1.16em;margin-left:.66em}#bq_quick_01 .ask .qv{background:#83f2d6;color:#062332}#bq_quick_01 .qf{margin-top:1.55em;color:#aec5d9;font-size:1em}#bq_quick_01 .qlegend,#bq_quick_01 .qmeta{font-size:.87em}#bq_quick_01 .qmeta{text-align:right;color:#bbd1e5}#bq_quick_01 .qlegend{display:flex;align-items:center}#bq_quick_01 .qkey{display:inline-block;border:1px solid #577387;color:#e0f2ff;font-weight:700;line-height:1.35;border-radius:.34em;padding:.12em .45em;margin-right:.5em}#bq_quick_01 .qkey+.qword{padding-right:1.25em}@media(max-aspect-ratio:6/5){#bq_quick_01 .qh,#bq_quick_01 .qa,#bq_quick_01 .qf{width:22.5em}#bq_quick_01 .qh{margin-bottom:1em}#bq_quick_01 .qn{font-size:1.28em}#bq_quick_01 .qversion{font-size:.75em}#bq_quick_01 .qa,#bq_quick_01 .qf{flex-direction:column}#bq_quick_01 .qm,#bq_quick_01 .qp{width:100%}#bq_quick_01 .qr{height:3.1em;padding:0 .78em}#bq_quick_01 .qr+.qr{margin-top:.34em}#bq_quick_01 .qr .qi{width:1.8em}#bq_quick_01 .qr .qt{font-size:.98em}#bq_quick_01 .qs{font-size:.82em}#bq_quick_01 .qp{margin-top:1em;padding:1em 1.2em;min-height:15.8em}#bq_quick_01 .qc{font-size:.77em}#bq_quick_01 .qx{font-size:1.36em}#bq_quick_01 .qd{font-size:.95em;margin:.6em 0 .85em}#bq_quick_01 .qv{font-size:.94em;min-height:2.6em}#bq_quick_01 .qlegend{display:none}#bq_quick_01 .qf{margin-top:1em}}";
    var paths = {
        logo:'M3 5h18v13H3z M8 21h8 M7 11l3 3 6-6',
        back:'M10 5l-7 7 7 7 M3 12h18',
        star:'M12 2l3 6.6 7 .8-5.2 4.9 1.3 7-6.1-3.5-6.1 3.5 1.3-7L2 9.4l7-.8z',
        server:'M3 3h18v7H3z M3 14h18v7H3z M7 6.5h1 M7 17.5h1 M16 6.5h1 M16 17.5h1',
        search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6',
        play:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M10 8l6 4-6 4z',
        tune:'M3 7h4 M11 7h10 M3 17h10 M17 17h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
        arrow:'M4 12h16 M14 6l6 6-6 6', tick:'M4 12l5 5L20 6'
    };
    function icon(name) {
        return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
    }
    function el(p, cls, value) {
        var e = d.createElement('div');
        e.className = cls;
        if (value !== undefined) e.textContent = value;
        p.appendChild(e);
        return e;
    }
    function button(p, cls, value, run) {
        var e = el(p, cls, value);
        e.setAttribute('role','button');
        e.onclick = function (ev) { ev.stopPropagation(); run(); };
        return e;
    }
    function read(k) { var x = S.get(k, ''); return x == null ? '' : String(x); }
    function field(k) {
        try { if (S.field) { var v = S.field(k); if (v != null && v !== '') return String(v); } } catch (e) {}
        return read(k);
    }
    function has(name) { try { return !!(A.getComponent && A.getComponent(name)); } catch (e) { return false; } }
    function slot() { return field('torrserver_use_link') === 'two' ? 'torrserver_url_two' : 'torrserver_url'; }
    function config() {
        var k = slot(), a = read(k).trim(), b = read(k === 'torrserver_url' ? 'torrserver_url_two' : 'torrserver_url').trim();
        return {key:k, url:a || b, fallback:!a && !!b, auth:field('torrserver_auth') === 'true'};
    }
    function endpoint(s) {
        var u = s.replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
        // Do not echo URLs with credentials, custom paths, tokens or query parameters.
        return /^https?:\/\/(?:[a-z0-9_.-]+|\[[a-f\d:]+\])(?::\d{1,5})?$/i.test(u) ? u : '';
    }
    function localOnly(u) { return /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(u); }
    function stop() {
        stamp++;
        w.clearTimeout(timer);
        if (request) { try { request.clear(); } catch (e) {} request = null; }
    }
    function probe() {
        stop();
        var token = stamp, cfg = config(), u = cfg.url ? endpoint(cfg.url) : local;
        checked = cfg; lastSlot = cfg.key;
        function end(result) {
            if (!root || token !== stamp) return;
            stop();
            state = result;
            redraw();
        }
        if (cfg.auth) return end('protected');
        if (!u || !L.Reguest) return end('skip');
        state = 'busy'; redraw();
        timer = w.setTimeout(function () { end('miss'); }, 4900);
        try {
            request = new L.Reguest();
            request.timeout(4100);
            request.native(u + '/echo', function (v) {
                var ok = typeof v === 'string' && /^(?:TorrServer[ .-])?MatriX[. -]\d[\w. +-]{0,56}$/i.test(v.trim());
                end(ok ? (cfg.url ? 'alive' : 'found') : 'unknown');
            }, function (e) {
                end(e && (Number(e.status) === 401 || Number(e.status) === 403) ? 'auth' : 'miss');
            }, false, {dataType:'text'});
        } catch (e) { end('miss'); }
    }

    // Only remember the two profile options and the name of the empty address slot.
    // No user URL, list of plugins, login, password or API key enters the journal.
    var codecs = {auto:'Авто', any:'Будь-який', hevc:'HEVC', avc:'H.264', av1:'AV1'};
    function valid(k,v) {
        if (v === '') return true;
        if (k === 'bq_codec') return Object.prototype.hasOwnProperty.call(codecs,v);
        if (k === 'bq_warm') return v === 'true' || v === 'false';
        return (k === 'torrserver_url' || k === 'torrserver_url_two') && v === local;
    }
    function saved(name) {
        try {
            var raw = w.localStorage.getItem(id + name);
            if (!raw) return null;
            var obj = JSON.parse(raw);
            if (!Array.isArray(obj) || !obj.length || obj.length > 2) return null;
            for (var i = 0; i < obj.length; i++) {
                var x = obj[i];
                if (!x || typeof x.old !== 'string' || !valid(x.k,x.old) || !valid(x.k,x.to)) return null;
                if (name === 'profile') {
                    if (!(x.k === 'bq_codec' && x.to === 'avc' || x.k === 'bq_warm' && x.to === 'true')) return null;
                } else if (x.old !== '' || x.to !== local || obj.length !== 1) return null;
            }
            return obj;
        } catch (e) { return null; }
    }
    function write(k,v) {
        if (!valid(k,v)) throw Error('bad option');
        var error = false;
        if (!v && S.erase) S.erase(k);
        else S.set(k, v, false, function () { error = true; });
        if (error || read(k) !== v || (S.value && String(S.value(k,'')) !== v)) throw Error('write');
    }
    function unchanged(list, key) {
        return list.every(function (a) { return read(a.k) === a[key]; });
    }
    function change(name, list, undo) {
        var key = id + name, start = undo ? 'to' : 'old', finish = undo ? 'old' : 'to', i = -1;
        if (!list || !list.length || !unchanged(list,start)) { redraw(); return message('Параметри змінилися. Перевір їх ще раз.'); }
        try {
            var ls = w.localStorage, old = ls.getItem(key), mark = JSON.stringify(list);
            if (undo && old !== mark) throw Error('stale');
            if (!undo) {
                ls.setItem(key,mark);
                if (ls.getItem(key) !== mark) throw Error('save');
            }
            for (i = 0; i < list.length; i++) write(list[i].k,list[i][finish]);
            if (undo) ls.removeItem(key);
        } catch (e) {
            var partial = false;
            for (var j = Math.min(i,list.length - 1); j >= 0; j--) {
                try { if (read(list[j].k) === list[j][finish]) write(list[j].k,list[j][start]); } catch (ignore) { partial = true; }
            }
            try { if (!undo && !partial && ls && old !== undefined) { if (old === null) ls.removeItem(key); else ls.setItem(key,old); } } catch (ignored) {}
            return message(partial ? 'Частину змін не вдалося скасувати. Перевір параметри Lampa.' : 'Не вдалося зберегти. Перевір пам’ять і параметри Lampa.');
        }
        if (name === 'server') { if (outcome !== 'busy') outcome = ''; probe(); }
        else redraw();
        message(undo ? 'Попередні параметри повернуто' : 'Зміни збережено на цьому ТВ');
    }
    function message(s) { if (L.Noty && L.Noty.show) L.Noty.show(s); }
    function link() {
        var c = config();
        if (state !== 'found' || c.url || c.auth || c.key !== lastSlot) return probe();
        change('server',[{k:c.key,old:'',to:local}],false);
    }
    function go(name) {
        if (L.Settings && L.Settings.create) {
            try { L.Settings.create(name); return; } catch (e) {}
        }
        message('Відкрий потрібний пункт у налаштуваннях Lampa');
        exit();
    }
    function pluginInfo(video) {
        var p = L.Plugins, name = video ? 'tv.js' : 'b.js', version = Number(w.bq_version);
        var active = video ? has(tv) : has('best_quality') && version > 0;
        var known = video ? !!w[tv] : !!(w.best_quality_plugin || version);
        var off = false, seen = known, can = false;
        function check(row) {
            var u = typeof row === 'string' ? row : (row && row.url) || '';
            if (typeof u !== 'string') return;
            u = u.trim().toLowerCase().split(/[?#]/)[0].replace(/^https?:\/\//,'');
            if (u === 'vladzakius.github.io/' + name || (!video && u === 'vladzakius.github.io/b2.js')) {
                seen = true;
                if (row.status === 0 || row.status === '0' || row.status === false) off = true;
            }
        }
        try {
            p.get().forEach(check);
            if (p.awaits) p.awaits().forEach(check);
            if (p.loaded) p.loaded().forEach(check);
            can = !!p.add && !(w.lampa_settings && w.lampa_settings.plugins_use === false);
        } catch (e) {}
        return {active:active, version:version, known:seen, off:off, can:can, url:base + name, name:name};
    }
    function add(video) {
        var info = pluginInfo(video), p = L.Plugins, session = generation;
        if (info.active || info.known || !info.can || pending[info.name]) return redraw();
        function insert() {
            var a = pluginInfo(video);
            if (a.known || a.active || !a.can || pending[a.name]) return;
            pending[a.name] = true;
            try {
                p.add({url:a.url, status:1, name:video ? 'Тест відео' : 'Найкраща якість'});
            } catch (e) { pending[a.name] = false; message('Не вдалося додати плагін'); }
            var count = 0;
            function refresh() {
                var ok = pluginInfo(video).active;
                if (ok || ++count >= 24) pending[a.name] = false;
                else w.setTimeout(refresh,350);
                if (session === generation && root) redraw();
            }
            refresh();
        }
        if (L.ParentalControl && L.ParentalControl.personal) L.ParentalControl.personal('extensions',insert,false,true);
        else if (String(S.get('parental_control_personal','[]')).indexOf('extensions') >= 0) message('Додай плагін через меню розширень Lampa');
        else insert();
    }
    function row(pict, name, status, tone, title, text, action, run, ask) {
        rows.push({pict:pict, name:name, status:status, tone:tone, title:title, text:text, action:action, run:run, ask:ask});
    }
    function next() { move(1); }
    function retry() { probe(); }
    function pluginRow(video) {
        var x = pluginInfo(video), pic = video ? 'play' : 'star', label = video ? 'Тест відео' : 'Найкраща якість';
        if (x.active) {
            if (video) row(pic,label,'Доступний','ok','Перевір плавність','Почни з 1080p. Якщо помітиш навіть легкі ривки, відзнач їх у тесті. Він працює всередині Lampa.','Відкрити тест',function () { go(tv); });
            else row(pic,label,'Активний','ok','Плагін працює','Завантажено версію ' + x.version + '. Повторно додавати її не потрібно. Мову, історію та плеєр залишаємо без змін.','До сервера',next);
        } else if (pending[x.name]) row(pic,label,'Додаємо','wait','Завантаження','Чекаємо, доки Lampa запустить розширення.','Оновити стан',redraw);
        else if (x.known || !x.can) {
            row(pic,label,x.off ? 'Вимкнено' : 'Неактивний','warn',x.known ? 'Перевір розширення' : 'Перевір версію Lampa',
                x.known ? 'Розширення є у списку. Перевір його в меню розширень і перезапусти Lampa. Другу копію не додаємо.' :
                'У цій збірці не вдалося перевірити список плагінів. Відкрий розділ розширень вручну.','Оновити стан',redraw);
        } else row(pic,label,'Додати','wait',video ? 'Окремий тест' : 'Додати плагін?',
            'Lampa завантажить і запустить розширення з адреси\n' + x.url + '\nВидалити його можна в меню розширень.',
            'Додати ' + x.name,function () { add(video); },true);
    }
    function serverRow() {
        var a = checked, savedSlot = saved('server'), undo = savedSlot && unchanged(savedSlot,'to') && a.key === savedSlot[0].k && a.url === local;
        var label = 'TorrServer';
        function server(status,tone,title,text,action,fn,ask) {
            row('server',label,status,tone,title,text,action || 'Перевірити ще раз',fn || retry,ask);
        }
        if (state === 'busy') return server('Перевірка','wait','Шукаю відповідь',a.url ? 'Перевіряю сервер за адресою з Lampa.' : 'Перевіряю стандартний порт на цьому телевізорі.','Оновити',retry);
        if (state === 'found') return server('Знайдено','ok','Сервер знайдено','TorrServer працює на цьому телевізорі. Підключити його до Lampa? Адресу вводити не потрібно.','Підключити сервер',link,true);
        if (undo) return server(state === 'alive' ? 'Підключено' : 'Перевір',state === 'alive' ? 'ok' : 'warn',
            state === 'alive' ? 'Сервер відповідає' : 'Перевір з’єднання',
            (state === 'alive' ? 'Lampa підключена до сервера на ТВ.' : 'Відповідь сервера не підтверджено.') + ' Далі обери «Пошук» стрілкою вниз.',
            'Скасувати підключення',function () { change('server',savedSlot,true); },true);
        if (state === 'alive') return server('Відповідає','ok','Сервер відповідає',
            (localOnly(endpoint(a.url)) ? 'Використовується сервер на цьому ТВ.' : 'Сервер за адресою з Lampa відповідає.') + (a.fallback ? ' Активне поле порожнє. Перевір вибір адреси.' : ' Адреса без змін. Далі обери «Пошук» стрілкою вниз.'));
        if (state === 'auth' || state === 'protected') return server('Вхід','warn','Сервер із паролем',
            'Перевір доступ у налаштуваннях TorrServer. Майстер не читає пароль і не змінює збережену адресу.');
        if (state === 'unknown' || state === 'skip') return server('Не визначено','warn','Потрібна перевірка',
            state === 'skip' ? 'Автоматична перевірка цієї адреси недоступна. Збережені дані залишаються без змін.' : 'Є відповідь, але версію TorrServer не розпізнано. Перевір налаштування сервера.');
        server('Без відповіді','warn','Перевір TorrServe',
            a.url ? 'Сервер за збереженою адресою не відповів. Перевір його запуск і з’єднання. Адресу збережено.' :
                'Відкрий TorrServe на ТВ та запусти сервер. Якщо сервер на іншому пристрої, укажи його адресу в Lampa.');
    }
    var searchSeq = 0, searchTimer;
    function runSearch() {
        if (outcome === 'busy') return;
        var seq = ++searchSeq;
        outcome = 'busy'; redraw();
        function end(value) {
            if (!root || seq !== searchSeq) return;
            searchSeq++;
            w.clearTimeout(searchTimer);
            outcome = value; redraw();
        }
        searchTimer = w.setTimeout(function () { end('fail'); },16000);
        try {
            L.Parser.get({search:'Sintel',from_search:true},function (reply) {
                var data = reply && (reply.Results || reply.results || reply.data || reply);
                if (!Array.isArray(data) || reply.error || reply.Error) return end('fail');
                end(data.length ? 'ok' : 'empty');
            },function () { end('fail'); });
        } catch (e) { end('fail'); }
    }
    function searchRow() {
        var type = field('parser_torrent_type') || 'jackett', which = field('parser_use_link') || 'one';
        var impl = type === 'torrserver' ? 'TorrServer' : type === 'prowlarr' ? 'Prowlarr' : type === 'jackett' ? 'Jackett' : '';
        var k = type + '_url', linked = impl && (type === 'torrserver' ? read(slot()).trim() :
            (which !== 'two' && field(k).trim() || which !== 'one' && field(k + '_two').trim()));
        function item(status,tone,title,text,action,run,ask) { row('search','Пошук',status,tone,title,text,action,run,ask); }
        if (!impl || !linked || !L.Parser || !L.Parser.get) return item(impl && !linked ? 'Немає адреси' : 'Вручну','warn',
            'Налаштуй пошук',impl && !linked ? 'Для вибраного джерела ' + impl + ' бракує адреси. Перевір його в налаштуваннях Lampa.' :
            'Цю версію пошуку майстер не розпізнає. Перевір налаштування парсера в Lampa.','До тесту відео',next);
        if (outcome === 'busy') return item('Перевірка','wait','Чекаю відповіді','Lampa виконує пробний запит. Це може тривати кілька секунд.','До тесту відео',next);
        if (outcome === 'ok' || outcome === 'empty') return item(outcome === 'ok' ? 'Працює' : '0 збігів',outcome === 'ok' ? 'ok' : 'wait',
            'Пошук відповів',outcome === 'ok' ? 'Є результати пробного пошуку. Відео не запускалось.' : 'Запит виконано, збігів немає. Це не підтверджує наявність відео.','До тесту відео',next);
        item(outcome === 'fail' ? 'Помилка' : 'Є адреса',outcome === 'fail' ? 'warn':'wait',outcome === 'fail' ? 'Перевір джерело' : 'Пробний пошук',
            (outcome === 'fail' ? 'Немає коректної відповіді. ' : '') + 'Lampa надішле «Sintel» у вибране джерело (' + impl + '). Відео не запуститься.',
            outcome === 'fail' ? 'Повторити пошук' : 'Перевірити пошук',runSearch,true);
    }
    function profileRow() {
        var a = pluginInfo(false), save = saved('profile'), codec = a.active ? read('bq_codec') : '', warm = a.active ? read('bq_warm') : '';
        function item(status,tone,title,text,action,fn,ask) { row('tune','Профіль',status,tone,title,text,action,fn,ask); }
        if (!a.active || a.version !== 48 || !valid('bq_codec',codec) || !valid('bq_warm',warm)) {
            return item('Вручну','','Залишаємо як є','Зміна профілю доступна для «Найкращої якості» версії 48. Перевір активне розширення.','До розширення',next);
        }
        if (save && unchanged(save,'to')) return item('Змінено','ok','Профіль збережено',
            'Можна повернути параметри, змінені майстром. Мова озвучки, плеєр і вибір роздільності збережуться.',
            'Повернути попередні',function () { change('profile',save,true); },true);
        var changes = [];
        if (codec !== 'avc') changes.push({k:'bq_codec',old:codec,to:'avc'});
        if (warm === 'false') changes.push({k:'bq_warm',old:warm,to:'true'});
        if (!changes.length) return item('H.264','ok','Профіль уже обрано','Плагін надає перевагу H.264. Буферизацію перед стартом увімкнено.','Закрити',exit);
        if (save) return item('Вручну','wait','Є ручні зміни','Майстер збереже твої ручні зміни. Видалити лише стару копію профілю, щоб можна було спробувати новий?',
            'Забути стару копію',function () {
                try {
                    if (JSON.stringify(save) === w.localStorage.getItem(id + 'profile') && !unchanged(save,'to')) w.localStorage.removeItem(id + 'profile');
                } catch (ignore) { message('Не вдалося видалити копію'); }
                redraw();
            },true);
        var note = (codec !== 'avc' ? 'Кодек  ' + codecs[codec || 'auto'] + '  →  H.264\n' : '') + (warm === 'false' ? 'Буферизація  →  увімкнути\n' : '');
        item(codecs[codec || 'auto'],'wait','Якщо є ривки',note + 'Це перевага під час пошуку. Мову, плеєр і роздільність не змінюємо.',
            'Спробувати профіль',function () { change('profile',changes,false); },true);
    }
    function redraw() {
        if (!root) return;
        rows = [];
        pluginRow(false); serverRow(); searchRow(); pluginRow(true); profileRow();
        menu.textContent = '';
        rows.forEach(function (r,i) {
            var entry = button(menu,'qr',undefined,function () {
                if (index === i) enter();
                else { question = null; index = i; highlight(); }
            });
            el(entry,'qi').innerHTML = icon(r.pict);
            el(entry,'qt',r.name);
            el(entry,'qs ' + r.tone,r.status);
            r.entry = entry;
        });
        highlight();
    }
    function highlight() {
        if (!root || !rows[index]) return;
        rows.forEach(function (r,i) {
            r.entry.className = 'qr' + (i === index ? (question ? ' here lock' : ' here') : '');
            r.entry.setAttribute('aria-current',i === index ? 'true':'false');
        });
        var r = question || rows[index];
        detail.className = question ? 'qp ask' : 'qp';
        detail.textContent = '';
        var badge = el(detail,'qc');
        badge.innerHTML = icon(question ? 'tick' : r.pict);
        el(badge,'',question ? 'ПІДТВЕРДЖЕННЯ' : ['РОЗШИРЕННЯ','З’ЄДНАННЯ','ДЖЕРЕЛО','ВІДТВОРЕННЯ','ЯКІСТЬ ВІДЕО'][index]);
        var undoLink = question && r.action === 'Скасувати підключення';
        el(detail,'qx',undoLink ? 'Прибрати адресу?' : r.title);
        el(detail,'qd',undoLink ? 'Lampa втратить підключення до місцевого сервера. Сам TorrServe залишиться на телевізорі.' : r.text);
        var action = button(detail,'qv',question ? (r.action === 'Скасувати підключення' ? 'Так, прибрати адресу' : 'Підтвердити') : r.action,enter);
        action.innerHTML += icon(question ? 'tick' : 'arrow');
        hint.textContent = question ? 'Назад скасує дію' : (has('remote_configuration') ? 'Віддалена конфігурація доступна' : 'Віддалений доступ не визначено');
    }
    var guard = 0;
    function enter() {
        if (!root || !rows.length || Date.now() < guard) return;
        var r = question || rows[index];
        if (r.ask && !question) {
            question = r;
            guard = Date.now() + 330;
            highlight(); return;
        }
        question = null;
        guard = Date.now() + 280;
        r.run();
        if (root) highlight();
    }
    function move(n) {
        if (!root) return;
        question = null;
        index = (index + n + rows.length) % rows.length;
        highlight();
    }
    function size() {
        if (!root) return;
        var x = w.innerWidth || 960, y = w.innerHeight || 540;
        root.style.fontSize = (x / y <= 1.2 ? Math.min(x / 24, y / 41) : Math.min(x / 62,y / 34)) + 'px';
    }
    function hide() {
        if (!root) return;
        generation++; searchSeq++;
        w.clearTimeout(searchTimer); stop();
        w.removeEventListener('resize',size);
        d.removeEventListener('visibilitychange',visibility);
        if (root.parentNode) root.parentNode.removeChild(root);
        root = menu = detail = question = hint = checked = null;
        rows = [];
    }
    function exit() {
        if (!root) return;
        hide();
        C.toggle('settings_component');
    }
    function back() {
        if (question) { question = null; guard = 0; highlight(); }
        else exit();
    }
    function visibility() { if (d.hidden) exit(); }
    function open() {
        if (root) return;
        generation++; index = 1; question = null; guard = 0; outcome = ''; rows = [];
        root = el(d.body,'');
        root.id = id; root.setAttribute('role','dialog'); root.setAttribute('aria-label','Швидкий старт');
        var h = el(root,'qh'), b = el(h,'ql');
        el(b,'qi').innerHTML = icon('logo');
        el(b,'qn','Швидкий старт');
        el(b,'qversion','0.1');
        var close = button(h,'qb',undefined,back);
        close.innerHTML = icon('back'); el(close,'','Назад');
        var panel = el(root,'qa');
        menu = el(panel,'qm'); detail = el(panel,'qp');
        var foot = el(root,'qf'), legend = el(foot,'qlegend');
        el(legend,'qkey','↑ ↓'); el(legend,'qword','Вибрати');
        el(legend,'qkey','OK'); el(legend,'qword','Відкрити');
        hint = el(foot,'qmeta');
        size();
        w.addEventListener('resize',size);
        d.addEventListener('visibilitychange',visibility);
        try { probe(); C.toggle(id); }
        catch (error) { hide(); message('Не вдалося прочитати параметри Lampa'); }
    }
    function install() {
        if (installed) return;
        installed = true;
        var style = d.createElement('style');
        style.id = id + '_css'; style.textContent = css;
        (d.head || d.documentElement).appendChild(style);
        function up() { move(-1); }
        function down() { move(1); }
        C.add(id,{toggle:highlight,up:up,down:down,left:up,right:down,enter:enter,back:back,
            gone:function (name) { if (name !== id) hide(); }});
        A.addComponent({component:id,name:'Швидкий старт',icon:icon('logo')});
        A.addParam({component:id,param:{name:id + '_open',type:'button'},
            field:{name:'Перевірити телевізор',description:'Плагіни, пошук і профіль. Перевіримо адресу TorrServer або порт 8090 на ТВ. Зміни лише після підтвердження.'},
            onRender:function (item) { item.on('hover:enter',open); }});
    }
    w[id] = true;
    if (w.appready) install();
    else if (L.Listener && L.Listener.follow) L.Listener.follow('app',function (e) { if (e && e.type === 'ready') install(); });
})(window,document);
