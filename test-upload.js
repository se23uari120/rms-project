const fs = require('fs');
const http = require('http');

const data = Buffer.from('PK\x03\x04\x14\x00\x00\x00\x08\x00\x00\x00!\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x0b\x00\x00\x00_rels/.rels', 'binary');

const options = {
  hostname: 'localhost',
  port: 8000,
  path: '/analyze',
  method: 'POST',
  headers: {
    'Content-Type': 'multipart/form-data; boundary=---boundary',
  }
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => console.log('Response:', body));
});

req.write('-----boundary\r\n');
req.write('Content-Disposition: form-data; name="file"; filename="test.docx"\r\n');
req.write('Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document\r\n\r\n');
req.write(data);
req.write('\r\n-----boundary--\r\n');
req.end();
