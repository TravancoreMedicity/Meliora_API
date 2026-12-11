const {
    createTherapist,
    checkInsertVal,
    checkUpdateVal,
    updateTherapist,
    getEmployeeByNo,
    getTherapists,
    getTherapistById,
    deleteTherapist
} = require('./therapist_master.service');
const { validateTherapistMaster } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createTherapist: (req, res) => {
        const body = req.body;
        const body_result = validateTherapistMaster.validate(body);

        if (body_result.error) {
            logger.warnlogwindow(body_result.error.details[0].message);
            return res.status(200).json({
                success: 2,
                message: body_result.error.details[0].message
            });
        }

        checkInsertVal(body, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }

            const value = JSON.parse(JSON.stringify(results));
            if (Object.keys(value).length > 0) {
                logger.infologwindow("Therapist Name Already Exists");
                return res.status(200).json({
                    success: 7,
                    message: "Therapist Name Already Exists"
                });
            }

            createTherapist(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Therapist Created Successfully",
                    insertId: results.insertId
                });
            });
        });
    },

    updateTherapist: (req, res) => {
        const body = req.body;
        const body_result = validateTherapistMaster.validate(body);

        if (body_result.error) {
            logger.warnlogwindow(body_result.error.details[0].message);
            return res.status(200).json({
                success: 3,
                message: body_result.error.details[0].message
            });
        }

        checkUpdateVal(body, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }

            const value = JSON.parse(JSON.stringify(results));
            if (Object.keys(value).length > 0) {
                logger.infologwindow("Therapist Name Already Exists");
                return res.status(200).json({
                    success: 7,
                    message: "Therapist Name Already Exists"
                });
            }

            updateTherapist(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                if (!results || results.affectedRows === 0) {
                    return res.status(200).json({
                        success: 0,
                        message: "Therapist Record Not Found"
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Therapist Updated Successfully"
                });
            });
        });
    },

    getEmployeeByNo: (req, res) => {
        const em_no = req.params.em_no || req.body.em_no;
        if (!em_no) {
            return res.status(200).json({
                success: 2,
                message: "Employee Number is required"
            });
        }

        getEmployeeByNo(em_no, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 0,
                    message: "Employee Details Not Found",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results[0]
            });
        });
    },

    getTherapists: (req, res) => {
        getTherapists((err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 0,
                    message: "No Records Found",
                    data: []
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    getTherapistById: (req, res) => {
        const id = req.params.id || req.body.therapist_master_id;
        getTherapistById(id, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            if (!results) {
                return res.status(200).json({
                    success: 0,
                    message: "No Record Found"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            });
        });
    },

    deleteTherapist: (req, res) => {
        const id = req.params.id || req.body.therapist_master_id;
        deleteTherapist(id, (err, results) => {
            if (err) {
                logger.logwindow(err);
                return res.status(200).json({
                    success: 0,
                    message: err.message || err
                });
            }
            if (!results || results.affectedRows === 0) {
                return res.status(200).json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.status(200).json({
                success: 1,
                message: "Therapist Deleted Successfully"
            });
        });
    }
};
