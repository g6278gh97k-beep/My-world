(()=> {
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d');
const coords=document.getElementById('coords'),modeLabel=document.getElementById('mode'),toast=document.getElementById('toast');
const TILE_W=56,TILE_H=28,HEIGHT=13,WORLD=34;
const colors={grass:'#79ad62',soil:'#9b704c',stone:'#929b9b',wood:'#a87546'};
const names=['草','土','石','木'];
let world=[],player={x:16,z:16},selected=0,keys={},camera={x:0,y:0},lastToast=0;
function makeWorld(){world=Array.from({length:WORLD},(_,x)=>Array.from({length:WORLD},(_,z)=>{
 const n=Math.sin(x*.43)*Math.cos(z*.37)+Math.sin((x+z)*.21)*.45;
 return {type:(x<2||z<2||x>WORLD-3||z>WORLD-3)?'stone':n>.8?'stone':n<-.45?'soil':'grass',height:Math.max(0,Math.floor((n+1.3)*1.1)),tree:Math.sin(x*13+z*7)>.985};
}));}
function resize(){const d=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.floor(innerWidth*d);canvas.height=Math.floor(innerHeight*d);ctx.setTransform(d,0,0,d,0,0);draw();}
function iso(x,z){return {x:(x-z)*TILE_W/2+innerWidth/2-camera.x,y:(x+z)*TILE_H/2+innerHeight*.40-camera.y};}
function poly(points,fill,stroke){ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function diamond(p,w,h,c){poly([{x:p.x,y:p.y},{x:p.x+w/2,y:p.y+h/2},{x:p.x,y:p.y+h},{x:p.x-w/2,y:p.y+h/2}],c,'#294b3b35');}
function drawBlock(x,z,t,h){const p=iso(x,z),w=TILE_W,hh=TILE_H,up=p.y-h*HEIGHT;
 diamond({x:p.x,y:up},w,hh,colors[t]||colors.grass);
 poly([{x:p.x-w/2,y:up+hh/2},{x:p.x,y:up+hh},{x:p.x,y:up+hh+hh*.72},{x:p.x-w/2,y:up+hh/2+hh*.72}],shade(colors[t]||colors.grass,-24),'#294b3b25');
 poly([{x:p.x,y:up+hh},{x:p.x+w/2,y:up+hh/2},{x:p.x+w/2,y:up+hh/2+hh*.72},{x:p.x,y:up+hh+hh*.72}],shade(colors[t]||colors.grass,-40),'#294b3b25');
 if(t==='grass'&&h>0){ctx.fillStyle='#ffffff12';ctx.fillRect(p.x-2,up+4,4,2);}
 if(world[x][z].tree&&t==='grass'){ctx.fillStyle='#735239';ctx.fillRect(p.x-3,up-20,6,22);ctx.fillStyle='#3f8050';ctx.beginPath();ctx.arc(p.x,up-25,13,0,Math.PI*2);ctx.fill();ctx.fillStyle='#70a965';ctx.beginPath();ctx.arc(p.x-5,up-31,8,0,Math.PI*2);ctx.fill();}
}
function shade(hex,amt){let n=parseInt(hex.slice(1),16),r=Math.max(0,Math.min(255,(n>>16)+amt)),g=Math.max(0,Math.min(255,((n>>8)&255)+amt)),b=Math.max(0,Math.min(255,(n&255)+amt));return '#'+((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');}
function draw(){if(!ctx)return;ctx.clearRect(0,0,innerWidth,innerHeight);const sky=ctx.createLinearGradient(0,0,0,innerHeight);sky.addColorStop(0,'#8bc4d1');sky.addColorStop(.55,'#c6dcae');sky.addColorStop(1,'#e3d7a9');ctx.fillStyle=sky;ctx.fillRect(0,0,innerWidth,innerHeight);
 // distant hills
 ctx.fillStyle='#789d79';ctx.beginPath();ctx.moveTo(0,innerHeight*.38);for(let x=0;x<=innerWidth;x+=30)ctx.lineTo(x,innerHeight*.32+Math.sin(x*.009)*25+Math.sin(x*.021)*12);ctx.lineTo(innerWidth,innerHeight);ctx.lineTo(0,innerHeight);ctx.fill();
 for(let s=0;s<WORLD*2;s++){for(let x=0;x<WORLD;x++){let z=s-x;if(z<0||z>=WORLD)continue;const b=world[x][z];drawBlock(x,z,b.type,b.height);}}
 const p=iso(player.x,player.z),h=world[player.x][player.z].height;
 // simple adventurer
 ctx.fillStyle='#263d3b';ctx.beginPath();ctx.ellipse(p.x,p.y+3,9,4,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#354b65';ctx.fillRect(p.x-6,p.y-h*HEIGHT-22,12,19);
 ctx.fillStyle='#e9c49a';ctx.beginPath();ctx.arc(p.x,p.y-h*HEIGHT-28,7,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#2c3a35';ctx.fillRect(p.x-7,p.y-h*HEIGHT-35,14,5);
 coords.textContent='X '+player.x+' / Z '+player.z;
}
function notify(s){toast.textContent=s;lastToast=Date.now();}
function move(dx,dz){const nx=Math.max(1,Math.min(WORLD-2,player.x+dx)),nz=Math.max(1,Math.min(WORLD-2,player.z+dz));player.x=nx;player.z=nz;draw();}
function build(){const b=world[player.x][player.z];if(b.height<5){b.height++;b.type=names[selected]==='草'?'grass':names[selected]==='土'?'soil':names[selected]==='石'?'stone':'wood';notify(names[selected]+'ブロックを設置');}else notify('ここにはこれ以上置けない');draw();}
function mine(){const b=world[player.x][player.z];if(b.height>0){b.height--;notify('ブロックを1つ回収');}else notify('これ以上回収できない');draw();}
function save(){try{localStorage.setItem('orenoworld-save',JSON.stringify({world,player,selected}));notify('ワールドをセーブした');}catch(e){notify('この環境ではセーブできなかった');}}
function load(){try{const s=JSON.parse(localStorage.getItem('orenoworld-save'));if(s&&s.world&&s.player){world=s.world;player=s.player;selected=s.selected||0;notify('前回のワールドを読み込んだ');return true;}}catch(e){}return false;}
function select(n){selected=n;document.querySelectorAll('.slot').forEach((el,i)=>el.classList.toggle('selected',i===n));}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(k>='1'&&k<='4'){select(Number(k)-1);return;}if(k==='p'){save();return;}if(k==='e'){build();return;}if(k==='q'){mine();return;}if(keys[k])return;keys[k]=true;const moves={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};if(moves[k])move(...moves[k]);});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('.slot').forEach(el=>el.addEventListener('click',()=>select(Number(el.dataset.slot))));
makeWorld();if(!load())notify('WASDで歩いて、Eで地形を作ろう');resize();addEventListener('resize',resize);
})();