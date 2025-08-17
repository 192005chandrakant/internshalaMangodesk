const express = require('express');
const { getAllSummaries, getSummaryById, deleteSummary } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/', getAllSummaries);
router.get('/:id', getSummaryById);
router.delete('/:id', deleteSummary);

module.exports = router;
