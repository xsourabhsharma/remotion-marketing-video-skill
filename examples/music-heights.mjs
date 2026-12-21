// Convert a numbered LMFDB plain-text table to exactly 1024 plotting heights.
import {lstatSync,readFileSync,writeFileSync} from "node:fs";
import {extname,resolve} from "node:path";
try{
  const [from,to,...extra]=process.argv.slice(2);
  if(!from||!to||extra.length||extname(to)!==".json")throw new Error("Usage: node music-heights.mjs TABLE.txt NEW.json");
  const file=resolve(from);
  const stat=lstatSync(file);
  if(!stat.isFile()||stat.size>512*1024)throw new Error("Use a 1,024-row plain text file");
  const lines=readFileSync(file,"utf8").trim().split(/\r?\n/);
  const numbers=[];
  for(const line of lines){
    const m=/^([1-9]\d*)\s+(\d+\.\d+)$/.exec(line.trim());
    if(!m||Number(m[1])!==1+numbers.length)throw new Error("Unexpected row "+(1+numbers.length));
    const y=Number(m[2]);
    if(!Number.isFinite(y)||y<=(numbers.at(-1)??0))throw new Error("Check height "+m[1]);
    numbers.push(y);
  }
  if(numbers.length!==1024||Math.abs(numbers[0]-14.13472514)>1e-7||Math.abs(numbers[1023]-1447.2262271)>1e-7)
    throw new Error("The table should begin at the first positive height and end at number 1,024");
  writeFileSync(resolve(to),JSON.stringify(numbers)+"\n",{flag:"wx"});
  process.stdout.write("Wrote "+numbers.length+" verified rows.\n");
}catch(error){
  process.stderr.write("Table conversion failed: "+error.message+"\n");
  process.exitCode=1;
}
