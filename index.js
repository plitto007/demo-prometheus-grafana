const express = require('express');
const client = require('prom-client');
const app = express();
const port = 8080;

// --- Thiết lập prom-client ---

// 1. Tạo một Registry để gom tất cả metrics
const register = new client.Registry();

// 2. Thu thập metrics mặc định (CPU, Memory...)
client.collectDefaultMetrics({ register });

// 3. Tạo một custom metric (ví dụ: đếm số request HTTP)
const httpRequestsTotal = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'path', 'status_code'], // Thêm các "nhãn" để phân loại
    registers: [register],
});

// 3. Tạo một custom metric (ví dụ: đếm số request HTTP)
const httpCertained = new client.Counter({
    name: 'request_certained_total',
    help: 'Total number of HTTP requests',
    // labelNames: ['method', 'path', 'status_code'], // Thêm các "nhãn" để phân loại
    registers: [register],
});


// --- Middleware để đếm request ---
app.use((req, res, next) => {
    // Bắt đầu đếm thời gian
    const end = res.end;
    res.end = (...args) => {
        // Ghi lại metric khi request kết thúc
        httpRequestsTotal.inc({
            method: req.method,
            path: req.path,
            status_code: res.statusCode,
        });
        end.apply(res, args);
    };
    next();
});

// --- Các Routes của ứng dụng ---

app.get('/', (req, res) => {
    httpCertained.inc()
    res.send('Hello World!');
});

app.get('/slow', (req, res) => {
    // Giả lập một request chậm
    setTimeout(() => {
        res.send('Slow response');
    }, 500);
});

// --- Endpoint cho Prometheus ---
// Endpoint này sẽ "phơi bày" tất cả metrics đã đăng ký
app.get('/metrics', async (req, res) => {
    try {
        res.set('Content-Type', register.contentType);
        res.end(await register.metrics());
    } catch (ex) {
        res.status(500).end(ex);
    }
});

// Khởi động server
app.listen(port, () => {
    console.log(`Example app listening at http://localhost:${port}`);
    console.log(`Metrics available at http://localhost:${port}/metrics`);
});