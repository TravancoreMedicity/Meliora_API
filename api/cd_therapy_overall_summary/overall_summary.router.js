const router = require('express').Router();
const { checkToken } = require('../../authentication/token_validation');
const {
    saveOverallSummary,
    updateOverallSummary,
    getOverallSummaryByPtNo,
    getOverallSummaryById,
    deleteOverallSummary,
    getAllOverallSummaries
} = require('./overall_summary.controller');

router.post('/', checkToken, saveOverallSummary);
router.put('/:summary_slno', checkToken, updateOverallSummary);
router.get('/', checkToken, getAllOverallSummaries);
router.get('/by-patient', checkToken, getOverallSummaryByPtNo);
router.get('/:summary_slno', checkToken, getOverallSummaryById);
router.delete('/:summary_slno', checkToken, deleteOverallSummary);

module.exports = router;
