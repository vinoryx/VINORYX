// One monitor per origin/account. No polling lease can silently create a second owner.
export class MonitorOwner {
  constructor({locks = globalThis.navigator?.locks, name = 'queue-alert-monitor-v2'} = {}) { this.locks=locks; this.name=name; this.owned=false; }
  async acquire() {
    if(this.owned) return true;
    if(!this.locks?.request) throw new Error('This browser cannot coordinate monitor ownership. Use current desktop Chrome or Edge.');
    let settle;
    const result = new Promise(resolve=>{settle=resolve;});
    this.task=this.locks.request(this.name,{ifAvailable:true},async lock=>{
      if(!lock){settle(false);return;}
      this.owned=true; settle(true);
      await new Promise(resolve=>{this.releaseHeld=resolve;}); this.owned=false;
    }).catch(()=>{settle(false);});
    return result;
  }
  release(){this.owned=false;this.releaseHeld?.();this.releaseHeld=null;}
}
