const router = require('express').Router();
const { checkToken } = require('../../authentication/token_validation');
const {
    createUserRights,
    updateUserRights,
    getUserRights,
    getUserRightsById,
    deleteUserRights,
    getCdcMenuMaster
} = require('./user_rights.controller');

router.post('/', checkToken, createUserRights);
router.patch('/', checkToken, updateUserRights);
router.get('/', checkToken, getUserRights);
router.get('/cdc/menu', checkToken, getCdcMenuMaster);
router.get('/:id', checkToken, getUserRightsById);
router.delete('/:id', checkToken, deleteUserRights);

module.exports = router;
