const app = require('./app');
const config = require('./config');
app.listen(config.port, () => console.log(`VoxFlow API disponível em http://localhost:${config.port}`));
