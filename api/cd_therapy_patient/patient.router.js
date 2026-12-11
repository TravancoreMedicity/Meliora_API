const router = require('express').Router();
const { checkToken } = require('../../authentication/token_validation');
const {
    getTherapyPatients,
    getTherapyVisits,
    getTherapyVisitDetails,
    assignTherapy,
    setTherapyNotRequired,
    getTherapyAssignments,
    updateTherapyAssignment,
    startTherapySession,
    pauseTherapySession,
    restartTherapySession,
    completeTherapySession,
    getTherapyRoomLiveStatus,
    saveClinicalAssessment,
    getClinicalAssessmentsByDate,
    saveDevAssessment,
    getDevAssessmentsByDate,
    saveLestAssessment,
    getLestAssessmentsByDate,
    saveTdscAssessment,
    getTdscAssessmentsByDate,
    saveDenverAssessment,
    getDenverAssessmentsByDate,
    saveMChatAssessment,
    getMChatAssessmentsByDate,
    saveVsmsAssessment,
    getVsmsAssessmentsByDate,
    saveTabcAssessment,
    getTabcAssessmentsByDate,
    getAssignedPatientsByDate,
    saveOraclePatients,
    saveGrowthRecord,
    getGrowthRecordsByPatient,
    deleteGrowthRecord,
    saveParentVitals,
    getParentVitalsByPatient
} = require('./patient.controller');

router.get('/patients', checkToken, getTherapyPatients);
router.get('/visits', checkToken, getTherapyVisits);
router.get('/visitdetails', checkToken, getTherapyVisitDetails);
router.get('/assignments', checkToken, getTherapyAssignments);
router.get('/livestatus', checkToken, getTherapyRoomLiveStatus);
router.get('/clinical-assessment/by-date', checkToken, getClinicalAssessmentsByDate);
router.get('/dev-assessment/by-date', checkToken, getDevAssessmentsByDate);
router.get('/lest-assessment/by-date', checkToken, getLestAssessmentsByDate);
router.get('/tdsc-assessment/by-date', checkToken, getTdscAssessmentsByDate);
router.get('/denver-assessment/by-date', checkToken, getDenverAssessmentsByDate);
router.get('/mchat-assessment/by-date', checkToken, getMChatAssessmentsByDate);
router.get('/vsms-assessment/by-date', checkToken, getVsmsAssessmentsByDate);
router.get('/tabc-assessment/by-date', checkToken, getTabcAssessmentsByDate);
router.get('/assigned-patients/by-date', checkToken, getAssignedPatientsByDate);
router.get('/growth-record/by-patient', checkToken, getGrowthRecordsByPatient);
router.get('/parent-vitals/by-patient', checkToken, getParentVitalsByPatient);
router.post('/assign', checkToken, assignTherapy);
router.post('/startsession', checkToken, startTherapySession);
router.post('/pausesession', checkToken, pauseTherapySession);
router.post('/restartsession', checkToken, restartTherapySession);
router.post('/completesession', checkToken, completeTherapySession);
router.post('/clinical-assessment', checkToken, saveClinicalAssessment);
router.post('/dev-assessment', checkToken, saveDevAssessment);
router.post('/lest-assessment', checkToken, saveLestAssessment);
router.post('/tdsc-assessment', checkToken, saveTdscAssessment);
router.post('/denver-assessment', checkToken, saveDenverAssessment);
router.post('/mchat-assessment', checkToken, saveMChatAssessment);
router.post('/vsms-assessment', checkToken, saveVsmsAssessment);
router.post('/tabc-assessment', checkToken, saveTabcAssessment);
router.post('/growth-record', checkToken, saveGrowthRecord);
router.post('/parent-vitals', checkToken, saveParentVitals);
router.post('/save-oracle-patients', checkToken, saveOraclePatients);
router.delete('/growth-record/:growth_id', checkToken, deleteGrowthRecord);
router.patch('/notrequired', checkToken, setTherapyNotRequired);
router.patch('/assignment', checkToken, updateTherapyAssignment);

module.exports = router;
