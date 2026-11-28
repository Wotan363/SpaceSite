console.log('Starting server...');

try {
    const dbConnection = require('./config/database');
    const createApp = require('./app');
    const app = createApp({ dbConnection });
    const HTTP_PORT = Number(process.env.PORT) || 8000;

    app.listen(HTTP_PORT, () => {
        console.log('Listening at localhost, port ' + HTTP_PORT);
        console.log('\nUsage: http://localhost:' + HTTP_PORT + '/api/books');
        console.log('\n\n-----------------------------------------');
        console.log('exit / stop Server by pressing 2 x CTRL-C');
        console.log('-----------------------------------------\n\n');
    });

} catch (ex) {
    console.error(ex);
}
