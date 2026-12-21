import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {arrange, count, duration, stamp, shots, hasPlate} from "../examples/LightTime.ts";
import {chapters, checkCues, clockPairs, frames, impulse, isPrime, points, rate, sampleAt, train, verifySource} from "../examples/ZeroTime.ts";

test("all 500 seconds survive the clock, the folds and the final grid", () => {
  assert.equal(stamp(count),"08:20");
  assert.equal(duration,1440);
  const ids = new Set();
  for (let i=0;i<count;i++){
    for (const f of [492,567,657,723,792,898,960,1007]) {
      const tile=arrange(f,i);
      assert.equal(tile.id,i+1);
      assert.ok(Object.values(tile).every(Number.isFinite));
      assert.deepEqual(tile,arrange(f,i));
      if (f!==960)continue;
      assert.ok(Math.abs(tile.x-(i%25+.5)*76.8)<1e-8);
      assert.ok(Math.abs(tile.y-(Math.floor(i/25)+.5)*54)<1e-8);
      assert.ok(Math.abs(tile.w-76.8)<1e-8);
      assert.ok(Math.abs(tile.h-54)<1e-8);
      assert.equal(tile.turn,Math.PI);
      ids.add(tile.id);
    }
  }
  assert.equal(ids.size,500);
  assert.deepEqual(shots.filter(([f])=>!hasPlate(f)).map(([f])=>f),[480,576,768,1344]);
});

test("one timeline for the script, captions, music and picture", () => {
  const script=JSON.parse(readFileSync(new URL("../examples/zero-cues.txt",import.meta.url),"utf8"));
  assert.equal(script.length,26);
  const cues=script.map(([a,b,text])=>({from:Math.round(a*rate),to:Math.round(b*rate),text}));
  checkCues(cues);
  assert.equal(frames,104*rate);
  assert.equal(chapters.length,13);
  chapters.forEach(([second],i)=>assert.equal(second,8*i));
  assert.throws(()=>checkCues([...cues,cues[0]]),/Invalid caption/);
  assert.throws(()=>checkCues([{from:frames-1,to:frames+1,text:"outside"}]),/Invalid caption/);
  assert.throws(()=>checkCues([{from:0,to:0,text:"empty"}]),/Invalid caption/);
  assert.throws(()=>checkCues([{from:1,to:2,text:" "}]),/Invalid caption/);
});

test("all seven moving intersections coincide with sound onsets", () => {
  const heights = [14.134725,21.022040,25.010858,30.424876,32.935062,37.586178,40.918719];
  let last=0;
  for(let f=600;f<960;f++){
    const h=train(heights,f/rate);
    assert.ok(h>=last && h<=heights[6]);
    last=h;
  }
  for(const [i,h] of heights.entries()){
    const second=impulse(i);
    assert.equal(second,24+i);
    assert.equal(train(heights,second),h);
    assert.ok(train(heights,second-1/rate)<h);
    assert.equal(train(heights,second+.20),h);
  }
  const chart=[[0,1,2],[2,3,4],[44,5,6]];
  assert.deepEqual(sampleAt(chart,1),[2,3]);
  assert.deepEqual(sampleAt(chart,44),[5,6]);
  assert.throws(()=>sampleAt(chart,-1),/interval/);
  assert.throws(()=>verifySource({heights,samples:chart}),/sample/);
  const samples=Array.from({length:1768},(_,i)=>[44*i/1767,1,1]);
  assert.throws(()=>verifySource({heights,samples}),/labeled zeta height/);
  samples[1][0]=0;
  assert.throws(()=>verifySource({heights,samples}),/sample/);
});

test("the coordinates, counts and one-quarter close-up agree", () => {
  assert.deepEqual(points.at(-1),[.25,-.375]);
  for(const [x,y] of points)assert.equal(y*y+y,x*x*x-x);
  const primes=Array.from({length:12},(_,i)=>i).filter(isPrime);
  assert.deepEqual(primes,[2,3,5,7,11]);
  assert.equal(isPrime(2.1),false);
  const counts=primes.map(p=>{
    const pairs=[];
    for(let x=0;x<p;x++)for(let y=0;y<p;y++){
      if((y*y+y-x**3+x)%p===0)pairs.push([x,y]);
    }
    if(p===5)assert.deepEqual(pairs,clockPairs);
    return pairs.length;
  });
  assert.deepEqual(counts,[4,6,7,8,16]);
});
