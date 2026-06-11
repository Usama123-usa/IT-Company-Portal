const http = require('http');

const verifyAPI = () => {
    const options = {
        hostname: 'localhost',
        port: 5001,
        path: '/api/clients',
        method: 'GET',
        headers: {
            'Authorization': 'Bearer test-token' // This might fail if auth is strictly enforced with JWT
        }
    };

    const req = http.request(options, (res) => {
        console.log(`STATUS: ${res.statusCode}`);
        res.on('data', (d) => {
            process.stdout.write(d);
        });
    });

    req.on('error', (e) => {
        console.error(`problem with request: ${e.message}`);
    });

    req.end();
};

verifyAPI();
