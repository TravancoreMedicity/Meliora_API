const router = require('express').Router();

const { checkToken } = require('../../authentication/token_validation');
const {
    createProductionBatch,
    GetProductionMapingData,
    getKitchenItemList,
    updateKitchenBatchStatus,
    updateBatchStatus,
    CompletedBatchStatus,
    CancelProductionBatch,
    getAllOrderStatusDetail,
    getBatches,
    createBatch,
    completeBatch
} = require('./diet_production.controller');

router.post(
    '/createproductionbatch',
    checkToken,
    createProductionBatch
);

router.get(
    '/getprodutionmaping',
    checkToken,
    GetProductionMapingData
);


router.get(
    '/getprodutionmaping',
    checkToken,
    GetProductionMapingData
);

router.get(
    '/getkotlist',
    checkToken,
    getKitchenItemList
);


router.patch(
    '/update/kitchen-status',
    checkToken,
    updateKitchenBatchStatus
);


router.patch(
    '/update/batch-status',
    checkToken,
    updateBatchStatus
);


router.patch(
    '/update/batch-complete',
    checkToken,
    CompletedBatchStatus
);


router.patch(
    '/batch/cancel',
    checkToken,
    CancelProductionBatch
);

router.get(
    '/getallorderstatus',
    checkToken,
    getAllOrderStatusDetail
)

router.get(
    "/batches/:employeeId",
    checkToken,
    getBatches
);


router.post(
    "/batches/create",
    checkToken,
    createBatch
);


router.post(
    "/batches/complete",
    checkToken,
    completeBatch
);

module.exports = router;