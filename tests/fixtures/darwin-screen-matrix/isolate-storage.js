/* Isolate each fictional deal and keep all browser data untouched. */
for(const name of ['localStorage','sessionStorage']){
 const m=new Map();
 Object.defineProperty(window,name,{value:{get length(){return m.size},key(i){return Array.from(m.keys())[i]??null},getItem(k){return m.get(String(k))??null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()}}});
}
