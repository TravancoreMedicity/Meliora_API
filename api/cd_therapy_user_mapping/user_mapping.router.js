const router = require('express').Router();
const { checkToken } = require('../../authentication/token_validation');
const {
    createUserMapping,
    updateUserMapping,
    getUserMappings,
    getUserMappingById,
    deleteUserMapping
} = require('./user_mapping.controller');

router.post('/', checkToken, createUserMapping);
router.patch('/', checkToken, updateUserMapping);
router.get('/', checkToken, getUserMappings);
router.get('/:id', checkToken, getUserMappingById);
router.delete('/:id', checkToken, deleteUserMapping);

module.exports = router;
