const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DuskriseCliffs,CLIFF_ROOMS}=require('../dist/duskrise-cliffs.js');
const dt=1/60;
const step=(game,input={},frames=1)=>{for(let i=0;i<frames;i++)game.tick(dt,input);};
function findJump(room,from,to){
  for(const start of [0.1,0.3,0.5,0.7,0.9])
    for(const hold of [0,12,24,36,48,60])
      for(const double of [0,12,19,26,34]){
        const x=from.left+(from.right-from.left)*start;
        const game=new DuskriseCliffs();
        game.enter(room,x,from.y);
        const direction=Math.sign((to.left+to.right)/2-x);
        for(let frame=0;frame<90;frame++){
          step(game,{move:frame<hold?direction:0,jump:frame===0||frame===double,up:frame>1});
          if(game.hero.ground===to)return {x,hold,double,direction};
        }
      }
}
test('Each ascending and cavern exit shelf is reachable with playable jump inputs',()=>{
  for(const room of [0,2]){
    const {shelves}=CLIFF_ROOMS[room];
    for(let i=1;i<shelves.length;i++){
      assert.ok(findJump(room,shelves[i-1],shelves[i]),'room '+room+' shelf '+i);
    }
  }
});
test('Reina grabs from below, hangs, pulls herself up, and can let go',()=>{
  const game=new DuskriseCliffs(),shelf=game.room.shelves[1],p=game.hero;
  Object.assign(p,{x:shelf.left-19,y:shelf.y+53,vy:10,ground:null,jumps:1});
  step(game,{move:1});
  assert.equal(p.ledge?.shelf,shelf);
  const y=p.y;
  step(game,{},8);
  assert.equal(p.y,y);
  step(game,{up:true},30);
  assert.equal(p.ground,shelf);
  assert.equal(p.y,shelf.y);
  Object.assign(p,{x:shelf.left-19,y:shelf.y+53,vy:10,ground:null,jumps:1});
  step(game,{move:1});
  step(game,{down:true});
  assert.equal(p.ledge,null);
  assert.ok(p.vy>0);
});
test('Room exits connect the route in order, and the traverse leads left',()=>{
  const game=new DuskriseCliffs();
  for(let room=0;room<3;room++){
    const [x,y]=game.room.exit;
    game.enter(room,x,y);
    step(game);
    assert.equal(game.index,room+1);
  }
  const [x,y]=game.room.back;
  game.enter(3,x,y);
  step(game,{up:true});
  assert.equal(game.index,2);
  step(game);
  assert.equal(game.index,2);
  assert.ok(CLIFF_ROOMS[1].exit[0]<CLIFF_ROOMS[1].start[0]);
});
test('Loose shelves collapse and falls retry the current section',()=>{
  const game=new DuskriseCliffs(),loose=CLIFF_ROOMS[0].shelves[3];
  game.enter(0,470,loose.y);
  step(game,{},52);
  assert.equal(game.hero.ground,null);
  game.enter(1,600,540);
  step(game,{},70);
  assert.equal(game.index,1);
  assert.equal(game.hero.x,game.room.start[0]);
});
test('Cavern rockfall shows a warning before impact and harms Reina',()=>{
  const game=new DuskriseCliffs();
  game.enter(2,420,570);
  step(game,{},38);
  assert.ok(game.rock);
  assert.equal(game.hero.hp,100);
  step(game,{},51);
  assert.ok(game.hero.hp<100);
});
test('The summit guardian can be dodged and defeated by sword attacks',()=>{
  const game=new DuskriseCliffs();
  game.enter(3,700,404);
  const {boss,hero}=game;
  step(game);
  assert.equal(boss.phase,'tell');
  while(boss.timer>.12)step(game);
  step(game,{dodge:true},12);
  assert.equal(hero.hp,100);
  hero.x=730;
  hero.face=1;
  for(let i=0;i<45&&!game.cleared;i++){
    step(game,{attack:true},3);
    step(game,{},17);
    if(game.hero!==hero)break;
    hero.x=boss.x-75;
    hero.face=1;
  }
  assert.equal(game.cleared,true);
});
