// Output outcomes never change capture, crop, detector reference or armed intent.
// Uncertain provider acceptance is deliberately not retried (iOS may ring twice).
export class AlertDispatcher {
  constructor({pc, phone, now = () => Date.now(), changed = () => {}, freshMs = 12000, retryMs = 800}) {
    this.pc = pc; this.phone = phone; this.now = now; this.changed = changed;
    this.freshMs = freshMs; this.retryMs = retryMs; this.records = new Map();
  }
  publish(event, {pc = true, phone = true} = {}) {
    if (this.records.has(event.id)) return this.records.get(event.id);
    const stale=!Number.isFinite(event.detectedAt)||this.now()-event.detectedAt>=this.freshMs;
    const record = {event:{...event}, pc:pc?(stale?'expired':'pending'):'muted', phone:phone?(stale?'expired':'pending'):'muted', attempts:{pc:0,phone:0}, next:{pc:0,phone:0}, createdAt:event.detectedAt, cancelled:false};
    this.records.set(event.id,record);
    for (const [id,value] of this.records) if (this.records.size > 200 && this.now()-value.createdAt > this.freshMs) this.records.delete(id);
    this.changed(record); this.flush(); return record;
  }
  async attempt(record, output) {
    if (record.cancelled || record[output] !== 'pending' || this.now() < record.next[output]) return;
    if (this.now()-record.createdAt >= this.freshMs) { record[output]='expired'; this.changed(record); return; }
    record[output]='sending'; record.attempts[output]++;
    const started=this.now(); this.changed(record);
    try {
      const result = await this[output](record.event);
      if (result === false) throw Object.assign(new Error('Output needs attention.'), {retryable:true});
      record[output]='accepted'; record[output+'Ms']=this.now()-record.event.detectedAt;
      record[output+'Receipt']=result?.receiptId || null;
    } catch(error) {
      const fresh=this.now()-record.createdAt < this.freshMs;
      const cancelled=record.cancelled||record.cancelledOutputs?.includes(output);
      const retryable=!cancelled && error?.retryable === true && record.attempts[output] < 4 && fresh;
      record[output]=cancelled?'cancelled':retryable?'pending':error?.code==='uncertain'?'unconfirmed':'failed';
      record[output+'Error']=String(error?.message || 'Output unavailable.');
      record.next[output]=this.now()+Math.max(this.retryMs,Math.min(4000,Number(error?.retryAfterMs)||0));
    }
    record[output+'AttemptMs']=this.now()-started; this.changed(record);
  }
  flush() {
    let phoneSlots=2-[...this.records.values()].filter(record=>record.phone==='sending').length;
    for (const record of this.records.values()) for (const output of ['pc','phone']) {
      if(record[output]==='pending' && this.now()-record.createdAt>=this.freshMs){record[output]='expired';this.changed(record);continue;}
      if(record[output]==='pending' && (output==='pc'||phoneSlots>0)) {void this.attempt(record,output);if(output==='phone'&&record.phone==='sending')phoneSlots--;}
    }
  }
  cancelPending() {
    for (const record of this.records.values()) { record.cancelled=true; for (const output of ['pc','phone']) if(record[output]==='pending') record[output]='cancelled'; }
  }
  mutePending(output){
    for(const record of this.records.values())if(!record.event.test){record.cancelledOutputs??=[];if(!record.cancelledOutputs.includes(output))record.cancelledOutputs.push(output);if(record[output]==='pending')record[output]='muted';}
  }
}
