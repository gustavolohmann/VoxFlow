const statusService = require('../services/statusService');
function get(req, res) { res.json({ data: statusService.getStatus() }); }
module.exports = { get };
