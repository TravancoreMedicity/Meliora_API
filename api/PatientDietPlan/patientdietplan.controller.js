const { isValid, parseISO } = require('date-fns');
const {
    insertPatientDietPlan: insertService,
    getAllPatientDietPlan: getAllService,
    updatePatientDietPlan: updateService,
    getDieticians: getDieticiansService,
    getAllTemplatedtl,
    StopCurrentPlan,
    getAllDietProcessList,
    FetchAllActivePatient,
    getAllActiveDietPatient,
    getCurrentTemplateFood,
    fetchAllPatientMealType,
    getTemplateFoodStatus,
    getEmployeeNsStation,
    getConsultationRequired,
    AssingDieticain,
    DieticanStatus,
    getAllActiveNursingStation,
    getPatientActiveDietHistory,
    getPatientFullDetail,
    getPlanRemarksDetails,
    getTotalIpPatientList,
    getNewAdmissionPatients,
    getLastDietProcessTime,
    updatePlanRemarks,
    updateDieticianRemarks,
    DieticianDietPlanUpdate,
    getCurrentActivePatient
} = require('./patientdietplan.service');

module.exports = {

    insertPatientDietPlan: (req, res) => {
        const data = req.body;

        if (!data.patient_id || !data.admission_id) {
            return res.status(200).json({
                success: 0,
                message: "Patient ID, Admission ID and Diet ID are required"
            });
        }

        insertService(data, (err, result) => {
            if (err) {
                console.log(err);
                return res.status(200).json({
                    success: 0,
                    message: "Error in Inserting Patient Diet Plan"
                });
            }
            // EMIT SOCKET EVENT HERE
            req.io.emit("newDietPlanCreated", {
                plan_id: result?.insertId,
                patient_id: data.patient_id,
                admission_id: data.admission_id,
                diet_id: data.diet_id
            });

            return res.status(200).json({
                success: 2,
                message: "Patient Diet Plan Inserted Successfully"
            });
        });
    },

    getAllPatientDietPlan: (req, res) => {
        const { ns_code } = req.body;

        if (!ns_code) {
            return res.status(200).json({
                success: 0,
                message: "Nurse Station Code Required"
            });
        }

        getAllService(ns_code, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },
    getAllActiveDietPatient: (req, res) => {
        const { ns_code } = req.body;

        if (!ns_code) {
            return res.status(200).json({
                success: 0,
                message: "Nurse Station Code Required"
            });
        }

        getAllActiveDietPatient(ns_code, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },
    getCurrentActivePatient: (req, res) => {
        const { ip_no } = req.body;

        if (!ip_no) {
            return res.status(200).json({
                success: 0,
                message: "PatientId is Missing"
            });
        }

        getCurrentActivePatient(ip_no, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },

    getTemplateFoodStatus
        : (req, res) => {
            const { plan_id } = req.body;

            if (!plan_id) {
                return res.status(200).json({
                    success: 0,
                    message: "Nurse Station Code Required"
                });
            }

            getTemplateFoodStatus(plan_id, (err, results) => {
                if (err) {
                    return res.status(200).json({
                        success: 0,
                        message: err
                    });
                }

                if (!results || results.length === 0) {
                    return res.status(200).json({
                        success: 1,
                        message: "No Results Found",
                        data: []
                    });
                }

                return res.status(200).json({
                    success: 2,
                    data: results,
                    message: "Fetched Successfully"
                });

            });
        },
    getEmployeeNsStation: (req, res) => {
        const { empsecid } = req.body;

        if (!empsecid) {
            return res.status(200).json({
                success: 0,
                message: "Section Id is Missing"
            });
        }

        getEmployeeNsStation(empsecid, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },

    AssingDieticain: (req, res) => {
        const {
            plan_id,
            assigned_to,
            assigned_by,
            status
        } = req.body;

        if (!plan_id || !assigned_to || !assigned_by) {
            return res.status(400).json({
                success: 0,
                message: "Missing required fields",
            });
        }

        AssingDieticain({ plan_id, assigned_to, assigned_by, status }, (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: 0,
                    message: "Assignment failed",
                    error: err
                });
            }

            return res.status(200).json({
                success: 1,
                message: "Dietician assigned successfully",
                data: result
            });
        }
        );
    },


    DieticanStatus: (req, res) => {
        const { assignment_id, status, approvalRemarks } = req.body;

        if (!assignment_id || !status) {
            return res.status(400).json({
                success: 0,
                message: "Missing required fields",
            });
        }

        DieticanStatus({ status, assignment_id, approvalRemarks }, (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: 0,
                    message: "Failed To Change Status",
                    error: err
                });
            }

            return res.status(200).json({
                success: 1,
                message: `${status} SuccessFully`
            });
        }
        );
    },


    FetchAllActivePatient: (req, res) => {
        const { date } = req.body;

        if (!date) {
            return res.status(200).json({
                success: 0,
                message: "Date is Required"
            });
        }
        FetchAllActivePatient(date, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },

    fetchAllPatientMealType: (req, res) => {
        const { date } = req.body;

        if (!date) {
            return res.status(200).json({
                success: 0,
                message: "Date is Required"
            });
        }
        fetchAllPatientMealType(date, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },

    getAllDietProcessList: (req, res) => {
        const { date } = req.body;

        if (!date || !isValid(parseISO(date))) {
            return res.status(200).json({
                success: 0,
                message: "Valid date is required"
            });
        }

        getAllDietProcessList(date, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },

    getAllTemplateDetail: (req, res) => {
        const { template_id } = req.body;


        if (!template_id) {
            return res.status(200).json({
                success: 0,
                message: "Template Id is Required"
            });
        }

        getAllTemplatedtl(template_id, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }


            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },

    getCurrentTemplateFood: (req, res) => {
        const { template_id, typeIds } = req.body;
        if (!template_id) {
            return res.status(200).json({
                success: 0,
                message: "Template Id is Required"
            });
        }

        if (typeIds?.length === 0) {
            return res.status(200).json({
                success: 0,
                message: "Type Id is Missing"
            });
        }

        getCurrentTemplateFood(template_id, typeIds, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },

    updatePatientDietPlan: (req, res) => {
        const data = req.body;

        if (!data.plan_id) {
            return res.status(200).json({
                success: 0,
                message: "Plan ID Required"
            });
        }

        updateService(data, (err, results) => {

            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Patient Diet Plan Updated Successfully"
            });

        });
    },
    getDieticians: (req, res) => {
        getDieticiansService((err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },
    getConsultationRequired: (req, res) => {
        getConsultationRequired((err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            if (!results || results.length === 0) {
                return res.status(200).json({
                    success: 1,
                    message: "No Results Found",
                    data: []
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Fetched Successfully"
            });

        });
    },

    StopCurrentPlan: (req, res) => {
        const data = req.body;

        if (!data.plan_id) {
            return res.status(200).json({
                success: 0,
                message: "Plan ID Required"
            });
        }

        StopCurrentPlan(data, (err, results) => {

            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Patient Diet Plan Stopped Successfully"
            });

        });
    },

    getAllActiveNursingStation: (req, res) => {
        const { selectedStations } = req.body;

        if (!selectedStations) {
            return res.status(200).json({
                success: 0,
                message: "Ns Station Id Missing!"
            });
        }

        getAllActiveNursingStation(selectedStations, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Nursing Station Detail Missing!"
            });

        });
    },

    getPatientActiveDietHistory: (req, res) => {
        const { ipno, ptno } = req.body;

        if (!ipno || !ptno) {
            return res.status(200).json({
                success: 0,
                message: "Reqiure Data is Missing!"
            });
        }

        getPatientActiveDietHistory(ptno, ipno, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Nursing Station Detail Missing!"
            });

        });
    },


    getPatientFullDetail: (req, res) => {
        const { ipno, ptno } = req.body;

        if (!ipno || !ptno) {
            return res.status(200).json({
                success: 0,
                message: "Reqiure Data is Missing!"
            });
        }

        getPatientFullDetail(ptno, ipno, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Nursing Station Detail Missing!"
            });

        });
    },

    getPlanRemarksDetails: (req, res) => {
        const { plan_id } = req.params;

        if (!plan_id) {
            return res.status(200).json({
                success: 0,
                message: "Plan Is is Missing Here!"
            });
        }

        getPlanRemarksDetails(plan_id, (err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Remarks Fetched Successfully!"
            });

        });
    },
    getTotalIpPatientList: (req, res) => {

        getTotalIpPatientList((err, results) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Count Fetched SuccessFully"
            });

        });
    },
    getNewIpAdmissionDetails: (req, res) => {
        getLastDietProcessTime((err, createDate) => {
            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }


            getNewAdmissionPatients(createDate, (err, results) => {
                if (err) {
                    return res.status(200).json({
                        success: 0,
                        message: err
                    });
                }

                return res.status(200).json({
                    success: 2,
                    data: results,
                    message: "Count Fetched SuccessFully"
                });

            });
        })

    },
    updatePlanRemarks: (req, res) => {
        const data = req.body;
        const { plan_id } = data ?? {};

        if (!plan_id) {
            return res.status(200).json({
                success: 0,
                message: "Plan ID Required"
            });
        }


        updatePlanRemarks(data, (err, results) => {

            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 2,
                data: results,
                message: "Patient Diet Plan Remark Changed Succesfuly"
            });

        });
    },

    updateDieticianRemarks: (req, res) => {
        const data = req.body;

        if (!data?.plan_id) {
            return res.status(200).json({
                success: 0,
                message: "Plan ID Required"
            });
        }


        updateDieticianRemarks(data, (err, results) => {

            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 1,
                data: results,
                message: "Dietician Remark Changed Succesfuly"
            });

        });
    },

    DieticianDietPlanUpdate: (req, res) => {
        const data = req.body;

        if (!data?.plan_id) {
            return res.status(200).json({
                success: 0,
                message: "Plan ID Required"
            });
        }


        DieticianDietPlanUpdate(data, (err, results) => {

            if (err) {
                return res.status(200).json({
                    success: 0,
                    message: err
                });
            }

            return res.status(200).json({
                success: 1,
                data: results,
                message: "Dietician Remark Changed Succesfuly"
            });

        });
    },




};