// Starts the API server.
const app = require('./app');

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`DormFix API running on http://localhost:${PORT}`));
