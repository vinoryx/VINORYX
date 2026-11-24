const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function validCrop(area,width,height) {
  return !!area && [area.x,area.y,area.width,area.height,width,height].every(Number.isFinite) && width>0&&height>0&&
    area.x>=0&&area.y>=0&&area.width>=4&&area.height>=4&&area.x+area.width<=width&&area.y+area.height<=height;
}
export function sourcePoint(event,rect,width,height) {
  if(!(rect.width>0&&rect.height>0))return null;
  return {x:clamp(Math.round((event.clientX-rect.left)/rect.width*width),0,width),y:clamp(Math.round((event.clientY-rect.top)/rect.height*height),0,height)};
}
export function nudgeCrop(area,dx,dy,width,height,resize=false) {
  if(!area)return null;
  return resize ? {...area,width:clamp(area.width+dx,4,width-area.x),height:clamp(area.height+dy,4,height-area.y)} :
    {...area,x:clamp(area.x+dx,0,width-area.width),y:clamp(area.y+dy,0,height-area.height)};
}
export class CropEditor {
  constructor({canvas,viewport,onChange=()=>{},onApply=()=>{}}){
    this.canvas=canvas;this.viewport=viewport;this.context=canvas.getContext('2d');this.onChange=onChange;this.onApply=onApply;
    this.current=null;this.proposed=null;this.width=0;this.height=0;this.zoom=1;this.mode='fit';this.pan=false;this.bind();
  }
  configure(width,height,{preserve=false}={}){
    this.width=width;this.height=height;this.canvas.width=width;this.canvas.height=height;
    if(!preserve){this.current=null;this.proposed=null;}
    this.resize();this.onChange();
  }
  resize(){
    if(!this.width)return;
    const fit=Math.min((this.viewport.clientWidth-4)/this.width,(this.viewport.clientHeight-4)/this.height);
    const scale=this.mode==='actual'?this.zoom:fit*this.zoom;
    this.canvas.style.width=Math.max(1,this.width*scale)+'px';this.canvas.style.height=Math.max(1,this.height*scale)+'px';
  }
  setZoom(value,mode=this.mode){this.zoom=clamp(Number(value)||1,1,5);this.mode=mode;this.resize();}
  propose(area){this.proposed=area&&{...area};this.onChange();}
  apply({remember=true}={}){if(!validCrop(this.proposed,this.width,this.height))return false;this.current={...this.proposed};this.proposed=null;this.onApply(this.current,{remember});this.onChange();return true;}
  cancel(){this.proposed=null;this.drag=null;this.onChange();}
  reset(){this.propose({x:0,y:0,width:this.width,height:this.height});}
  clear(){this.current=null;this.proposed=null;this.context.clearRect(0,0,this.width,this.height);this.onChange();}
  draw(source){
    if(!source||!this.width)return;const c=this.context;c.drawImage(source,0,0,this.width,this.height);
    const scale=this.canvas.getBoundingClientRect().width/this.width||1;
    for(const [area,color] of [[this.current,'#35c4ff'],[this.proposed,'#ffcc72']]){
      if(!area)continue;c.save();c.strokeStyle=color;c.lineWidth=2/scale;c.strokeRect(area.x,area.y,area.width,area.height);
      if(area===this.proposed){c.fillStyle=color;const n=7/scale;for(const x of [area.x,area.x+area.width])for(const y of [area.y,area.y+area.height])c.fillRect(x-n/2,y-n/2,n,n);}
      c.restore();
    }
  }
  bind(){
    const canvas=this.canvas;canvas.style.touchAction='none';
    canvas.addEventListener('pointerdown',event=>{
      if(event.button!==0||!this.width)return;canvas.focus();
      const rect=canvas.getBoundingClientRect(),point=sourcePoint(event,rect,this.width,this.height),area=this.proposed||this.current;
      const tolerance=10*this.width/rect.width;
      let handle=null;
      if(area)for(const [x,hx] of [[area.x,'w'],[area.x+area.width,'e']])for(const [y,hy] of [[area.y,'n'],[area.y+area.height,'s']])if(Math.hypot(point.x-x,point.y-y)<tolerance)handle=hy+hx;
      const full=area?.width===this.width&&area?.height===this.height;
      const inside=area&&!full&&point.x>=area.x&&point.x<=area.x+area.width&&point.y>=area.y&&point.y<=area.y+area.height;
      this.drag={id:event.pointerId,point,rect,area:area&&{...area},handle,kind:this.pan||event.altKey?'pan':handle?'resize':inside?'move':'draw',clientX:event.clientX,clientY:event.clientY,left:this.viewport.scrollLeft,top:this.viewport.scrollTop};
      canvas.setPointerCapture(event.pointerId);event.preventDefault();
    });
    canvas.addEventListener('pointermove',event=>{
      const d=this.drag;if(!d||d.id!==event.pointerId)return;
      if(d.kind==='pan'){this.viewport.scrollLeft=d.left-(event.clientX-d.clientX);this.viewport.scrollTop=d.top-(event.clientY-d.clientY);return;}
      const p=sourcePoint(event,d.rect,this.width,this.height),dx=p.x-d.point.x,dy=p.y-d.point.y;
      let area;
      if(d.kind==='move')area=nudgeCrop(d.area,dx,dy,this.width,this.height);
      else if(d.kind==='resize'){
        let x=d.area.x,y=d.area.y,right=x+d.area.width,bottom=y+d.area.height;
        if(d.handle.includes('w'))x=clamp(x+dx,0,right-4);else right=clamp(right+dx,x+4,this.width);
        if(d.handle.includes('n'))y=clamp(y+dy,0,bottom-4);else bottom=clamp(bottom+dy,y+4,this.height);
        area={x,y,width:right-x,height:bottom-y};
      }else area={x:Math.min(p.x,d.point.x),y:Math.min(p.y,d.point.y),width:Math.abs(dx),height:Math.abs(dy)};
      this.propose(area);
    });
    canvas.addEventListener('pointerup',event=>{if(this.drag?.id===event.pointerId){this.drag=null;this.onChange();}});
    canvas.addEventListener('pointercancel',()=>{this.drag=null;});
    canvas.addEventListener('keydown',event=>{
      if(event.key==='Escape'){this.cancel();event.preventDefault();return;}
      if(event.key==='Enter'){this.apply();event.preventDefault();return;}
      const vectors={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},v=vectors[event.key];if(!v)return;
      const amount=event.shiftKey?10:1;this.propose(nudgeCrop(this.proposed||this.current,v[0]*amount,v[1]*amount,this.width,this.height,event.altKey));event.preventDefault();
    });
  }
}
