import {DatabaseSync} from 'node:sqlite';
import {readdir,readFile} from 'node:fs/promises';
export async function localDatabase(migrations){
 const db=new DatabaseSync(':memory:');
 for(const file of (await readdir(migrations)).filter(n=>n.endsWith('.sql')).sort())db.exec(await readFile(new URL(file,migrations),'utf8'));
 return {withSession(){return this;},prepare(sql){
   function statement(...args){return {bind(...values){return statement(...values);},async first(){return db.prepare(sql).get(...args)||null;},async all(){return {results:db.prepare(sql).all(...args)};},execute(){const {changes}=db.prepare(sql).run(...args);return {success:true,meta:{changes:Number(changes)}};},async run(){return this.execute();}};}
   return statement();
 },async batch(statements){db.exec('BEGIN IMMEDIATE');try{const rows=statements.map(s=>s.execute());db.exec('COMMIT');return rows;}catch(e){db.exec('ROLLBACK');throw e;}}};
}
