// Cloudflare Worker: paste this entire file into the Worker editor.
// Required secrets: DASHSCOPE_API_KEY, BEADS_ACCESS_TOKEN (16+ characters).
// Optional variable: ALLOWED_ORIGIN (your exact website origin).
const DEFAULT_ORIGIN = 'https://laibr-little-things.lwjiusan.chatgpt.site';
const MAX_BODY = 4 * 1024 * 1024;
const MAX_IMAGE = 8 * 1024 * 1024;
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
async function limitedBody(response, max) {
  if (Number(response.headers.get('content-length')) > max) throw new HttpError(413, '图片过大，请换用较小的图片。');
  const reader = response.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks = []; let length = 0;
  try {
    while (true) {
      const {done, value} = await reader.read(); if (done) break;
      length += value.length;
      if (length > max) throw new HttpError(413, '图片过大，请换用较小的图片。');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  const result = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; }
  return result;
}
function imageBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export async function handleRequest(request, env, fetcher = fetch) {
  const origin = env.ALLOWED_ORIGIN || DEFAULT_ORIGIN;
  const headers = {'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff'};
  const reply = (body, status = 200) => new Response(JSON.stringify(body), {status, headers});
  const path = new URL(request.url).pathname;
  if (path !== '/redraw' && path !== '/health') return reply({error: '页面不存在。'}, 404);
  if (request.headers.get('Origin') !== origin) return reply({error: '请从已配置的拼豆网站发起请求。'}, 403);
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: {...headers, 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '600'}});
  if (!env.DASHSCOPE_API_KEY || !env.BEADS_ACCESS_TOKEN || env.BEADS_ACCESS_TOKEN.length < 16) return reply({error: '后端尚未配置完整：请设置百炼密钥和至少16位的体验口令。'}, 503);
  if (request.headers.get('Authorization') !== `Bearer ${env.BEADS_ACCESS_TOKEN}`) return reply({error: '体验口令不正确，请检查后重试。'}, 401);
  if (path === '/health' && request.method === 'GET') return reply({ready: true, model: 'qwen-image-2.1-turbo'});
  if (path !== '/redraw' || request.method !== 'POST') return reply({error: '请求方式不正确。'}, 405);
  try {
    if (!(request.headers.get('Content-Type') || '').includes('application/json')) throw new HttpError(415, '请使用 JSON 上传图片。');
    let body;
    try { body = JSON.parse(new TextDecoder().decode(await limitedBody(request, MAX_BODY))); }
    catch (error) { if (error instanceof HttpError) throw error; throw new HttpError(400, '上传内容无法读取，请重新选择图片。'); }
    const image = body?.image;
    if (typeof image !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) throw new HttpError(400, '请上传 PNG、JPG 或 WebP 图片。');
    const level = {simple: '大幅简化，只保留最主要的轮廓和约8种主要颜色。', standard: '中度简化，使用约12种主要颜色。', detailed: '保留更多辨识特征，使用约16种主要颜色。'}[body.level];
    if (!level) throw new HttpError(400, '请选择简化程度。');
    const prompt = `将参考图重新绘制为适合制作拼豆图纸的简约扁平插画。保持主体、姿势和主要构图，主动概括形状，而非模糊原图。${level} 合并相近颜色，去掉细碎纹理、渐变、细小阴影。用完整连贯的大色块表达天空、云、头发、衣服等区域。删除无关杂物和无法在小尺寸辨认的背景小人，保留关键辨识特征。云边缘平整简洁，海浪只保留几条主要轮廓。轮廓清晰，缩小到约58格宽时仍能辨认。不要绘制网格、豆子、色号、标题或装饰文字。`;
    const upstream = await fetcher('https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation', {
      method: 'POST', headers: {'Authorization': `Bearer ${env.DASHSCOPE_API_KEY}`, 'Content-Type': 'application/json'},
      body: JSON.stringify({model: 'qwen-image-2.1-turbo', input: {messages: [{role: 'user', content: [{image}, {text: prompt}]}]}, parameters: {n: 1, watermark: false, prompt_extend: false}}),
      signal: AbortSignal.timeout(90000)
    });
    if (!upstream.ok) {
      const error = await upstream.json().catch(() => ({}));
      if (/arrear|balance|billing|out_of_service/i.test(error.code || '')) throw new HttpError(402, '百炼余额不足或账号欠费，请充值后重试。');
      if (upstream.status === 401 || upstream.status === 403) throw new HttpError(502, '百炼鉴权失败，请检查后端密钥与北京地域是否匹配。');
      if (upstream.status === 429) throw new HttpError(429, '模型当前繁忙，请稍后重试。');
      throw new HttpError(502, '模型未能生成图片，请到百炼查看调用记录后再决定是否重试。');
    }
    const result = JSON.parse(new TextDecoder().decode(await limitedBody(upstream, 1024 * 1024)));
    const imageUrl = result.output?.choices?.[0]?.message?.content?.find(item => typeof item.image === 'string')?.image;
    let url; try { url = new URL(imageUrl); } catch { throw new HttpError(502, '模型未返回图片，请检查百炼调用记录。'); }
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.aliyuncs.com')) throw new HttpError(502, '模型返回了无法读取的图片地址。');
    const downloaded = await fetcher(url.href, {signal: AbortSignal.timeout(30000), redirect: 'error'});
    if (!downloaded.ok) throw new HttpError(502, '图片已生成但下载失败，请先检查百炼记录，避免重复付费。');
    const type = (downloaded.headers.get('Content-Type') || '').split(';')[0];
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(type)) throw new HttpError(502, '返回的图片格式不支持。');
    return reply({image: `data:${type};base64,${imageBase64(await limitedBody(downloaded, MAX_IMAGE))}`, model: 'qwen-image-2.1-turbo'});
  } catch (error) {
    if (error instanceof HttpError) return reply({error: error.message}, error.status);
    if (error.name === 'TimeoutError' || error.name === 'AbortError') return reply({error: '请求超时，模型可能仍在生成。请先检查百炼调用记录，避免重复付费。'}, 504);
    return reply({error: '连接重绘服务失败，请检查后端配置和百炼调用记录。'}, 502);
  }
}
export default {fetch(request, env) { return handleRequest(request, env); }};
