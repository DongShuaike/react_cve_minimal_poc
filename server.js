const http = require('http');
const busboy = require('busboy');
const { decodeReplyFromBusboy } = require('react-server-dom-webpack/server');

// 模拟 Webpack Map
const webpackMap = {};

const server = http.createServer(async (req, res) => {
  // 允许跨域，方便调试
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'POST' && req.url === '/rsc') {
    try {
      // 1. 初始化 Busboy 实例，传入 Header (主要是 Content-Type boundary)
      const bb = busboy({ headers: req.headers });

      // 2. 使用 react-server-dom-webpack 提供的专用 helper 处理流
      // 这个函数会设置事件监听器，处理 multipart 解析，并对每个字段进行 Flight 反序列化
      // 注意：必须在 pipe 之前调用，以设置事件监听器
      const replyPromise = decodeReplyFromBusboy(bb, webpackMap);

      // 3. 将请求流 pipe 给 busboy（这会触发 field/file 事件，进而触发解析）
      req.pipe(bb);

      // 4. 等待解析完成（这会触发漏洞利用）
      const reply = await replyPromise;

      // 如果没有报错，说明解析完成
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('Processed Successfully');
      
    } catch (e) {
      // 5. 捕捉漏洞触发后的异常
      // 如果 RCE 成功（例如执行了 console.log），这里可能已经打印了信息
      console.error("Server Error / Exploit Triggered:", e);
      res.writeHead(500);
      res.end('Error parsing flight data');
    }

  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(3000, () => {
  console.log('Vulnerable server listening on http://localhost:3000/rsc');
});