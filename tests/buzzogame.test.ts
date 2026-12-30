import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BuzzoGame, parentOrigin} from '../assets/scripts/platform/BuzzoGame';

test('只允许固定生产/预览配对与同端口本机站点',()=>{
  assert.equal(parentOrigin('https://parcel-pal.buzzogame.com'),'https://buzzogame.com');
  assert.equal(parentOrigin('https://preview-parcel-pal.buzzogame.com'),'https://preview.buzzogame.com');
  assert.equal(parentOrigin('http://parcel-pal.localhost:4123'),'http://localhost:4123');
  for (const origin of ['https://parcel-pal.buzzogame.com.evil','http://parcel-pal.buzzogame.com',
    'http://parcel-pal.localhost:80','https://preview-cozy-cat.buzzogame.com','null'])
    assert.equal(parentOrigin(origin),undefined);
});

test('单会话顺序、回执、活动开关、暂停叠加、回合与销毁',()=>{
  const site = 'https://preview.buzzogame.com';
  const session = 'a22fc65f-c571-4789-bc7f-cb8c867bba19';
  const events: {type:string;seq:number;state?:{running?:boolean}}[] = [];
  const handlers = new Map<string,(payload:object)=>void>();
  const parent = {postMessage(data:typeof events[number],target:string) {
    assert.equal(target,site);
    events.push(data);
  }};
  let captured = 0, cancelled = 0;
  const canvas = {style:{},setPointerCapture(id:number){captured=id;}};
  const env = globalThis as Record<string,unknown>;
  env.window = {parent,addEventListener:(name:string,fn:(payload:object)=>void)=>handlers.set(name,fn),
    removeEventListener:(name:string)=>handlers.delete(name)};
  env.location = {origin:'https://preview-parcel-pal.buzzogame.com',search:''};
  env.document = {getElementById:()=>canvas,documentElement:{},hidden:false};
  let stopped = 0;
  try {
    const bridge = BuzzoGame.connect({start:lang=>lang,sync(){},cancel(){cancelled++;},destroy(){stopped++;}})!;
    const send = (seq:number,type:string,fields={},origin=site,source:object=parent) =>
      handlers.get('message')?.({origin,source,data:{version:1,type,seq,session,...fields}});
    const init = {width:393,height:852,language:'en',blocked:false,muted:true};
    send(1,'INIT',init,site+'.invalid');
    send(1,'INIT',init,site,{});
    send(2,'INIT',init);
    assert.equal(events.length,1);
    send(1,'INIT',init);
    send(2,'PAUSE',{session:'b'+session.slice(1),reason:'menu'});
    send(3,'DESTROY');
    assert.equal(events.length,2);
    bridge.playable(); bridge.playable();
    const press = {type:'pointerdown',target:canvas,pointerId:1,isPrimary:true,button:0,pointerType:'mouse'};
    handlers.get('pointerdown')!({...press,isTrusted:false});
    assert.equal(events.length,3);
    handlers.get('pointerdown')!({...press,isTrusted:true});
    assert.equal(captured,1);
    handlers.get('pointerup')!({...press,type:'pointerup',isTrusted:true,clientX:-1});
    assert.equal(cancelled,1);
    handlers.get('pointerdown')!({...press,isTrusted:true});
    handlers.get('pointermove')!({...press,type:'pointermove',isTrusted:true,buttons:1});
    assert.equal(cancelled,1);
    handlers.get('pointermove')!({...press,type:'pointermove',isTrusted:true,buttons:0});
    assert.equal(cancelled,2);
    handlers.get('pointerdown')!({...press,isTrusted:true});
    bridge.begin(); bridge.begin();
    send(2,'SET_ACTIVITY',{enabled:true});
    env.innerWidth=393; env.innerHeight=852;
    handlers.get('pointerup')!({...press,type:'pointerup',isTrusted:true,clientX:20,clientY:40});
    assert.equal(cancelled,2);
    bridge.pauseDialog(true);
    send(3,'PAUSE',{reason:'menu'});
    send(4,'RESUME');
    assert.equal(events.at(-1)?.state?.running,false);
    bridge.pauseDialog(false);
    send(5,'SET_MUTED',{muted:'false'});
    assert.equal(events.at(-1)?.type,'NACK');
    bridge.end('win'); bridge.end('win');
    bridge.begin(); bridge.end('abandoned');
    send(6,'DESTROY');
    send(7,'RESUME');
    assert.equal(stopped,1);
    assert.equal(handlers.size,0);
    assert.deepEqual(events.slice(1).map(e=>e.seq),Array.from({length:events.length-1},(_,i)=>i+1));
    assert.deepEqual(events.map(e=>e.type),['BRIDGE_READY','ACK','GAME_READY','FIRST_INTERACTION',
      'GAME_START','ACK','PLAY_ACTIVITY','GAME_PAUSED','ACK','ACK','GAME_RESUMED','NACK','GAME_END',
      'GAME_START','GAME_END','ACK']);
  } finally {
    delete env.window; delete env.location; delete env.document;
    delete env.innerWidth; delete env.innerHeight;
  }
});
