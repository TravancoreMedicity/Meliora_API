const {
    createDoctorMapping,
    checkInsertVal,
    checkUpdateVal,
    updateDoctorMapping,
    getDoctorMappings,
    getDoctorMappingById,
    deleteDoctorMapping,
    getDoctorEmployees
} = require('./doctor_mapping.service');
const { validateTherapyDoctorMapping } = require('../../validation/validation_schema');
const logger = require('../../logger/logger');

module.exports = {
    createDoctorMapping: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyDoctorMapping.validate(body);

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
                logger.infologwindow("Doctor Mapping with this Doctor Code already exists");
                return res.status(200).json({
                    success: 7,
                    message: "Doctor Mapping with this Doctor Code already exists"
                });
            }

            createDoctorMapping(body, (err, results) => {
                if (err) {
                    logger.logwindow(err);
                    return res.status(200).json({
                        success: 0,
                        message: err.message || err
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Doctor Mapping Created Successfully",
                    insertId: results.insertId
                });
            });
        });
    },

    updateDoctorMapping: (req, res) => {
        const body = req.body;
        const body_result = validateTherapyDoctorMapping.validate(body);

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
                logger.infologwindow("Doctor Mapping with this Doctor Code already exists");
                return res.status(200).json({
                    success: 7,
                    message: "Doctor Mapping with this Doctor Code already exists"
                });
            }

            updateDoctorMapping(body, (err, results) => {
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
                        message: "Doctor Mapping Record Not Found"
                    });
                }
                return res.status(200).json({
                    success: 1,
                    message: "Doctor Mapping Updated Successfully"
                });
            });
        });
    },

    getDoctorMappings: (req, res) => {
        getDoctorMappings((err, results) => {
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

    getDoctorMappingById: (req, res) => {
        const id = req.params.id || req.body.doc_map_slno;
        getDoctorMappingById(id, (err, results) => {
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

    deleteDoctorMapping: (req, res) => {
        const id = req.params.id || req.body.doc_map_slno;
        deleteDoctorMapping(id, (err, results) => {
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
                message: "Doctor Mapping Deleted Successfully"
            });
        });
    },

    getDoctorEmployees: (req, res) => {
        getDoctorEmployees((err, results) => {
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
    }
};
