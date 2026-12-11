const router = require('express').Router();
const { checkToken } = require('../../authentication/token_validation');
const {
    createDoctorMapping,
    updateDoctorMapping,
    getDoctorMappings,
    getDoctorMappingById,
    deleteDoctorMapping,
    getDoctorEmployees
} = require('./doctor_mapping.controller');

router.post('/', checkToken, createDoctorMapping);
router.patch('/', checkToken, updateDoctorMapping);
router.get('/', checkToken, getDoctorMappings);
router.get('/employee/list', checkToken, getDoctorEmployees);
router.get('/:id', checkToken, getDoctorMappingById);
router.delete('/:id', checkToken, deleteDoctorMapping);

module.exports = router;
