const router = require('express').Router();
const { checkToken } = require('../../authentication/token_validation');
const {
    saveDevFollowUp,
    updateDevFollowUp,
    getAllDevFollowUpHistory,
    getDevFollowUpByPtNo,
    getDevFollowUpById,
    deleteDevFollowUp
} = require('./followup.controller');

router.post('/', checkToken, saveDevFollowUp);
router.put('/:followupId', checkToken, updateDevFollowUp);
router.get('/history', checkToken, getAllDevFollowUpHistory);
router.get('/by-patient', checkToken, getDevFollowUpByPtNo);
router.get('/:followupId', checkToken, getDevFollowUpById);
router.delete('/:followupId', checkToken, deleteDevFollowUp);

module.exports = router;
