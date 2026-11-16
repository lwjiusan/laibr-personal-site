import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {handleRequest} from '../dist/setup/beads-ai/worker.mjs';
const origin = 'https://laibr-little-things.lwjiusan.chatgpt.site';
const env = {DASHSCOPE_API_KEY:'unit-test-key', BEADS_ACCESS_TOKEN:'unit-test-access-password'};
const request = (path, body, extra = {}) => new Request('https://example.workers.dev'+path,{method:body?'POST':'GET',headers:{Origin:origin,Authorization:'Bearer '+env.BEADS_ACCESS_TOKEN,...(body?{'Content-Type':'application/json'}:{}),...extra},...(body?{body:JSON.stringify(body)}:{})});
test('health check handles Cloudflare execution context and never calls a model', async () => {
  const response = await worker.fetch(request('/health'), env, {});
  assert.equal(response.status,200);assert.equal((await response.json()).ready,true);
});
test('unauthorized callers and wrong origins cannot incur model costs',async()=>{
  let calls=0;const fetcher=async()=>{calls++;throw Error('must not call');};
  assert.equal((await handleRequest(request('/redraw',{image:'x'},{Authorization:'Bearer wrong'}),env,fetcher)).status,401);
  assert.equal((await handleRequest(request('/redraw',{image:'x'},{Origin:'https://other.example'}),env,fetcher)).status,403);
  assert.equal((await handleRequest(request('/health'),{},fetcher)).status,503);
  assert.equal(calls,0);
});
test('invalid inputs never reach the provider',async()=>{
  let calls=0;const fetcher=async()=>{calls++;};
  for(const body of [{image:'https://internal.example/a.png',level:'simple'},{image:'data:image/png;base64,YQ==',level:'wrong'}])assert.equal((await handleRequest(request('/redraw',body),env,fetcher)).status,400);
  assert.equal(calls,0);
});
test('one paid generation returns a readable image without leaking provider secrets',async()=>{
  let count=0;
  const response=await handleRequest(request('/redraw',{image:'data:image/png;base64,YQ==',level:'simple'}),env,async(url,options)=>{
    count++;
    if(count===1){
      assert.equal(options.headers.Authorization,'Bearer '+env.DASHSCOPE_API_KEY);
      const payload=JSON.parse(options.body);assert.equal(payload.model,'qwen-image-2.1-turbo');assert.equal(payload.parameters.n,1);assert.equal(payload.parameters.watermark,false);assert.equal(payload.input.messages[0].content[0].image,'data:image/png;base64,YQ==');
      return Response.json({output:{choices:[{message:{content:[{image:'https://dashscope-result.oss-cn-beijing.aliyuncs.com/result.png'}]}}]}});
    }
    assert.equal(options.headers,undefined);
    return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'image/png'}});
  });
  assert.equal(response.status,200);const data=await response.json();assert.equal(data.image,'data:image/png;base64,AQID');assert.equal(count,2);assert.ok(!JSON.stringify(data).includes(env.DASHSCOPE_API_KEY));
});
test('billing errors are actionable, redacted, and never automatically retried',async()=>{
  let count=0;const response=await handleRequest(request('/redraw',{image:'data:image/png;base64,YQ==',level:'standard'}),env,async()=>{count++;return Response.json({code:'Arrearage',message:'private provider diagnostic'},{status:400});});
  assert.equal(response.status,402);assert.match((await response.json()).error,/余额/);assert.equal(count,1);
});
test('untrusted result URLs cannot be used as an arbitrary URL proxy',async()=>{
  let count=0;const response=await handleRequest(request('/redraw',{image:'data:image/png;base64,YQ==',level:'standard'}),env,async()=>{count++;return Response.json({output:{choices:[{message:{content:[{image:'https://internal.example/private'}]}}]}});});
  assert.equal(response.status,502);assert.equal(count,1);
});
