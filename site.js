const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
(()=>{const c=document.getElementById('bg'),x=c.getContext('2d');if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
let w,h,p=[];const n=55;function r(){w=c.width=innerWidth;h=c.height=innerHeight}r();addEventListener('resize',r);
for(let i=0;i<n;i++)p.push({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3});
(function f(){x.clearRect(0,0,w,h);for(const a of p){a.x+=a.vx;a.y+=a.vy;if(a.x<0||a.x>w)a.vx*=-1;if(a.y<0||a.y>h)a.vy*=-1;x.fillStyle='rgba(124,240,200,.6)';x.fillRect(a.x,a.y,2,2)}
for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const dx=p[i].x-p[j].x,dy=p[i].y-p[j].y,d=dx*dx+dy*dy;if(d<14000){x.strokeStyle='rgba(110,168,255,'+(.18*(1-d/14000))+')';x.beginPath();x.moveTo(p[i].x,p[i].y);x.lineTo(p[j].x,p[j].y);x.stroke()}}
requestAnimationFrame(f)})()})();
