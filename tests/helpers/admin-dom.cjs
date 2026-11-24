// Minimal eventful DOM for the manager's imperative controls. No browser/network.
const camel=s=>s.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
class Event {constructor(type,options={}){this.type=type;Object.assign(this,options);}preventDefault(){this.defaultPrevented=true;}stopPropagation(){this.stopped=true;}stopImmediatePropagation(){this.stopped=true;this.immediate=true;}}
class Node {
 constructor(tag,doc){this.tagName=tag.toUpperCase();this.ownerDocument=doc;this.children=[];this.parentElement=null;this.dataset={};this.attrs={};this.listeners={};this.style={};this.value='';this.checked=false;this.disabled=false;this.hidden=false;this.open=false;this._text='';this.nodeType=tag==='#text'?3:1;}
 get className(){return this.attrs.class||'';}set className(v){this.attrs.class=String(v);}
 get classList(){const node=this;return {contains:c=>node.className.split(/\s+/).includes(c),add(...cs){node.className=[...new Set([...node.className.split(/\s+/).filter(Boolean),...cs])].join(' ');},remove(...cs){node.className=node.className.split(/\s+/).filter(x=>!cs.includes(x)).join(' ');},toggle(c,on){const value=on===undefined?!this.contains(c):on;value?this.add(c):this.remove(c);return value;}};}
 setAttribute(name,value){if(name.startsWith('data-'))this.dataset[camel(name.slice(5))]=String(value);else if(name==='id')this.id=String(value);else{this.attrs[name]=String(value);if(name==='hidden')this.hidden=true;if(name==='type')this.type=String(value);if(name==='name')this.name=String(value);}}
 getAttribute(name){if(name.startsWith('data-'))return this.dataset[camel(name.slice(5))]??null;if(name==='id')return this.id??null;return this.attrs[name]??null;}
 hasAttribute(name){return this.getAttribute(name)!==null;}
 removeAttribute(name){if(name.startsWith('data-'))delete this.dataset[camel(name.slice(5))];else delete this.attrs[name];if(name==='hidden')this.hidden=false;}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}set textContent(v){this._text=String(v??'');this.replaceChildren();}
 get firstChild(){return this.children[0]||null;}get firstElementChild(){return this.children.find(n=>n.nodeType===1)||null;}
 get nextElementSibling(){if(!this.parentElement)return null;const a=this.parentElement.children;return a.slice(a.indexOf(this)+1).find(n=>n.nodeType===1)||null;}
 get previousElementSibling(){if(!this.parentElement)return null;const a=this.parentElement.children;return a.slice(0,a.indexOf(this)).reverse().find(n=>n.nodeType===1)||null;}
 get isConnected(){let n=this;while(n){if(n===this.ownerDocument)return true;n=n.parentElement;}return false;}
 append(...nodes){for(let n of nodes){if(typeof n==='string')n=this.ownerDocument.createTextNode(n);n.remove();n.parentElement=this;this.children.push(n);}}
 appendChild(n){this.append(n);return n;}
 prepend(...nodes){for(const n of nodes.reverse())this.insertBefore(n,this.firstChild);}
 insertBefore(n,ref){if(n===ref)return;n.remove();const i=ref?this.children.indexOf(ref):this.children.length;n.parentElement=this;this.children.splice(i<0?this.children.length:i,0,n);}
 before(n){this.parentElement?.insertBefore(n,this);}
 after(n){this.parentElement?.insertBefore(n,this.nextElementSibling);}
 remove(){if(this.parentElement){const a=this.parentElement.children;a.splice(a.indexOf(this),1);this.parentElement=null;}}
 replaceWith(n){this.before(n);this.remove();}
 replaceChildren(...nodes){for(const n of this.children)n.parentElement=null;this.children=[];this.append(...nodes);}
 _simple(selector){if(this.nodeType!==1)return false;let s=selector.trim();if(s==='*')return true;const attrs=[...s.matchAll(/\[([^=\]]+)(?:=["']?([^\]"']*)["']?)?\]/g)];s=s.replace(/\[[^\]]*\]/g,'');for(const m of attrs){const value=this.getAttribute(m[1]);if(value===null||m[2]!==undefined&&value!==m[2])return false;}for(const m of s.matchAll(/\.([\w-]+)/g))if(!this.classList.contains(m[1]))return false;const id=/#([\w-]+)/.exec(s);if(id&&this.id!==id[1])return false;const tag=/^[a-z][\w-]*/i.exec(s);return !tag||this.tagName===tag[0].toUpperCase();}
 matches(selector){return selector.split(',').some(group=>{const parts=group.trim().split(/\s+/);if(!this._simple(parts.pop()))return false;let parent=this.parentElement;while(parts.length){const part=parts.pop();while(parent&&!parent._simple?.(part))parent=parent.parentElement;if(!parent)return false;parent=parent.parentElement;}return true;});}
 querySelectorAll(selector){const out=[];for(const n of this.children){if(n.matches(selector))out.push(n);out.push(...n.querySelectorAll(selector));}return out;}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 closest(selector){let n=this;while(n){if(n.matches?.(selector))return n;n=n.parentElement;}return null;}
 addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
 dispatchEvent(event){event.target??=this;let n=this;while(n){event.currentTarget=n;for(const fn of n.listeners[event.type]||[]){fn(event);if(event.immediate)break;}if(event.stopped||event.bubbles===false)break;n=n.parentElement;}return !event.defaultPrevented;}
 click(){if(this.type==='checkbox')this.checked=!this.checked;this.dispatchEvent(new Event('click',{bubbles:true}));}
 focus(){this.ownerDocument.activeElement=this;}setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b;}
 set innerHTML(html){this.replaceChildren();this._text='';const stack=[this];for(const match of String(html).matchAll(/<\/?([\w-]+)([^>]*)>|([^<]+)/g)){if(match[3]!==undefined){stack.at(-1).append(this.ownerDocument.createTextNode(match[3]));continue;}const whole=match[0],tag=match[1];if(whole.startsWith('</')){if(stack.length>1)stack.pop();continue;}const n=this.ownerDocument.createElement(tag);for(const a of match[2].matchAll(/([\w:-]+)(?:="([^"]*)"|='([^']*)'|=([^\s]+))?/g))n.setAttribute(a[1],a[2]??a[3]??a[4]??'');stack.at(-1).append(n);if(!/^(input|br|img|hr|meta|link)$/i.test(tag)&&!whole.endsWith('/>'))stack.push(n);}}
}
class Document extends Node {
 constructor(){super('#document',null);this.ownerDocument=this;this.defaultView={Event};this.head=new Node('head',this);this.body=new Node('body',this);this.append(this.head,this.body);this.activeElement=null;}
 createElement(tag){return new Node(tag,this);}createTextNode(text){const n=new Node('#text',this);n.textContent=text;return n;}
 getElementById(id){return this.querySelector('#'+id);}
}
module.exports={Document,Event};
